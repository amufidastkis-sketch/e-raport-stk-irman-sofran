import {
  getItemClassScopes,
  normalizeClassNameKey,
} from "./calculations.js";

const SETTINGS_FIELDS = [
  "schoolInfo",
  "globalSignatures",
  "predicates",
  "noteDefaults",
  "academicYears",
  "useWeightsByType",
];
const STUDENT_DOCUMENT_FIELDS = [
  "tkaReport",
  "ijazahData",
  "transcriptData",
  "utsData",
  "uasData",
  "sklData",
  "signatureOverrides.homeroom",
];

function isEqual(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function getStudentField(student, field) {
  if (field === "signatureOverrides.homeroom") {
    return student.signatureOverrides?.homeroom;
  }
  const gradeField = field.match(/^grades\.([^.]+)\.(.+)$/);
  if (gradeField) return student.grades?.[gradeField[1]]?.[gradeField[2]];
  return student[field];
}

function setStudentField(student, field, value, remove = false) {
  if (field === "signatureOverrides.homeroom") {
    const signatureOverrides = { ...(student.signatureOverrides || {}) };
    if (remove) delete signatureOverrides.homeroom;
    else signatureOverrides.homeroom = value;
    const next = { ...student };
    if (Object.keys(signatureOverrides).length) {
      next.signatureOverrides = signatureOverrides;
    } else {
      delete next.signatureOverrides;
    }
    return next;
  }
  const gradeField = field.match(/^grades\.([^.]+)\.(.+)$/);
  if (gradeField) {
    const [, type, itemId] = gradeField;
    const grades = { ...(student.grades || {}) };
    const typeGrades = { ...(grades[type] || {}) };
    if (remove) delete typeGrades[itemId];
    else typeGrades[itemId] = value;
    grades[type] = typeGrades;
    return { ...student, grades };
  }
  const next = { ...student };
  if (remove) delete next[field];
  else next[field] = value;
  return next;
}

function getDataEntries(file, kind, type) {
  if (kind === "items") return file.data?.itemsByType?.[type] || [];
  if (kind === "pascaPklByStudent") {
    return Object.entries(file.data?.pascaPklByStudent || {}).map(([id, entry]) => ({
      id,
      entry,
    }));
  }
  return file.data?.[kind] || [];
}

function findPriorOwnership(files, kind, type, id, entry) {
  return files.some((file) => {
    const claims =
      kind === "items"
        ? file.claims?.itemsByType?.[type] || []
        : file.claims?.[kind] || [];
    return claims.some((claim) => {
      if (!claim.owned || String(claim.id) !== String(id)) return false;
      const sourceEntry = getDataEntries(file, kind, type).find(
        (candidate) => String(candidate.id) === String(id)
      );
      const value = kind === "pascaPklByStudent" ? sourceEntry?.entry : sourceEntry;
      return isEqual(value, entry);
    });
  });
}

function findPriorStudentFieldChange(files, studentId, field, value) {
  for (const file of files) {
    const change = (file.data?.studentFieldChanges || []).find(
      (item) =>
        String(item.studentId) === String(studentId) &&
        item.field === field &&
        isEqual(item.after, value)
    );
    if (change) return change;
  }
  return null;
}

function findOwnedStudentSnapshot(files, studentId) {
  for (const file of files) {
    const owned = (file.claims?.students || []).some(
      (claim) => claim.owned && String(claim.id) === String(studentId)
    );
    if (!owned) continue;
    const student = (file.data?.students || []).find(
      (entry) => String(entry.id) === String(studentId)
    );
    if (student) return student;
  }
  return null;
}

function hasOtherClaim(files, kind, type, id, entry) {
  return files.some((file) => {
    const claims =
      kind === "items"
        ? file.claims?.itemsByType?.[type] || []
        : kind === "pascaPklByStudent"
        ? file.claims?.pascaPklByStudent || []
        : file.claims?.students || [];
    return claims.some((claim) => {
      if (!claim.owned || String(claim.id) !== String(id)) return false;
      const sourceEntry = getDataEntries(file, kind, type).find(
        (candidate) => String(candidate.id) === String(id)
      );
      const value = kind === "pascaPklByStudent" ? sourceEntry?.entry : sourceEntry;
      return isEqual(value, entry);
    });
  });
}

function normalizeSettingChanges(record) {
  if (Array.isArray(record.settingsAfter)) return record.settingsAfter;
  return Object.keys(record.settingsAfter || {});
}

function makeUniqueId(originalId, suffix, usedIds) {
  const baseId = `${originalId}__${suffix}`;
  let candidate = baseId;
  let index = 2;
  while (usedIds.has(candidate)) {
    candidate = `${baseId}_${index}`;
    index += 1;
  }
  usedIds.add(candidate);
  return candidate;
}

function normalizeImportClassName(className) {
  const normalized = String(className || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^(?:kelas|grade|tingkat|jenjang)[\s-]*/, "")
    .replace(/\([^)]*\)/g, "")
    .trim();
  const match = normalized.match(/^([ivxlcdm]+|\d+)\s*(.*)$/i);
  if (!match) return normalizeClassNameKey(className);
  const romanLevels = {
    i: "1",
    ii: "2",
    iii: "3",
    iv: "4",
    v: "5",
    vi: "6",
    vii: "7",
    viii: "8",
    ix: "9",
    x: "10",
    xi: "11",
    xii: "12",
  };
  const level = romanLevels[match[1]] || match[1];
  return `${level}${normalizeClassNameKey(match[2])}`;
}

function isSameStudent(left, right, sameId = false) {
  const leftNisn = String(left.nisn || "").trim();
  const rightNisn = String(right.nisn || "").trim();
  const leftNis = String(left.nis || "").trim();
  const rightNis = String(right.nis || "").trim();
  if (
    (leftNisn && rightNisn && leftNisn !== rightNisn) ||
    (leftNis && rightNis && leftNis !== rightNis)
  ) {
    return false;
  }

  const sameNumber =
    Boolean(leftNisn && rightNisn && leftNisn === rightNisn) ||
    Boolean(leftNis && rightNis && leftNis === rightNis);
  const leftName = String(left.name || "").trim().toLowerCase();
  const rightName = String(right.name || "").trim().toLowerCase();
  const sameName = Boolean(leftName && rightName && leftName === rightName);
  const sameIdentity = sameNumber || sameName || (sameId && (!leftName || !rightName));
  const leftClass = normalizeImportClassName(left.className);
  const rightClass = normalizeImportClassName(right.className);
  const leftYear = String(left.academicYear || "").trim();
  const rightYear = String(right.academicYear || "").trim();
  const leftSemester = String(left.semester || "").trim();
  const rightSemester = String(right.semester || "").trim();

  return (
    sameIdentity &&
    (!leftClass || !rightClass || leftClass === rightClass) &&
    (!leftYear || !rightYear || leftYear === rightYear) &&
    (!leftSemester || !rightSemester || leftSemester === rightSemester)
  );
}

function findIdentityMatch(students, incoming) {
  const matches = students.filter((student) => isSameStudent(student, incoming));
  return matches.length === 1 ? matches[0] : null;
}

export function mergeImportContribution(current, incoming, metadata) {
  const currentStudents = current.students || [];
  const existingStudentsById = new Map(
    currentStudents.map((student) => [String(student.id), student])
  );
  const usedStudentIds = new Set(existingStudentsById.keys());
  const sourceStudentIds = new Map();
  const addedStudents = [];
  const studentUpdates = new Map();
  const studentFieldChanges = [];
  const provided = incoming.provided || {};
  const addedItemsByType = {};
  const nextItemsByType = {};
  const sourceItemsByType = {};
  const mappedItemIds = {};
  const importedClassNames = [
    ...new Set(
      (incoming.students || [])
        .map(
          (student) =>
            String(student.className || "").trim() ||
            String(metadata.defaultClassName || "").trim()
        )
        .filter(Boolean)
    ),
  ];
  const mergeStudentField = (studentId, baseStudent, field, incomingValue) => {
    if (incomingValue == null) return;
    if (field.startsWith("grades.") && incomingValue === "") return;

    const currentStudent = studentUpdates.get(studentId) || baseStudent;
    const currentValue = getStudentField(currentStudent, field);
    const fieldPresent =
      currentValue != null &&
      !(field.startsWith("grades.") && currentValue === "");
    if (fieldPresent && !isEqual(currentValue, incomingValue)) return;

    const priorChange = findPriorStudentFieldChange(
      current.importedFiles || [],
      studentId,
      field,
      incomingValue
    );
    if (fieldPresent && !priorChange) return;

    if (!fieldPresent) {
      studentUpdates.set(
        studentId,
        setStudentField(currentStudent, field, incomingValue)
      );
    }
    if (
      studentFieldChanges.some(
        (change) =>
          String(change.studentId) === studentId && change.field === field
      )
    ) {
      return;
    }
    const change = {
      studentId,
      field,
      beforePresent: priorChange ? priorChange.beforePresent : fieldPresent,
      after: incomingValue,
    };
    const originStudentSnapshot =
      priorChange?.originStudentSnapshot ||
      findOwnedStudentSnapshot(current.importedFiles || [], studentId);
    if (originStudentSnapshot) {
      change.originStudentSnapshot = originStudentSnapshot;
    }
    if (priorChange?.beforePresent) {
      change.before = priorChange.before;
    } else if (!priorChange && fieldPresent) {
      change.before = currentValue;
    }
    studentFieldChanges.push(change);
  };

  Object.keys(incoming.itemsByType).forEach((type) => {
    const currentItems = current.itemsByType[type] || [];
    const existingById = new Map(currentItems.map((item) => [String(item.id), item]));
    const usedIds = new Set(existingById.keys());
    mappedItemIds[type] = {};
    sourceItemsByType[type] = incoming.provided?.itemsByType?.[type]
      ? (incoming.itemsByType[type] || []).map((item) => {
          const hasClassScope = [
            item.className,
            item.classNames,
            item.classes,
            item.kelas,
          ].some((value) =>
            Array.isArray(value)
              ? value.some((className) => String(className || "").trim())
              : String(value || "").trim()
          );
          const scopedItem =
            !hasClassScope && importedClassNames.length
              ? { ...item, classNames: importedClassNames }
              : item;
          let id = String(scopedItem.id);
          const existing = existingById.get(id);
          const existingClassScopes = existing
            ? getItemClassScopes(existing)
            : [];
          const incomingClassScopes = getItemClassScopes(scopedItem);
          const hasSeparateClassScope =
            existingClassScopes.length > 0 &&
            incomingClassScopes.length > 0 &&
            !incomingClassScopes.some((className) =>
              existingClassScopes.includes(className)
            );
          if (
            existing &&
            (String(existing.name || "").trim().toLowerCase() !==
              String(scopedItem.name || "").trim().toLowerCase() ||
              hasSeparateClassScope)
          ) {
            id = makeUniqueId(id, `${metadata.id}-${type}`, usedIds);
          } else {
            usedIds.add(id);
          }
          mappedItemIds[type][String(scopedItem.id)] = id;
          return { ...scopedItem, id };
        })
      : [];
    addedItemsByType[type] = sourceItemsByType[type].filter(
      (item) => !existingById.has(String(item.id))
    );
    nextItemsByType[type] = [...currentItems, ...addedItemsByType[type]];
  });

  const sourceStudents = incoming.students.map((student) => {
    const sourceId = String(student.id);
    const idMatch = existingStudentsById.get(sourceId);
    const existingStudent =
      (idMatch && isSameStudent(idMatch, student, true) ? idMatch : null) ||
      findIdentityMatch(currentStudents, student);
    let id = existingStudent ? String(existingStudent.id) : sourceId;
    if (!existingStudent && idMatch) {
      id = makeUniqueId(sourceId, metadata.id, usedStudentIds);
    } else {
      usedStudentIds.add(id);
    }
    sourceStudentIds.set(String(student.id), id);
    const grades = { ...(student.grades || {}) };
    Object.entries(mappedItemIds).forEach(([type, idMap]) => {
      if (!grades[type]) return;
      grades[type] = Object.fromEntries(
        Object.entries(grades[type]).map(([itemId, value]) => [
          idMap[String(itemId)] || itemId,
          value,
        ])
      );
    });
    let mappedStudent = { ...student, id, grades };
    const importedHomeroomSignature = provided.settings?.globalSignatures
      ? incoming.globalSignatures?.homeroom
      : "";
    if (
      importedHomeroomSignature &&
      !Object.prototype.hasOwnProperty.call(
        mappedStudent.signatureOverrides || {},
        "homeroom"
      )
    ) {
      mappedStudent = setStudentField(
        mappedStudent,
        "signatureOverrides.homeroom",
        importedHomeroomSignature
      );
    }
    if (!existingStudent) {
      mappedStudent.academicYear =
        mappedStudent.academicYear || metadata.defaultAcademicYear || "";
      mappedStudent.semester =
        mappedStudent.semester || metadata.defaultSemester || "";
      mappedStudent.className =
        mappedStudent.className || metadata.defaultClassName || "";
      addedStudents.push(mappedStudent);
    } else if (provided.students) {
      STUDENT_DOCUMENT_FIELDS.forEach((field) => {
        if (!Object.prototype.hasOwnProperty.call(mappedStudent, field)) return;
        mergeStudentField(id, existingStudent, field, mappedStudent[field]);
      });
      Object.entries(mappedStudent.grades || {}).forEach(([type, grades]) => {
        if (!grades || typeof grades !== "object" || Array.isArray(grades)) return;
        Object.entries(grades).forEach(([itemId, value]) => {
          mergeStudentField(
            id,
            existingStudent,
            `grades.${type}.${itemId}`,
            value
          );
        });
      });
    }
    return mappedStudent;
  });
  const nextStudents = [
    ...currentStudents.map(
      (student) => studentUpdates.get(String(student.id)) || student
    ),
    ...addedStudents,
  ];

  const nextPascaPklByStudent = { ...(current.pascaPklByStudent || {}) };
  const addedPascaPklByStudent = {};
  const sourcePascaPklByStudent = {};
  Object.entries(incoming.pascaPklByStudent || {}).forEach(([sourceId, record]) => {
    const studentId = sourceStudentIds.get(String(sourceId)) || sourceId;
    sourcePascaPklByStudent[studentId] = record;
    if (Object.prototype.hasOwnProperty.call(nextPascaPklByStudent, studentId)) return;
    nextPascaPklByStudent[studentId] = record;
    addedPascaPklByStudent[studentId] = record;
  });

  const nextState = {
    ...current,
    students: nextStudents,
    itemsByType: nextItemsByType,
    pascaPklByStudent: nextPascaPklByStudent,
    academicYears: [
      ...new Set([...(current.academicYears || []), ...(incoming.academicYears || [])]),
    ],
  };

  SETTINGS_FIELDS.forEach((field) => {
    if (field !== "academicYears") nextState[field] = incoming[field] ?? current[field];
  });

  const settingsBefore = {};
  const settingsAfter = [];
  const settingsClaims = {};
  SETTINGS_FIELDS.forEach((field) => {
    if (!isEqual(current[field], nextState[field])) {
      settingsBefore[field] = current[field];
      settingsAfter.push(field);
    }
    if (
      incoming.provided?.settings?.[field] ||
      settingsAfter.includes(field)
    ) {
      settingsClaims[field] = nextState[field];
    }
  });

  const history = current.importedFiles || [];
  const data = {
    students: provided.students ? sourceStudents : [],
    studentFieldChanges,
    itemsByType: sourceItemsByType,
    pascaPklByStudent: provided.pascaPklByStudent
      ? sourcePascaPklByStudent
      : {},
    settings: settingsClaims,
  };
  const claims = {
    students: data.students.map((entry) => ({
      id: entry.id,
      owned:
        addedStudents.some(
          (item) => String(item.id) === String(entry.id) && isEqual(item, entry)
        ) || findPriorOwnership(history, "students", null, entry.id, entry),
    })),
    itemsByType: Object.fromEntries(
      Object.keys(data.itemsByType).map((type) => [
        type,
        data.itemsByType[type].map((entry) => ({
          id: entry.id,
          owned:
            addedItemsByType[type].some(
              (item) => String(item.id) === String(entry.id) && isEqual(item, entry)
            ) || findPriorOwnership(history, "items", type, entry.id, entry),
        })),
      ])
    ),
    pascaPklByStudent: Object.entries(data.pascaPklByStudent).map(
      ([studentId, entry]) => ({
        id: studentId,
        owned:
          Object.prototype.hasOwnProperty.call(addedPascaPklByStudent, studentId) ||
          findPriorOwnership(history, "pascaPklByStudent", null, studentId, entry),
      })
    ),
  };
  const record = {
    ...metadata,
    data,
    claims,
    added: {
      students: addedStudents.map((entry) => entry.id),
      gradeUpdates: [
        ...new Set(
          studentFieldChanges
            .filter((change) => change.field.startsWith("grades."))
            .map((change) => change.studentId)
        ),
      ],
      itemsByType: Object.fromEntries(
        Object.entries(addedItemsByType).map(([type, entries]) => [
          type,
          entries.map((entry) => entry.id),
        ])
      ),
      pascaPklStudentIds: Object.keys(addedPascaPklByStudent),
      tkaReportUpdates: studentFieldChanges
        .filter((change) => change.field === "tkaReport")
        .map((change) => change.studentId),
      ijazahDataUpdates: studentFieldChanges
        .filter((change) => change.field === "ijazahData")
        .map((change) => change.studentId),
      transcriptDataUpdates: studentFieldChanges
        .filter((change) => change.field === "transcriptData")
        .map((change) => change.studentId),
      utsDataUpdates: studentFieldChanges
        .filter((change) => change.field === "utsData")
        .map((change) => change.studentId),
      uasDataUpdates: studentFieldChanges
        .filter((change) => change.field === "uasData")
        .map((change) => change.studentId),
      sklDataUpdates: studentFieldChanges
        .filter((change) => change.field === "sklData")
        .map((change) => change.studentId),
    },
    settingsBefore,
    settingsAfter,
  };

  return { state: nextState, record };
}

export function removeImportContribution(current, importId) {
  const record = (current.importedFiles || []).find((file) => file.id === importId);
  if (!record) return null;

  const remainingFiles = (current.importedFiles || []).filter((file) => file.id !== importId);
  let students = [...(current.students || [])];
  (record.data?.studentFieldChanges || []).forEach((change) => {
    const studentIndex = students.findIndex(
      (student) => String(student.id) === String(change.studentId)
    );
    if (studentIndex < 0) return;
    const student = students[studentIndex];
    if (!isEqual(getStudentField(student, change.field), change.after)) return;
    const hasSharedClaim = remainingFiles.some((file) =>
      (file.data?.studentFieldChanges || []).some(
        (item) =>
          String(item.studentId) === String(change.studentId) &&
          item.field === change.field &&
          isEqual(item.after, change.after)
      )
    );
    if (hasSharedClaim) return;

    students[studentIndex] = setStudentField(
      student,
      change.field,
      change.before,
      !change.beforePresent
    );
  });
  const studentClaims = new Map(
    (record.claims?.students || []).map((claim) => [String(claim.id), claim])
  );
  students = students.filter((student) => {
    const claim = studentClaims.get(String(student.id));
    const imported = record.data?.students?.find(
      (entry) => String(entry.id) === String(student.id)
    );
    if (!claim?.owned || !imported || !isEqual(student, imported)) return true;
    return hasOtherClaim(
      remainingFiles,
      "students",
      null,
      student.id,
      imported
    );
  });
  const originStudentSnapshots = new Map();
  (record.data?.studentFieldChanges || []).forEach((change) => {
    if (change.originStudentSnapshot) {
      originStudentSnapshots.set(
        String(change.studentId),
        change.originStudentSnapshot
      );
    }
  });
  students = students.filter((student) => {
    const snapshot = originStudentSnapshots.get(String(student.id));
    if (!snapshot || !isEqual(student, snapshot)) return true;
    return remainingFiles.some((file) =>
      (file.claims?.students || []).some(
        (claim) => claim.owned && String(claim.id) === String(student.id)
      )
    );
  });

  const itemsByType = {};
  Object.keys(current.itemsByType || {}).forEach((type) => {
    const itemClaims = new Map(
      (record.claims?.itemsByType?.[type] || []).map((claim) => [
        String(claim.id),
        claim,
      ])
    );
    itemsByType[type] = (current.itemsByType[type] || []).filter((item) => {
      const claim = itemClaims.get(String(item.id));
      const imported = record.data?.itemsByType?.[type]?.find(
        (entry) => String(entry.id) === String(item.id)
      );
      if (!claim?.owned || !imported || !isEqual(item, imported)) return true;
      return hasOtherClaim(remainingFiles, "items", type, item.id, imported);
    });
  });

  const pascaPklByStudent = { ...(current.pascaPklByStudent || {}) };
  Object.entries(record.data?.pascaPklByStudent || {}).forEach(([studentId, imported]) => {
    const claim = (record.claims?.pascaPklByStudent || []).find(
      (item) => String(item.id) === String(studentId)
    );
    if (!claim?.owned || !isEqual(pascaPklByStudent[studentId], imported)) return;
    if (
      !hasOtherClaim(
        remainingFiles,
        "pascaPklByStudent",
        null,
        studentId,
        imported
      )
    ) {
      delete pascaPklByStudent[studentId];
    }
  });

  const nextState = {
    ...current,
    students,
    itemsByType,
    pascaPklByStudent,
  };

  const changedSettings = normalizeSettingChanges(record);
  changedSettings.forEach((field) => {
    const expectedValue = record.data?.settings?.[field];
    const hasSharedClaim = remainingFiles.some((file) => {
      const settings = file.data?.settings || {};
      return (
        Object.prototype.hasOwnProperty.call(settings, field) &&
        isEqual(settings[field], expectedValue)
      );
    });
    if (isEqual(current[field], expectedValue) && !hasSharedClaim) {
      nextState[field] = record.settingsBefore[field];
    }
  });

  const importedFiles = remainingFiles.map((file) => {
    const settingsBefore = { ...(file.settingsBefore || {}) };
    const settingsAfter = normalizeSettingChanges(file);
    const settingsClaims = { ...(file.data?.settings || {}) };
    changedSettings.forEach((field) => {
      if (!isEqual(settingsClaims[field], record.data?.settings?.[field])) return;
      if (!Object.prototype.hasOwnProperty.call(settingsBefore, field)) {
        settingsBefore[field] = record.settingsBefore[field];
        settingsAfter.push(field);
      } else if (isEqual(settingsBefore[field], record.data?.settings?.[field])) {
        settingsBefore[field] = record.settingsBefore[field];
      }
    });
    return {
      ...file,
      settingsBefore,
      settingsAfter: [...new Set(settingsAfter)],
    };
  });

  return { ...nextState, importedFiles };
}
