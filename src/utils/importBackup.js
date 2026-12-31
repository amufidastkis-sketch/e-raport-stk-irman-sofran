import {
  DEFAULT_ACADEMIC_YEARS,
  DEFAULT_PREDICATES,
  DEFAULT_SCHOOL_INFO,
  INITIAL_STUDENTS,
  RAPORT_TYPES,
} from "../data/defaultData.js";
import { isGradeTwelve } from "./calculations.js";

const STORAGE_KEY = "sistem_input_raport_v1";

const FIELD_ALIASES = {
  students: [
    "students",
    "studentList",
    "studentData",
    "studentsData",
    "siswa",
    "dataSiswa",
    "daftarSiswa",
    "student",
    "studentsByClass",
    "studentsByGrade",
    "siswaPerKelas",
    "daftarSiswaPerKelas",
    "pesertaDidik",
  ],
  itemsByType: [
    "itemsByType",
    "subjectsByType",
    "mapelByType",
    "komponenByType",
  ],
  items: [
    "items",
    "subjects",
    "mapel",
    "mataPelajaran",
    "komponen",
    "daftarMapel",
    "daftarKomponen",
  ],
  typedItems: [
    "umumItems",
    "mapelUmum",
    "mapelKejuruan",
    "diniyahItems",
    "mapelDiniyah",
    "tahfidzItems",
    "komponenTahfidz",
  ],
  schoolInfo: [
    "schoolInfo",
    "schoolSettings",
    "school",
    "sekolah",
    "infoSekolah",
    "pengaturanSekolah",
    "kopSekolah",
    "settings",
    "pengaturan",
  ],
  schoolFields: [
    "schoolName",
    "namaSekolah",
    "schoolSubName",
    "subTitle",
    "yayasan",
    "address",
    "alamatSekolah",
    "alamat",
    "logoUrl",
    "schoolLogo",
    "logo",
    "curriculumVersion",
    "kurikulumVersion",
    "versiKurikulum",
    "kurikulumAktif",
    "customCurriculumVersion",
    "kurikulumKustom",
    "cityDate",
    "reportDate",
    "tanggalRaport",
    "tanggalCetakRaport",
    "tahfidzDate",
    "tanggalRaportTahfidz",
    "principalName",
    "namaKepalaSekolah",
    "namaKepsek",
    "principalTitle",
    "jabatanKepalaSekolah",
    "principalNip",
    "nipKepalaSekolah",
    "principalNuptk",
    "nuptkKepalaSekolah",
    "homeroomName",
    "namaWaliKelas",
    "namaGuruPembimbing",
    "homeroomTitle",
    "jabatanWaliKelas",
    "coordinatorName",
    "namaKoordinatorTahfidz",
    "coordinatorTitle",
    "jabatanKoordinatorTahfidz",
  ],
  globalSignatures: [
    "globalSignatures",
    "signatures",
    "ttdGlobal",
    "tandaTanganGlobal",
    "ttdKepalaSekolah",
    "ttdWaliKelas",
    "ttdKoordinatorTahfidz",
    "ttdPembimbingDuniaKerja",
  ],
  predicates: ["predicates", "predikat", "gradeBands", "kategoriNilai"],
  academicYears: [
    "academicYears",
    "schoolYears",
    "tahunAjaran",
    "daftarTahunAjaran",
  ],
  noteDefaults: ["noteDefaults", "noteTemplates", "defaultNotes"],
  weightNotes: ["weightNotes", "defaultWeightNotes", "keteranganBobot"],
  useWeightsByType: ["useWeightsByType", "weightSettings", "pengaturanBobot"],
  pascaPklByStudent: [
    "pascaPklByStudent",
    "pascaPkl",
    "pascaPKL",
    "pascaPklData",
    "pascaData",
    "dataPascaPkl",
    "pklByStudent",
    "pklData",
  ],
};

const TYPE_ALIASES = {
  umum: [
    "umum",
    "general",
    "kejuruan",
    "umumKejuruan",
    "mapelUmum",
    "mataPelajaranUmum",
    "mapelKeahlian",
    "produktif",
  ],
  diniyah: ["diniyah", "agama", "mapelDiniyah", "mataPelajaranDiniyah"],
  tahfidz: [
    "tahfidz",
    "hafalan",
    "komponenTahfidz",
    "nilaiTahfidz",
    "mataPelajaranTahfidz",
  ],
};

const WRAPPER_ALIASES = [
  "backup",
  "backupData",
  "payload",
  "data",
  "state",
  "appState",
  "appData",
  "storage",
  "localStorage",
  "eRaport",
  "eRapor",
  "raport",
  "rapor",
];

const SIGNATURE_ALIASES = {
  homeroom: ["homeroom", "waliKelas", "guruPembimbing", "teacher"],
  principal: ["principal", "kepalaSekolah", "kepsek"],
  coordinator: ["coordinator", "koordinatorTahfidz"],
  workplace: [
    "workplace",
    "pembimbingDuniaKerja",
    "instruktur",
    "industryAdvisor",
  ],
};

const LEGACY_SIGNATURE_FIELDS = {
  homeroom: "homeroomSignature",
  principal: "principalSignature",
  coordinator: "coordinatorSignature",
  workplace: "workplaceSignature",
};

const STUDENT_NAME_ALIASES = [
  "name",
  "nama",
  "studentName",
  "namaSiswa",
  "namaLengkap",
  "fullName",
  "namaPesertaDidik",
];
const STUDENT_CLASS_ALIASES = [
  "className",
  "class",
  "kelas",
  "kelasName",
  "grade",
  "rombel",
  "gradeName",
  "gradeLevel",
  "jenjang",
  "tingkat",
  "tingkatKelas",
  "classLevel",
  "class_name",
  "kelasSiswa",
  "jenjangKelas",
  "tingkatPendidikan",
];

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeKey(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function findAlias(record, aliases) {
  if (!isRecord(record)) return { found: false, value: undefined };
  const wanted = new Set(aliases.map(normalizeKey));
  for (const [key, value] of Object.entries(record)) {
    if (wanted.has(normalizeKey(key))) return { found: true, value };
  }
  return { found: false, value: undefined };
}

function normalizeDisplayValue(value) {
  if (isRecord(value)) {
    const nested = findAlias(value, [
      "name",
      "nama",
      "label",
      "title",
      "value",
      "text",
    ]);
    if (nested.found && nested.value !== value) {
      return normalizeDisplayValue(nested.value);
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return value.map(normalizeDisplayValue).filter(Boolean).join(", ");
  }
  return value == null ? "" : String(value);
}

function isClassGroupKey(value) {
  return /^(?:(?:kelas|class|grade|jenjang|tingkat)[\s_-]*)?(?:\d{1,2}|xii|xi|ix|viii|vii|vi|iv|v|iii|ii|i|sd|smp|sma|smk|mi|mts|ma)(?:$|[-\s(][a-z0-9(]|[a-z0-9]$)/i.test(
    String(value || "").trim()
  );
}

function collectStudentEntries(
  value,
  entries,
  classContext = "",
  keyHint,
  warnings = []
) {
  if (Array.isArray(value)) {
    value.forEach((student, index) => {
      const before = entries.length;
      const warningCount = warnings.length;
      collectStudentEntries(student, entries, classContext, undefined, warnings);
      if (entries.length === before && warnings.length === warningCount) {
        warnings.push(`Baris siswa ${index + 1} dilewati (format tidak dikenali).`);
      }
    });
    return;
  }
  if (typeof value === "string" || typeof value === "number") {
    entries.push({
      key: keyHint,
      student: { name: String(value) },
      classContext,
    });
    return;
  }
  if (!isRecord(value)) {
    warnings.push("Baris siswa dilewati (format tidak dikenali).");
    return;
  }

  const nameField = findAlias(value, STUDENT_NAME_ALIASES);
  if (nameField.found) {
    entries.push({ key: keyHint, student: value, classContext });
    return;
  }

  const ownClass = findAlias(value, STUDENT_CLASS_ALIASES);
  const nestedClassContext = ownClass.found
    ? normalizeDisplayValue(ownClass.value)
    : classContext;
  const nestedStudents = findAlias(value, [
    ...FIELD_ALIASES.students,
    "records",
    "list",
    "data",
    "siswa",
    "daftar",
  ]);
  if (nestedStudents.found && nestedStudents.value !== value) {
    collectStudentEntries(
      nestedStudents.value,
      entries,
      nestedClassContext,
      undefined,
      warnings
    );
    return;
  }

  if (Object.keys(value).length === 0) {
    warnings.push("Baris siswa kosong dilewati.");
    return;
  }
  Object.entries(value).forEach(([key, nested]) => {
    const isGroup =
      isClassGroupKey(key) ||
      Array.isArray(nested) ||
      (isRecord(nested) && !findAlias(nested, STUDENT_NAME_ALIASES).found);
    collectStudentEntries(
      nested,
      entries,
      isGroup ? key : nestedClassContext,
      isGroup ? undefined : key,
      warnings
    );
  });
}

function decodeJsonStrings(value) {
  let decoded = value;
  for (let depth = 0; depth < 5 && typeof decoded === "string"; depth += 1) {
    try {
      decoded = JSON.parse(decoded);
    } catch {
      break;
    }
  }
  return decoded;
}

function hasBackupFields(value) {
  return (
    Array.isArray(value) ||
    (isRecord(value) &&
      Object.values(FIELD_ALIASES).some((aliases) => findAlias(value, aliases).found))
  );
}

function unwrapBackup(value) {
  let candidate = decodeJsonStrings(value);
  for (let depth = 0; depth < 6; depth += 1) {
    if (Array.isArray(candidate)) return { students: candidate };
    if (!isRecord(candidate)) break;

    const stored = findAlias(candidate, [STORAGE_KEY]);
    if (stored.found) {
      candidate = decodeJsonStrings(stored.value);
      continue;
    }
    if (hasBackupFields(candidate)) return candidate;

    const rawStudents = Object.entries(candidate);
    if (
      rawStudents.length > 0 &&
      rawStudents.every(
        ([, student]) =>
          isRecord(student) &&
          findAlias(student, ["name", "nama", "studentName", "namaSiswa"]).found
      )
    ) {
      return {
        students: rawStudents.map(([id, student]) => ({ ...student, id: student.id ?? id })),
      };
    }

    const wrapper = findAlias(candidate, WRAPPER_ALIASES);
    if (!wrapper.found) break;
    candidate = decodeJsonStrings(wrapper.value);
  }
  throw new Error("File ini bukan JSON backup yang dikenali.");
}

function normalizeTypeKey(value) {
  const key = normalizeKey(value);
  return (
    Object.entries(TYPE_ALIASES).find(([, aliases]) =>
      aliases.some((alias) => normalizeKey(alias) === key)
    )?.[0] || null
  );
}

function normalizeStudentGrades(student) {
  const gradeSource = findAlias(student, [
    "grades",
    "scores",
    "gradesByType",
    "nilai",
    "nilaiPerJenis",
  ]);
  const grades = {};
  const normalizeGradeRows = (value) => {
    if (isRecord(value)) return value;
    if (!Array.isArray(value)) return null;
    return value.reduce((result, row, index) => {
      if (typeof row === "string" || typeof row === "number") {
        result[`import-grade-${index + 1}`] = row;
        return result;
      }
      if (!isRecord(row)) return result;
      const key = findAlias(row, [
        "itemId",
        "subjectId",
        "mapelId",
        "id",
        "subject",
        "mataPelajaran",
        "mapel",
        "name",
      ]);
      const score = findAlias(row, ["score", "nilai", "value", "grade", "skor"]);
      if (key.found && score.found) {
        result[normalizeDisplayValue(key.value)] = score.value;
      }
      return result;
    }, {});
  };
  if (isRecord(gradeSource.value)) {
    Object.entries(gradeSource.value).forEach(([key, value]) => {
      const type = normalizeTypeKey(key);
      const normalized = normalizeGradeRows(value);
      if (type && normalized) grades[type] = normalized;
    });
    if (Object.keys(grades).length === 0) grades.umum = gradeSource.value;
  } else if (Array.isArray(gradeSource.value)) {
    gradeSource.value.forEach((row, index) => {
      if (!isRecord(row)) return;
      const type = normalizeTypeKey(
        findAlias(row, ["type", "reportType", "raportType", "jenis", "kategori"])
          .value
      ) || "umum";
      const key = findAlias(row, [
        "itemId",
        "subjectId",
        "mapelId",
        "id",
        "subject",
        "mataPelajaran",
        "mapel",
        "name",
      ]);
      const score = findAlias(row, ["score", "nilai", "value", "grade", "skor"]);
      if (!key.found || !score.found) return;
      if (!grades[type]) grades[type] = {};
      grades[type][normalizeDisplayValue(key.value) || `import-grade-${index + 1}`] =
        score.value;
    });
  }

  Object.entries(TYPE_ALIASES).forEach(([type, aliases]) => {
    const direct = findAlias(
      student,
      aliases.flatMap((alias) => [`grades${alias}`, `nilai${alias}`])
    );
    const normalized = normalizeGradeRows(direct.value);
    if (normalized) grades[type] = normalized;
  });
  return grades;
}

function normalizeReportText(value, label) {
  if (value == null) return "";
  return normalizeDisplayValue(value);
}

function normalizeTkaReport(value) {
  if (!isRecord(value)) {
    throw new Error("Data laporan TKA pada backup tidak valid.");
  }

  const itemsField = findAlias(value, ["items", "results", "komponen", "hasil"]);
  let rawItems = itemsField.value;
  if (rawItems == null) rawItems = [];
  if (isRecord(rawItems)) {
    rawItems = Object.entries(rawItems).map(([id, item]) =>
      isRecord(item) ? { ...item, id: item.id ?? id } : item
    );
  }
  if (!Array.isArray(rawItems)) {
    throw new Error("Daftar komponen TKA pada backup tidak valid.");
  }

  const seenIds = new Set();
  const items = rawItems.map((item, index) => {
    if (typeof item === "string" || typeof item === "number") {
      item = { subject: String(item) };
    }
    if (!isRecord(item)) {
      throw new Error("Komponen TKA pada backup tidak valid.");
    }
    const idField = findAlias(item, ["id", "itemId", "componentId"]);
    let id = normalizeReportText(idField.value ?? `tka-import-${index + 1}`, "ID komponen TKA");
    if (!id) id = `tka-import-${index + 1}`;
    if (seenIds.has(id)) id = `${id}-${index + 1}`;
    seenIds.add(id);

    const subject = findAlias(item, ["subject", "name", "mataPelajaran", "komponen"]);
    const score = findAlias(item, ["score", "nilai", "skor"]);
    const predicate = findAlias(item, ["predicate", "predikat"]);
    const description = findAlias(item, ["description", "keterangan", "deskripsi"]);
    return {
      ...item,
      id,
      subject: normalizeReportText(subject.value, "Mata pelajaran TKA"),
      score: normalizeReportText(score.value, "Nilai TKA"),
      predicate: normalizeReportText(predicate.value, "Predikat TKA"),
      description: normalizeReportText(description.value, "Keterangan TKA"),
    };
  });
  const note = findAlias(value, ["note", "catatan"]);
  const cityDate = findAlias(value, ["cityDate", "tanggal", "tanggalTandaTangan"]);
  return {
    ...value,
    items,
    note: normalizeReportText(note.value, "Catatan TKA"),
    cityDate: normalizeReportText(cityDate.value, "Tanggal laporan TKA"),
  };
}

function normalizeIjazahData(value) {
  if (!isRecord(value)) {
    throw new Error("Data ijazah pada backup tidak valid.");
  }

  const fields = {
    diplomaNumber: ["diplomaNumber", "nomorIjazah", "noIjazah"],
    studentName: ["studentName", "namaPesertaDidik", "namaSiswa"],
    birthPlace: ["birthPlace", "tempatLahir"],
    birthDate: ["birthDate", "tanggalLahir"],
    nis: ["nis"],
    nisn: ["nisn"],
    className: ["className", "kelas"],
    program: ["program", "jurusan", "programKeahlian"],
    graduationStatus: ["graduationStatus", "statusKelulusan", "statusLulus"],
    issuePlace: ["issuePlace", "tempatTerbit", "tempatPenetapan"],
    issueDate: ["issueDate", "tanggalTerbit", "tanggalPenetapan"],
    curriculumVersion: [
      "curriculumVersion",
      "kurikulumVersion",
      "versiKurikulum",
      "kurikulum",
    ],
    customCurriculumVersion: [
      "customCurriculumVersion",
      "kurikulumKustom",
    ],
  };
  const result = { ...value };
  Object.entries(fields).forEach(([field, aliases]) => {
    const imported = findAlias(value, aliases);
    if (imported.found) {
      result[field] = normalizeReportText(imported.value, `Isian ijazah ${field}`);
    }
  });
  const grades = findAlias(value, ["grades", "nilai", "daftarNilai", "gradeRows"]);
  if (grades.found) {
    result.grades = normalizeDocumentItems(grades.value, "Ijazah");
  }
  return result;
}

function normalizeDocumentItems(value, label) {
  let entries = value;
  if (isRecord(entries)) {
    entries = Object.entries(entries).map(([id, item]) =>
      isRecord(item) ? { ...item, id: item.id ?? id } : item
    );
  }
  if (!Array.isArray(entries)) {
    throw new Error(`Daftar nilai ${label} pada backup tidak valid.`);
  }
  const seenIds = new Set();
  return entries.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`Baris nilai ${label} pada backup tidak valid.`);
    }
    const idField = findAlias(entry, ["id", "itemId"]);
    let id = normalizeReportText(idField.value ?? `${label.toLowerCase()}-${index + 1}`, `ID nilai ${label}`);
    if (!id) id = `${label.toLowerCase()}-${index + 1}`;
    if (seenIds.has(id)) id = `${id}-${index + 1}`;
    seenIds.add(id);
    const subject = findAlias(entry, ["subject", "name", "mataPelajaran", "mapel"]);
    const score = findAlias(entry, ["score", "nilai", "skor"]);
    const predicate = findAlias(entry, ["predicate", "predikat"]);
    const description = findAlias(entry, ["description", "keterangan", "deskripsi"]);
    const academicYear = findAlias(entry, [
      "academicYear",
      "schoolYear",
      "tahunAjaran",
      "tahunPelajaran",
    ]);
    const semester = findAlias(entry, ["semester", "term", "periode"]);
    return {
      ...entry,
      id,
      subject: normalizeReportText(subject.value, `Mata pelajaran ${label}`),
      score: normalizeReportText(score.value, `Nilai ${label}`),
      predicate: normalizeReportText(predicate.value, `Predikat ${label}`),
      description: normalizeReportText(description.value, `Keterangan ${label}`),
      ...(academicYear.found
        ? {
            academicYear: normalizeReportText(
              academicYear.value,
              `Tahun ajaran ${label}`
            ),
          }
        : {}),
      ...(semester.found
        ? { semester: normalizeReportText(semester.value, `Semester ${label}`) }
        : {}),
    };
  });
}

function normalizeAcademicDocument(value, label) {
  if (!isRecord(value)) {
    throw new Error(`Data ${label} pada backup tidak valid.`);
  }
  const result = { ...value };
  [
    ["items", ["items", "rows", "results", "daftarNilai", "komponen", "nilaiTranskrip"]],
    ["note", ["note", "catatan"]],
    ["cityDate", ["cityDate", "tanggal", "tanggalTandaTangan"]],
    ["academicYear", ["academicYear", "tahunAjaran", "tahunPelajaran"]],
    ["examPeriod", ["examPeriod", "periode", "semester"]],
    ["graduationStatus", ["graduationStatus", "statusKelulusan", "statusLulus"]],
    ["documentNumber", ["documentNumber", "nomorSurat", "noSurat"]],
  ].forEach(([field, aliases]) => {
    const imported = findAlias(value, aliases);
    if (!imported.found) return;
    result[field] =
      field === "items"
        ? normalizeDocumentItems(imported.value, label)
        : normalizeReportText(imported.value, `${field} ${label}`);
  });
  return result;
}

function normalizeTranscriptData(value) {
  const result = normalizeAcademicDocument(value, "Transkrip Nilai");
  const fields = {
    documentNumber: ["documentNumber", "nomorTranskrip", "noTranskrip"],
    studentName: ["studentName", "namaPesertaDidik", "namaSiswa"],
    birthPlace: ["birthPlace", "tempatLahir"],
    birthDate: ["birthDate", "tanggalLahir"],
    nis: ["nis"],
    nisn: ["nisn"],
    className: ["className", "kelas"],
    program: ["program", "jurusan", "programKeahlian"],
    curriculumVersion: [
      "curriculumVersion",
      "kurikulumVersion",
      "versiKurikulum",
      "kurikulum",
    ],
    customCurriculumVersion: ["customCurriculumVersion", "kurikulumKustom"],
  };
  Object.entries(fields).forEach(([field, aliases]) => {
    const imported = findAlias(value, aliases);
    if (imported.found) {
      result[field] = normalizeReportText(
        imported.value,
        `Isian transkrip ${field}`
      );
    }
  });
  const items = findAlias(value, [
    "items",
    "rows",
    "results",
    "daftarNilai",
    "komponen",
    "nilaiTranskrip",
    "transcriptGrades",
  ]);
  if (items.found) {
    result.items = normalizeDocumentItems(items.value, "Transkrip Nilai");
  }
  return result;
}

function normalizeStudents(value, warnings = []) {
  const entries = [];
  collectStudentEntries(value, entries, "", undefined, warnings);
  if (
    !entries.length &&
    value != null &&
    !(Array.isArray(value) && value.length === 0)
  ) {
    warnings.push("Daftar siswa kosong atau tidak dikenali.");
  }
  const seenIds = new Set();
  return entries.flatMap(({ key, student, classContext }, index) => {
    try {
      const idField = findAlias(student, ["id", "studentId", "studentKey", "idSiswa"]);
      const nameField = findAlias(student, STUDENT_NAME_ALIASES);
      const nisField = findAlias(student, ["nis", "noInduk", "nomorInduk"]);
      const nisnField = findAlias(student, ["nisn", "nationalStudentNumber"]);
      const classField = findAlias(student, STUDENT_CLASS_ALIASES);
      const yearField = findAlias(student, [
        "academicYear",
        "schoolYear",
        "tahunAjaran",
        "tahunPelajaran",
      ]);
      const semesterField = findAlias(student, ["semester", "term"]);
      const name =
        nameField.value == null || nameField.value === ""
          ? `Siswa ${index + 1}`
          : normalizeDisplayValue(nameField.value);
      let id = String(idField.value ?? key ?? `imported-${index + 1}`).trim();
      if (!id) id = `imported-${index + 1}`;
      if (seenIds.has(id)) id = `${id}-${index + 1}`;
      seenIds.add(id);

      const normalizedStudent = {
        ...student,
        id,
        name,
        nis: normalizeDisplayValue(nisField.value),
        nisn: normalizeDisplayValue(nisnField.value),
        className: normalizeDisplayValue(
          classField.found ? classField.value : ""
        ) || classContext,
        academicYear: yearField.found
          ? normalizeDisplayValue(yearField.value)
          : "",
        semester: semesterField.found
          ? normalizeDisplayValue(semesterField.value)
          : "",
        grades: normalizeStudentGrades(student),
      };

      const documents = [
        ["tkaReport", ["tkaReport", "hasilTka", "laporanTka"], normalizeTkaReport],
        ["ijazahData", ["ijazahData", "dataIjazah", "diplomaData"], normalizeIjazahData],
        ["utsData", ["utsData", "dataUts", "laporanUts"], normalizeAcademicDocument],
        ["uasData", ["uasData", "dataUas", "laporanUas"], normalizeAcademicDocument],
        ["sklData", ["sklData", "dataSkl", "suratKeteranganLulus"], normalizeAcademicDocument],
        [
          "transcriptData",
          ["transcriptData", "dataTranskrip", "transkripNilai", "nilaiTranskrip", "transcript"],
          normalizeTranscriptData,
        ],
      ];
      documents.forEach(([field, aliases, normalize]) => {
        const document = findAlias(student, aliases);
        if (!document.found || document.value == null) return;
        try {
          normalizedStudent[field] =
            normalize === normalizeAcademicDocument
              ? normalize(document.value, field.replace("Data", "").toUpperCase())
              : normalize(document.value);
        } catch (error) {
          delete normalizedStudent[field];
          warnings.push(
            `${name}: dokumen ${field} dilewati (${error.message || "format tidak dikenali"}).`
          );
        }
      });
      return [normalizedStudent];
    } catch (error) {
      warnings.push(
        `Baris siswa ${index + 1} dilewati (${error.message || "format tidak dikenali"}).`
      );
      return [];
    }
  });
}

function normalizeItem(item, type, index, seenIds) {
  if (typeof item === "string" || typeof item === "number") item = { name: String(item) };
  if (!isRecord(item)) return null;

  const nameField = findAlias(item, [
    "name",
    "nama",
    "subject",
    "subjectName",
    "mapel",
    "mataPelajaran",
    "component",
    "komponen",
  ]);
  const itemName = String(nameField.value ?? `Mapel ${index + 1}`);
  const idField = findAlias(item, ["id", "itemId", "subjectId", "mapelId", "code", "kode"]);
  const generatedId =
    `${type}-import-${normalizeKey(itemName).slice(0, 40) || index + 1}`;
  let id = String(idField.value ?? generatedId);
  if (seenIds.has(id)) id = `${id}-${index + 1}`;
  seenIds.add(id);

  const kkmField = findAlias(item, ["kkm", "minimumScore", "nilaiMinimum"]);
  const weightField = findAlias(item, ["weight", "bobot", "persentase"]);
  return {
    ...item,
    id,
    name: itemName,
    kkm: kkmField.value ?? 70,
    weight: weightField.value ?? 0,
  };
}

function getTypeValue(record, type) {
  return findAlias(record, TYPE_ALIASES[type]);
}

function asItemArray(value) {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return null;
  const entries = Object.entries(value);
  if (
    entries.length > 0 &&
    entries.every(([, item]) =>
      isRecord(item) || typeof item === "string" || typeof item === "number"
    )
  ) {
    return entries.map(([id, item]) =>
      isRecord(item) ? { ...item, id: item.id ?? id } : item
    );
  }
  return null;
}

function normalizeItems(source, fallback) {
  const byTypeField = findAlias(source, FIELD_ALIASES.itemsByType);
  const flatItemsField = findAlias(source, FIELD_ALIASES.items);
  const rawByType = isRecord(byTypeField.value)
    ? byTypeField.value
    : isRecord(flatItemsField.value)
    ? flatItemsField.value
    : {};
  const flatHasTypeKeys =
    isRecord(flatItemsField.value) &&
    Object.keys(flatItemsField.value).some((key) => normalizeTypeKey(key));
  const rawFlatItems = flatHasTypeKeys
    ? null
    : asItemArray(flatItemsField.value) || asItemArray(byTypeField.value);
  const groupedFlatItems = Object.fromEntries(
    Object.keys(RAPORT_TYPES).map((type) => [type, []])
  );

  rawFlatItems?.forEach((item) => {
    const typeField = findAlias(item, ["type", "raportType", "jenis", "kategori"]);
    const type = normalizeTypeKey(typeField.value) || "umum";
    groupedFlatItems[type].push(item);
  });

  const perTypeFields = {
    umum: ["umumItems", "mapelUmum", "mapelKejuruan"],
    diniyah: ["diniyahItems", "mapelDiniyah"],
    tahfidz: ["tahfidzItems", "komponenTahfidz"],
  };
  const itemsByType = {};
  const providedByType = {};

  Object.entries(RAPORT_TYPES).forEach(([type, config]) => {
    const typed = getTypeValue(rawByType, type);
    const direct = findAlias(source, perTypeFields[type]);
    const typedFlat = groupedFlatItems[type];
    const typedItems = asItemArray(typed.value);
    const directItems = asItemArray(direct.value);
    providedByType[type] = Boolean(
      (typed.found && typedItems) ||
        (direct.found && directItems) ||
        typedFlat.length > 0
    );
    let values;
    if (typedItems) values = typedItems;
    else if (directItems) values = directItems;
    else if (typedFlat.length > 0) values = typedFlat;
    else if (Array.isArray(fallback?.[type])) values = fallback[type];
    else values = config.defaultItems;

    const seenIds = new Set();
    itemsByType[type] = values
      .map((item, index) => normalizeItem(item, type, index, seenIds))
      .filter(Boolean);
  });

  return {
    itemsByType,
    providedByType,
    found:
      byTypeField.found ||
      flatItemsField.found ||
      Object.values(perTypeFields).some((aliases) => findAlias(source, aliases).found),
  };
}

function mapLegacyGradeKeys(students, itemsByType) {
  return students.map((student) => {
    const grades = { ...student.grades };
    Object.entries(itemsByType).forEach(([type, items]) => {
      const typeGrades = isRecord(grades[type]) ? { ...grades[type] } : {};
      items.forEach((item) => {
        if (typeGrades[item.id] !== undefined) return;
        const legacyKey = Object.keys(typeGrades).find(
          (key) => normalizeKey(key) === normalizeKey(item.name)
        );
        if (legacyKey !== undefined) typeGrades[item.id] = typeGrades[legacyKey];
      });
      grades[type] = typeGrades;
    });
    return { ...student, grades };
  });
}

function normalizeSchoolInfo(source, fallback) {
  const schoolField = findAlias(source, FIELD_ALIASES.schoolInfo);
  const imported = isRecord(schoolField.value)
    ? schoolField.value
    : typeof schoolField.value === "string"
    ? { schoolName: schoolField.value }
    : {};
  const base = fallback || DEFAULT_SCHOOL_INFO;
  const result = { ...base, ...imported };
  const fieldAliases = {
    schoolName: ["schoolName", "namaSekolah", "school"],
    schoolSubName: ["schoolSubName", "subTitle", "yayasan"],
    address: ["address", "alamatSekolah", "alamat"],
    logoUrl: ["logoUrl", "schoolLogo", "logo"],
    curriculumVersion: [
      "curriculumVersion",
      "kurikulumVersion",
      "versiKurikulum",
      "kurikulumAktif",
    ],
    customCurriculumVersion: [
      "customCurriculumVersion",
      "kurikulumKustom",
      "versiKurikulumLainnya",
    ],
    cityDate: ["cityDate", "reportDate", "tanggalRaport", "tanggalCetakRaport"],
    tahfidzDate: ["tahfidzDate", "tanggalRaportTahfidz"],
    principalName: ["principalName", "namaKepalaSekolah", "namaKepsek"],
    principalTitle: ["principalTitle", "jabatanKepalaSekolah"],
    principalNip: ["principalNip", "nipKepalaSekolah"],
    principalNuptk: ["principalNuptk", "nuptkKepalaSekolah"],
    homeroomName: ["homeroomName", "namaWaliKelas", "namaGuruPembimbing"],
    homeroomTitle: ["homeroomTitle", "jabatanWaliKelas"],
    coordinatorName: ["coordinatorName", "namaKoordinatorTahfidz"],
    coordinatorTitle: ["coordinatorTitle", "jabatanKoordinatorTahfidz"],
  };

  Object.entries(fieldAliases).forEach(([field, aliases]) => {
    const value = findAlias(imported, aliases);
    const directValue = value.found ? value : findAlias(source, aliases);
    if (directValue.found) result[field] = directValue.value;
  });
  return result;
}

function normalizeSignatureValue(value) {
  if (typeof value === "string") return value;
  if (isRecord(value)) {
    const data = findAlias(value, ["dataUrl", "data", "src", "url"]);
    if (typeof data.value === "string") return data.value;
  }
  return "";
}

function normalizeSignatures(source, schoolInfo, fallback) {
  const signatureField = findAlias(source, FIELD_ALIASES.globalSignatures);
  const imported = isRecord(signatureField.value) ? signatureField.value : {};
  const signatures = {};

  Object.entries(SIGNATURE_ALIASES).forEach(([role, aliases]) => {
    const currentValue = findAlias(imported, aliases);
    const legacyField = LEGACY_SIGNATURE_FIELDS[role];
    const legacyValue = findAlias(schoolInfo, [legacyField]);
    const directValue = findAlias(source, [
      ...aliases.map((alias) => `signature${alias}`),
      ...aliases.map((alias) => `ttd${alias}`),
    ]);
    const value = currentValue.found
      ? currentValue.value
      : legacyValue.found
      ? legacyValue.value
      : directValue.found
      ? directValue.value
      : fallback?.[role] || "";
    signatures[role] = normalizeSignatureValue(value);
  });
  return signatures;
}

function normalizePredicates(source, fallback) {
  const field = findAlias(source, FIELD_ALIASES.predicates);
  if (!field.found) return fallback || DEFAULT_PREDICATES;
  const entries = Array.isArray(field.value)
    ? field.value
    : isRecord(field.value)
    ? Object.values(field.value)
    : [];
  const normalized = entries
    .filter(isRecord)
    .map((predicate, index) => {
      const min = findAlias(predicate, ["min", "minimum", "nilaiMinimum", "from"]);
      const label = findAlias(predicate, ["label", "name", "nama", "predikat"]);
      const arabic = findAlias(predicate, ["arabic", "arabicText", "teksArab"]);
      return {
        ...predicate,
        min: Number(min.value ?? (index === entries.length - 1 ? 0 : 100 - index * 10)),
        label: String(label.value ?? `Predikat ${index + 1}`),
        arabic: String(arabic.value ?? ""),
      };
    });
  return normalized.length > 0 ? normalized : DEFAULT_PREDICATES;
}

function normalizeYears(source, fallback) {
  const field = findAlias(source, FIELD_ALIASES.academicYears);
  if (!field.found) {
    return fallback || DEFAULT_ACADEMIC_YEARS;
  }
  const values = Array.isArray(field.value) ? field.value : [field.value];
  const years = values.map((year) => String(year || "").trim()).filter(Boolean);
  return years.length > 0 ? years : DEFAULT_ACADEMIC_YEARS;
}

function normalizeWeightSettings(source, itemsByType, fallback) {
  const field = findAlias(source, FIELD_ALIASES.useWeightsByType);
  const raw = isRecord(field.value) ? field.value : {};
  return Object.fromEntries(
    Object.keys(RAPORT_TYPES).map((type) => {
      const imported = getTypeValue(raw, type);
      const value =
        typeof imported.value === "boolean"
          ? imported.value
          : typeof fallback?.[type] === "boolean"
          ? fallback[type]
          : itemsByType[type].some((item) => Number(item.weight) > 0);
      return [type, value];
    })
  );
}

function normalizeObjectives(value) {
  const entries = Array.isArray(value)
    ? value
    : isRecord(value)
    ? Object.entries(value).map(([id, objective]) =>
        isRecord(objective) ? { ...objective, id: objective.id ?? id } : objective
      )
    : value == null
    ? null
    : [value];
  if (!entries) return value;
  return entries.map((objective, index) => {
    if (typeof objective === "string") {
      return {
        id: `pasca-pkl-objective-${index + 1}`,
        objective,
        score: "",
        description: "",
      };
    }
    if (!isRecord(objective)) return objective;
    const text = findAlias(objective, ["objective", "tujuan", "name", "nama"]);
    const score = findAlias(objective, ["score", "skor", "nilai"]);
    const description = findAlias(objective, ["description", "deskripsi", "keterangan"]);
    return {
      ...objective,
      id: objective.id || `pasca-pkl-objective-${index + 1}`,
      objective: String(text.value ?? ""),
      score: String(score.value ?? ""),
      description: String(description.value ?? ""),
    };
  });
}

function normalizePascaRecord(value) {
  if (!isRecord(value)) return {};
  const result = { ...value };
  const fields = {
    academicYear: ["academicYear", "tahunAjaran", "tahunPelajaran"],
    studentName: ["studentName", "namaPesertaDidik", "namaSiswa"],
    nis: ["nis"],
    nisn: ["nisn"],
    className: [
      "className",
      "kelas",
      "kelasName",
      "grade",
      "gradeName",
      "gradeLevel",
      "jenjang",
      "tingkatKelas",
    ],
    leftSignature: ["leftSignature", "signatureKiri", "ttdKiri", "ttdGuruPembimbing"],
    programKeahlian: ["programKeahlian", "program"],
    concentrationKeahlian: ["concentrationKeahlian", "konsentrasiKeahlian"],
    pklPlace: ["pklPlace", "tempatPkl", "tempatPrakerin"],
    pklStartDate: ["pklStartDate", "tanggalMulaiPkl", "tanggalMulai"],
    pklEndDate: ["pklEndDate", "tanggalSelesaiPkl", "tanggalSelesai"],
    instructorName: ["instructorName", "namaInstruktur"],
    advisorName: ["advisorName", "namaPembimbing"],
    finalEvaluation: ["finalEvaluation", "evaluasiAkhir", "catatanAkhir"],
    cityDate: ["cityDate", "tanggalTandaTangan"],
    leftSignTitle: ["leftSignTitle", "jabatanKiri"],
    leftSignName: ["leftSignName", "namaKiri"],
    rightSignTitle: ["rightSignTitle", "jabatanKanan"],
    rightSignName: ["rightSignName", "namaKanan"],
    rightSignature: [
      "rightSignature",
      "signatureKanan",
      "ttdKanan",
      "ttdPembimbingDuniaKerja",
    ],
  };
  Object.entries(fields).forEach(([field, aliases]) => {
    const imported = findAlias(value, aliases);
    if (imported.found) {
      result[field] =
        field === "leftSignature" || field === "rightSignature"
          ? normalizeSignatureValue(imported.value)
          : imported.value;
    }
  });

  const objectives = findAlias(value, [
    "objectives",
    "learningObjectives",
    "tujuanPembelajaran",
    "tujuanPkl",
    "tujuan",
    "tp",
  ]);
  if (objectives.found) result.objectives = normalizeObjectives(objectives.value);

  const absencesField = findAlias(value, ["absences", "ketidakhadiran"]);
  const absences = isRecord(absencesField.value) ? { ...absencesField.value } : {};
  [
    ["sick", ["sick", "sakit"]],
    ["permission", ["permission", "izin", "ijin"]],
    ["withoutNotice", ["withoutNotice", "tanpaKeterangan", "alpa"]],
  ].forEach(([field, aliases]) => {
    const imported = findAlias(absences, aliases);
    if (imported.found) absences[field] = imported.value;
  });
  if (absencesField.found || Object.keys(absences).length > 0) {
    result.absences = absences;
  }
  return result;
}

function normalizePascaData(source, students, fallback) {
  const field = findAlias(source, FIELD_ALIASES.pascaPklByStudent);
  const result = {};
  const assign = (id, value) => {
    if (isRecord(value)) result[id] = normalizePascaRecord(value);
  };

  if (isRecord(field.value)) {
    const isSingleRecord = findAlias(field.value, [
      "studentId",
      "idSiswa",
      "objectives",
      "learningObjectives",
      "tujuanPembelajaran",
      "tujuanPkl",
      "tujuan",
      "tp",
      "studentName",
      "namaPesertaDidik",
      "finalEvaluation",
      "evaluasiAkhir",
    ]).found;
    if (isSingleRecord) {
      const id = findAlias(field.value, ["studentId", "idSiswa", "id"]);
      const name = findAlias(field.value, [
        "studentName",
        "namaSiswa",
        "namaPesertaDidik",
      ]);
      const student =
        students.find((item) => String(item.id) === String(id.value)) ||
        students.find(
          (item) => name.found && normalizeKey(item.name) === normalizeKey(name.value)
        ) ||
        students.find((item) => isGradeTwelve(item.className)) ||
        students[0];
      assign(String(id.value ?? student?.id ?? "pasca-pkl"), field.value);
    } else {
      Object.entries(field.value).forEach(([key, value]) => {
        const student = students.find(
          (item) =>
            String(item.id) === key || normalizeKey(item.name) === normalizeKey(key)
        );
        assign(String(student?.id ?? key), value);
      });
    }
  } else if (Array.isArray(field.value)) {
    field.value.forEach((value, index) => {
      if (!isRecord(value)) return;
      const id = findAlias(value, ["studentId", "idSiswa", "student"]);
      const name = findAlias(value, ["studentName", "namaSiswa", "namaPesertaDidik"]);
      const student =
        students.find(
          (item) =>
            (id.found && String(item.id) === String(id.value)) ||
            (name.found && normalizeKey(item.name) === normalizeKey(name.value))
        ) || students[index];
      assign(String(student?.id ?? id.value ?? `pasca-pkl-${index + 1}`), value);
    });
  }

  students.forEach((student) => {
    const nested = findAlias(student, ["pascaPkl", "pascaPKL", "dataPascaPkl"]);
    if (nested.found && !result[student.id]) assign(String(student.id), nested.value);
  });

  if (Object.keys(result).length > 0 || field.found) return result;
  return fallback || {};
}

function normalizeNoteDefaults(source, fallback) {
  const notes = findAlias(source, FIELD_ALIASES.noteDefaults);
  const weightNotes = findAlias(source, FIELD_ALIASES.weightNotes);
  if (notes.found || weightNotes.found) {
    const noteValue = isRecord(notes.value) ? notes.value : {};
    const legacyWeights = isRecord(weightNotes.value)
      ? weightNotes.value
      : isRecord(noteValue.weightNotes)
      ? noteValue.weightNotes
      : {};
    return {
      ...noteValue,
      weight: {
        ...legacyWeights,
        ...(isRecord(noteValue.weight) ? noteValue.weight : {}),
      },
    };
  }
  return fallback || {};
}

function hasRawStudentMap(value) {
  if (!isRecord(value)) return false;
  const entries = Object.entries(value);
  return (
    entries.length > 0 &&
    entries.every(
      ([, student]) =>
        isRecord(student) &&
        findAlias(student, ["name", "nama", "studentName", "namaSiswa"]).found
    )
  );
}

export function normalizeImportBackup(input, fallback = {}) {
  const source = unwrapBackup(input);
  const warnings = [];
  const studentsField = findAlias(source, FIELD_ALIASES.students);
  const rawStudents =
    studentsField.found &&
    studentsField.value != null &&
    studentsField.value !== "" &&
    !(isRecord(studentsField.value) && Object.keys(studentsField.value).length === 0)
      ? studentsField.value
      : hasRawStudentMap(source)
      ? source
      : undefined;
  const itemsField =
    findAlias(source, FIELD_ALIASES.itemsByType).found ||
    findAlias(source, FIELD_ALIASES.items).found ||
    findAlias(source, FIELD_ALIASES.typedItems).found;
  const schoolField = findAlias(source, FIELD_ALIASES.schoolInfo);
  const signaturesField = findAlias(source, FIELD_ALIASES.globalSignatures);
  const pascaField = findAlias(source, FIELD_ALIASES.pascaPklByStudent);
  const otherFields = [
    FIELD_ALIASES.schoolFields,
    FIELD_ALIASES.predicates,
    FIELD_ALIASES.academicYears,
    FIELD_ALIASES.noteDefaults,
    FIELD_ALIASES.weightNotes,
    FIELD_ALIASES.useWeightsByType,
  ].some((aliases) => findAlias(source, aliases).found);
  const providedSettings = {
    schoolInfo:
      schoolField.found ||
      findAlias(source, FIELD_ALIASES.schoolFields).found,
    globalSignatures:
      signaturesField.found ||
      Object.values(LEGACY_SIGNATURE_FIELDS).some((field) =>
        findAlias(source, [field]).found
      ),
    predicates: findAlias(source, FIELD_ALIASES.predicates).found,
    noteDefaults:
      findAlias(source, FIELD_ALIASES.noteDefaults).found ||
      findAlias(source, FIELD_ALIASES.weightNotes).found,
    academicYears: findAlias(source, FIELD_ALIASES.academicYears).found,
    useWeightsByType: findAlias(source, FIELD_ALIASES.useWeightsByType).found,
  };
  if (
    rawStudents === undefined &&
    !itemsField &&
    !schoolField.found &&
    !signaturesField.found &&
    !pascaField.found &&
    !otherFields
  ) {
    throw new Error("File ini tidak berisi data backup yang didukung.");
  }

  const initialStudents =
    rawStudents !== undefined
      ? normalizeStudents(rawStudents, warnings)
      : fallback.students || INITIAL_STUDENTS;
  const normalizedItems = normalizeItems(source, fallback.itemsByType);
  const students = mapLegacyGradeKeys(
    initialStudents,
    normalizedItems.itemsByType
  );
  const schoolInfo = normalizeSchoolInfo(source, fallback.schoolInfo);

  return {
    students,
    itemsByType: normalizedItems.itemsByType,
    schoolInfo,
    globalSignatures: normalizeSignatures(
      source,
      schoolField.value,
      fallback.globalSignatures,
    ),
    predicates: normalizePredicates(source, fallback.predicates),
    noteDefaults: normalizeNoteDefaults(source, fallback.noteDefaults),
    academicYears: normalizeYears(source, fallback.academicYears),
    useWeightsByType: normalizeWeightSettings(
      source,
      normalizedItems.itemsByType,
      fallback.useWeightsByType
    ),
    pascaPklByStudent: normalizePascaData(
      source,
      students,
      fallback.pascaPklByStudent
    ),
    warnings,
    provided: {
      students: rawStudents !== undefined,
      itemsByType: normalizedItems.providedByType,
      pascaPklByStudent: pascaField.found,
      settings: providedSettings,
    },
  };
}
