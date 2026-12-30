import { normalizeClassNameKey } from "./calculations.js";

const SETTINGS_FIELDS = [
  "schoolInfo",
  "globalSignatures",
  "predicates",
  "noteDefaults",
  "academicYears",
  "useWeightsByType",
];

function isEqual(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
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

function isSameStudent(left, right) {
  const leftNumber = String(left.nisn || left.nis || "").trim();
  const rightNumber = String(right.nisn || right.nis || "").trim();
  const sameIdentity =
    leftNumber || rightNumber
      ? Boolean(leftNumber && leftNumber === rightNumber)
      : String(left.name || "").trim().toLowerCase() ===
        String(right.name || "").trim().toLowerCase();
  return (
    sameIdentity &&
    normalizeClassNameKey(left.className) ===
      normalizeClassNameKey(right.className) &&
    String(left.academicYear || "") === String(right.academicYear || "") &&
    String(left.semester || "") === String(right.semester || "")
  );
}

export function mergeImportContribution(current, incoming, metadata) {
  const currentStudents = current.students || [];
  const existingStudentsById = new Map(
    currentStudents.map((student) => [String(student.id), student])
  );
  const usedStudentIds = new Set(existingStudentsById.keys());
  const sourceStudentIds = new Map();
  const addedStudents = [];
  const addedItemsByType = {};
  const nextItemsByType = {};
  const sourceItemsByType = {};
  const mappedItemIds = {};
  Object.keys(incoming.itemsByType).forEach((type) => {
    const currentItems = current.itemsByType[type] || [];
    const existingById = new Map(currentItems.map((item) => [String(item.id), item]));
    const usedIds = new Set(existingById.keys());
    mappedItemIds[type] = {};
    sourceItemsByType[type] = incoming.provided?.itemsByType?.[type]
      ? (incoming.itemsByType[type] || []).map((item) => {
          let id = String(item.id);
          const existing = existingById.get(id);
          if (
            existing &&
            String(existing.name || "").trim().toLowerCase() !==
              String(item.name || "").trim().toLowerCase()
          ) {
            id = makeUniqueId(id, `${metadata.id}-${type}`, usedIds);
          } else {
            usedIds.add(id);
          }
          mappedItemIds[type][String(item.id)] = id;
          return { ...item, id };
        })
      : [];
    addedItemsByType[type] = sourceItemsByType[type].filter(
      (item) => !existingById.has(String(item.id))
    );
    nextItemsByType[type] = [...currentItems, ...addedItemsByType[type]];
  });

  const sourceStudents = incoming.students.map((student) => {
    let id = String(student.id);
    const existing = existingStudentsById.get(id);
    if (existing && !isSameStudent(existing, student)) {
      id = makeUniqueId(id, metadata.id, usedStudentIds);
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
    const mappedStudent = { ...student, id, grades };
    if (!existingStudentsById.has(id)) addedStudents.push(mappedStudent);
    return mappedStudent;
  });
  const nextStudents = [...currentStudents, ...addedStudents];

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

  const provided = incoming.provided || {};
  const history = current.importedFiles || [];
  const data = {
    students: provided.students ? sourceStudents : [],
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
      itemsByType: Object.fromEntries(
        Object.entries(addedItemsByType).map(([type, entries]) => [
          type,
          entries.map((entry) => entry.id),
        ])
      ),
      pascaPklStudentIds: Object.keys(addedPascaPklByStudent),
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
  const studentClaims = new Map(
    (record.claims?.students || []).map((claim) => [String(claim.id), claim])
  );
  const students = (current.students || []).filter((student) => {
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
