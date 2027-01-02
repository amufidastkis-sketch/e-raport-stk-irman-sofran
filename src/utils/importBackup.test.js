import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_ACADEMIC_YEARS,
  DEFAULT_PREDICATES,
  DEFAULT_SCHOOL_INFO,
  RAPORT_TYPES,
} from "../data/defaultData.js";
import {
  getItemsForStudent,
  isGradeTwelve,
  normalizeClassNameKey,
} from "./calculations.js";
import { normalizeImportBackup } from "./importBackup.js";
import {
  mergeImportContribution,
  removeImportContribution,
} from "./importHistory.js";

function createCurrentState() {
  return {
    students: [],
    itemsByType: Object.fromEntries(
      Object.entries(RAPORT_TYPES).map(([type, config]) => [
        type,
        config.defaultItems.map((item) => ({ ...item })),
      ])
    ),
    schoolInfo: { ...DEFAULT_SCHOOL_INFO },
    globalSignatures: {},
    predicates: DEFAULT_PREDICATES,
    noteDefaults: {},
    academicYears: DEFAULT_ACADEMIC_YEARS,
    useWeightsByType: {},
    pascaPklByStudent: {},
    importedFiles: [],
  };
}

function importBackup(current, backup, id) {
  const normalized = normalizeImportBackup(backup, current);
  const { state, record } = mergeImportContribution(current, normalized, {
    id,
    name: `${id}.json`,
  });
  return {
    ...state,
    importedFiles: [...current.importedFiles, record],
  };
}

test("normalizes Kelas XII aliases without losing parallel-class identity", () => {
  assert.equal(normalizeClassNameKey("Kelas XII TKJ-1"), "xiitkj1");
  assert.equal(normalizeClassNameKey("12 TKJ 1"), "xiitkj1");
  assert.equal(normalizeClassNameKey("XII (Dua Belas) TKJ 1"), "xiitkj1");
  assert.equal(isGradeTwelve("Kelas XII-A"), true);
  assert.equal(isGradeTwelve("12A"), true);
  assert.equal(isGradeTwelve("XI TKJ-1"), false);
});

test("imports optional empty fields and Kelas XII grades, signatures, dates, and TP", () => {
  const current = createCurrentState();
  const normalized = normalizeImportBackup(
    {
      students: [
        {
          id: "s12",
          name: "Santri XII",
          className: "12A",
          grades: { umum: { "Matematika XII": 87 } },
        },
      ],
      itemsByType: {
        umum: [{ id: "u12", name: "Matematika XII", kkm: 70 }],
      },
      schoolInfo: {
        principalName: "Kepala Sekolah Baru",
        cityDate: "Serang, 1 Januari 2027",
      },
      globalSignatures: { principal: "data:image/png;base64,signature" },
      pascaPklByStudent: {
        s12: {
          studentId: "s12",
          studentName: "Santri XII",
          TP: { "tp-1": { tujuan: "Menerapkan kompetensi keahlian" } },
          ttdKiri: { dataUrl: "data:image/png;base64,pasca" },
        },
      },
      predicates: null,
    },
    current
  );

  assert.equal(normalized.students[0].grades.umum.u12, 87);
  assert.equal(normalized.schoolInfo.principalName, "Kepala Sekolah Baru");
  assert.equal(normalized.schoolInfo.cityDate, "Serang, 1 Januari 2027");
  assert.equal(
    normalized.globalSignatures.principal,
    "data:image/png;base64,signature"
  );
  assert.equal(
    normalized.pascaPklByStudent.s12.objectives[0].objective,
    "Menerapkan kompetensi keahlian"
  );
  assert.equal(
    normalized.pascaPklByStudent.s12.leftSignature,
    "data:image/png;base64,pasca"
  );

  const emptyOptionals = normalizeImportBackup(
    {
      students: null,
      itemsByType: {},
      pascaPklByStudent: null,
      schoolInfo: { principalName: "Kepala Sekolah Baru" },
    },
    current
  );
  assert.equal(emptyOptionals.provided.students, false);
  assert.equal(emptyOptionals.students.length, 0);
});

test("maps a single Pasca PKL record to its matching student name", () => {
  const normalized = normalizeImportBackup(
    {
      students: [
        { id: "s12a", name: "Santri A", className: "XII-A" },
        { id: "s12b", name: "Santri B", className: "XII-B" },
      ],
      pascaPklByStudent: {
        studentName: "Santri B",
        TP: { "tp-1": { nama: "Kompetensi praktik" } },
      },
    },
    createCurrentState()
  );

  assert.deepEqual(Object.keys(normalized.pascaPklByStudent), ["s12b"]);
  assert.equal(
    normalized.pascaPklByStudent.s12b.objectives[0].objective,
    "Kompetensi praktik"
  );
});

test("validates and normalizes TKA, ijazah, and transcript backup data", () => {
  const normalized = normalizeImportBackup(
    {
      schoolInfo: {
        curriculumVersion: "merdeka-2024",
        customCurriculumVersion: "",
      },
      students: [
        {
          id: "s12",
          name: "Santri XII",
          className: "XII-A",
          tkaReport: {
            items: [
              {
                id: "tka-1",
                subject: "Matematika",
                score: 88,
                predikat: "Baik",
                keterangan: "Memenuhi capaian",
              },
            ],
            catatan: "Tingkatkan latihan",
            cityDate: "Serang, 1 Juni 2027",
          },
          ijazahData: {
            nomorIjazah: "IJ-001",
            namaPesertaDidik: "Santri XII",
            statusKelulusan: "LULUS",
            kurikulum: "merdeka-2025",
            daftarNilai: [
              { id: "grade-1", mataPelajaran: "Bahasa Indonesia", nilai: 91 },
            ],
          },
          dataUts: {
            periode: "Semester 1",
            daftarNilai: [
              { id: "uts-1", mataPelajaran: "Matematika", nilai: 89 },
            ],
          },
          dataUas: {
            semester: "Semester 2",
            items: [{ id: "uas-1", subject: "Fiqih", score: 92 }],
          },
          dataSkl: {
            nomorSurat: "SKL-001",
            statusKelulusan: "LULUS",
          },
          transkripNilai: {
            nomorTranskrip: "TR-001",
            kurikulum: "k13",
            daftarNilai: [
              {
                id: "tr-1",
                tahunAjaran: "2025/2026",
                semester: "Semester 1",
                mataPelajaran: "Matematika",
                nilai: 90,
                predikat: "A",
              },
            ],
          },
        },
      ],
    },
    createCurrentState()
  );

  assert.equal(normalized.students[0].tkaReport.items[0].score, "88");
  assert.equal(normalized.students[0].tkaReport.items[0].predicate, "Baik");
  assert.equal(
    normalized.students[0].tkaReport.items[0].description,
    "Memenuhi capaian"
  );
  assert.equal(normalized.students[0].ijazahData.diplomaNumber, "IJ-001");
  assert.equal(normalized.students[0].ijazahData.graduationStatus, "LULUS");
  assert.equal(normalized.students[0].ijazahData.curriculumVersion, "merdeka-2025");
  assert.equal(normalized.students[0].ijazahData.grades[0].score, "91");
  assert.equal(normalized.students[0].utsData.items[0].subject, "Matematika");
  assert.equal(normalized.students[0].uasData.items[0].score, "92");
  assert.equal(normalized.students[0].sklData.graduationStatus, "LULUS");
  assert.equal(normalized.students[0].transcriptData.documentNumber, "TR-001");
  assert.equal(normalized.students[0].transcriptData.curriculumVersion, "k13");
  assert.equal(
    normalized.students[0].transcriptData.items[0].academicYear,
    "2025/2026"
  );
  assert.equal(
    normalized.students[0].transcriptData.items[0].subject,
    "Matematika"
  );
  assert.equal(normalized.schoolInfo.curriculumVersion, "merdeka-2024");
  const partiallyValid = normalizeImportBackup(
    {
      students: [
        {
          id: "bad",
          name: "Data Tetap Diimpor",
          className: "XII-A",
          tkaReport: { items: "bukan daftar komponen" },
          grades: { umum: { Matematika: 85 } },
        },
      ],
    },
    createCurrentState()
  );
  assert.equal(partiallyValid.students[0].name, "Data Tetap Diimpor");
  assert.equal(partiallyValid.students[0].tkaReport, undefined);
  assert.equal(
    partiallyValid.students[0].grades.umum.Matematika,
    85
  );
  assert.match(partiallyValid.warnings[0], /dokumen tkaReport dilewati/);
});

test("normalizes grouped rosters and preserves class context", () => {
  const normalized = normalizeImportBackup(
    {
      siswaPerKelas: {
        "Kelas XII TKJ-1": [
          {
            id: "s12-1",
            namaLengkap: "Santri TKJ",
            nilai: [
              {
                jenis: "mapelDiniyah",
                mataPelajaran: "Fiqih",
                nilai: 93,
              },
            ],
          },
        ],
        "Kelas XI": {
          "s11-1": { nama: "Santri XI", nis: "11001" },
        },
      },
    },
    createCurrentState()
  );

  assert.equal(normalized.students.length, 2);
  assert.equal(normalized.students[0].className, "Kelas XII TKJ-1");
  assert.equal(normalized.students[0].grades.diniyah.Fiqih, 93);
  assert.equal(normalized.students[1].name, "Santri XI");
  assert.equal(normalized.students[1].className, "Kelas XI");
});

test("matches students when the import omits academic year and semester", () => {
  const current = createCurrentState();
  current.students = [
    {
      id: "existing",
      name: "Santri XII",
      className: "12-A",
      academicYear: "2025/2026",
      semester: "Semester 2",
      grades: { umum: { existing: 70 } },
    },
  ];
  const normalized = normalizeImportBackup(
    {
      students: [
        {
          id: "legacy-id",
          name: "Santri XII",
          className: "Kelas XII-A",
          nilai: { umum: { Matematika: 94 } },
        },
      ],
    },
    current
  );
  const { state, record } = mergeImportContribution(current, normalized, {
    id: "partial-period-import",
    name: "legacy.json",
  });

  assert.equal(state.students.length, 1);
  assert.equal(state.students[0].id, "existing");
  assert.equal(state.students[0].academicYear, "2025/2026");
  assert.equal(state.students[0].semester, "Semester 2");
  assert.equal(state.students[0].grades.umum.Matematika, 94);
  assert.deepEqual(record.added.students, []);
});

test("merges grades from three files and undoes only their shared contribution", () => {
  let state = createCurrentState();
  state.students = [
    {
      id: "existing",
      name: "Santri",
      className: "XII-A",
      academicYear: "2026/2027",
      semester: "Semester 2",
      grades: { umum: {} },
    },
  ];
  const backup = {
    students: [
      {
        id: "existing",
        name: "Santri",
        className: "12A",
        grades: { umum: { matematika: 91 } },
      },
    ],
  };
  state = importBackup(state, backup, "grade-import-a");
  state = importBackup(state, backup, "grade-import-b");
  state = importBackup(
    state,
    {
      students: [
        {
          id: "existing",
          name: "Santri",
          className: "XII-A",
          grades: { diniyah: { Fiqih: 87 } },
        },
      ],
    },
    "grade-import-c"
  );

  assert.equal(state.students.length, 1);
  assert.equal(state.students[0].grades.umum.matematika, 91);
  assert.equal(state.students[0].grades.diniyah.Fiqih, 87);

  state = removeImportContribution(state, "grade-import-a");
  assert.equal(state.students[0].grades.umum.matematika, 91);
  state = removeImportContribution(state, "grade-import-b");
  assert.equal(state.students[0].grades.umum.matematika, undefined);
  assert.equal(state.students[0].grades.diniyah.Fiqih, 87);
  state = removeImportContribution(state, "grade-import-c");
  assert.equal(state.students[0].grades.diniyah.Fiqih, undefined);
});

test("keeps homeroom signatures per imported student across 3+ files", () => {
  let state = createCurrentState();
  const firstStudent = {
    id: "student-a",
    name: "Santri A",
    className: "XII-A",
    academicYear: "2026/2027",
    semester: "Semester 2",
  };
  state = importBackup(
    state,
    {
      students: [firstStudent],
      globalSignatures: { homeroom: "signature-class-a" },
      schoolInfo: { homeroomName: "Wali Kelas A" },
    },
    "signature-import-a"
  );
  state = importBackup(
    state,
    {
      students: [
        {
          id: "student-b",
          name: "Santri B",
          className: "XII-B",
          academicYear: "2026/2027",
          semester: "Semester 2",
          uasData: { items: [{ id: "uas", subject: "Bahasa", score: "90" }] },
          transcriptData: {
            documentNumber: "TR-B",
            items: [{ id: "transcript-b", subject: "Fiqih", score: "88" }],
          },
        },
      ],
      globalSignatures: { homeroom: "signature-class-b" },
      schoolInfo: { homeroomName: "Wali Kelas B" },
    },
    "signature-import-b"
  );
  state = importBackup(
    state,
    {
      students: [
        {
          ...firstStudent,
          sklData: { graduationStatus: "LULUS", note: "Selesai" },
        },
      ],
      globalSignatures: { homeroom: "signature-last-file" },
    },
    "signature-import-c"
  );

  assert.equal(state.importedFiles.length, 3);
  assert.equal(state.students[0].signatureOverrides.homeroom, "signature-class-a");
  assert.equal(state.students[1].signatureOverrides.homeroom, "signature-class-b");
  assert.equal(state.students[1].uasData.items[0].score, "90");
  assert.equal(
    state.students[1].transcriptData.items[0].subject,
    "Fiqih"
  );
  assert.equal(state.students[0].sklData.graduationStatus, "LULUS");

  state = removeImportContribution(state, "signature-import-a");
  assert.equal(state.students[0].signatureOverrides.homeroom, "signature-class-a");
  state = removeImportContribution(state, "signature-import-c");
  assert.equal(state.students.length, 1);
  assert.equal(state.students[0].id, "student-b");
  assert.equal(state.students[0].signatureOverrides.homeroom, "signature-class-b");
  state = removeImportContribution(state, "signature-import-b");
  assert.equal(state.students.length, 0);
});

test("keeps imported subject lists isolated by class across 3+ files", () => {
  let state = createCurrentState();
  state = importBackup(
    state,
    {
      students: [{ id: "student-a", name: "Santri A", className: "XII-A" }],
      itemsByType: {
        umum: [
          { id: "math-a", name: "Matematika A", kkm: 70 },
          { id: "shared-math", name: "Matematika", kkm: 70 },
        ],
      },
    },
    "items-class-a"
  );
  state = importBackup(
    state,
    {
      students: [{ id: "student-b", name: "Santri B", className: "XII-B" }],
      itemsByType: {
        umum: [
          { id: "math-b", name: "Matematika B", kkm: 70 },
          { id: "shared-math", name: "Matematika", kkm: 70 },
        ],
      },
    },
    "items-class-b"
  );
  state = importBackup(
    state,
    {
      students: [{ id: "student-c", name: "Santri C", className: "12 A" }],
      itemsByType: {
        umum: [
          { id: "science-a", name: "IPAS A", kkm: 70 },
          { id: "shared-math", name: "Matematika", kkm: 70 },
        ],
      },
    },
    "items-class-a-additional"
  );

  const itemsForClassA = getItemsForStudent(state.itemsByType.umum, {
    className: "XII-A",
  });
  const itemsForClassB = getItemsForStudent(state.itemsByType.umum, {
    className: "XII-B",
  });

  assert.deepEqual(
    itemsForClassA.filter((item) => item.classNames).map((item) => item.name),
    ["Matematika A", "Matematika", "IPAS A"]
  );
  assert.deepEqual(
    itemsForClassB.filter((item) => item.classNames).map((item) => item.name),
    ["Matematika B", "Matematika"]
  );

  state = removeImportContribution(state, "items-class-b");
  assert.deepEqual(
    getItemsForStudent(state.itemsByType.umum, { className: "XII-B" })
      .filter((item) => item.classNames)
      .map((item) => item.name),
    []
  );
  assert.deepEqual(
    getItemsForStudent(state.itemsByType.umum, { className: "XII-A" })
      .filter((item) => item.classNames)
      .map((item) => item.name),
    ["Matematika A", "Matematika", "IPAS A"]
  );
});

test("merges graduation documents on existing students and undoes shared imports", () => {
  let state = createCurrentState();
  state.students = [
    {
      id: "s12",
      name: "Santri XII",
      className: "XII-A",
      academicYear: "2026/2027",
      semester: "Semester 2",
      grades: {},
    },
  ];
  const sharedStudentData = {
    id: "s12",
    name: "Santri XII",
    className: "XII-A",
    academicYear: "2026/2027",
    semester: "Semester 2",
    tkaReport: {
      items: [{ id: "math", subject: "Matematika", score: "88" }],
      note: "Hasil TKA",
      cityDate: "Serang, 1 Juni 2027",
    },
    ijazahData: { diplomaNumber: "IJ-001", graduationStatus: "LULUS" },
    transcriptData: {
      documentNumber: "TR-001",
      items: [{ id: "row-1", subject: "Matematika", score: "91" }],
    },
  };
  state = importBackup(state, { students: [sharedStudentData] }, "tka-import-a");
  state = importBackup(state, { students: [sharedStudentData] }, "tka-import-b");
  state = importBackup(
    state,
    {
      students: [
        {
          id: "s12b",
          name: "Santri XII B",
          className: "XII-B",
          tkaReport: {
            items: [{ id: "eng", subject: "Bahasa Inggris", score: "91" }],
          },
        },
      ],
    },
    "tka-import-c"
  );

  assert.equal(state.importedFiles.length, 3);
  assert.equal(state.students[0].tkaReport.items[0].score, "88");
  assert.equal(state.importedFiles[0].added.ijazahDataUpdates[0], "s12");
  assert.equal(state.importedFiles[0].added.transcriptDataUpdates[0], "s12");

  state = removeImportContribution(state, "tka-import-a");
  assert.equal(state.students[0].ijazahData.diplomaNumber, "IJ-001");
  assert.equal(state.students[0].transcriptData.documentNumber, "TR-001");
  state = removeImportContribution(state, "tka-import-b");
  assert.equal(state.students[0].tkaReport, undefined);
  assert.equal(state.students[0].ijazahData, undefined);
  assert.equal(state.students[0].transcriptData, undefined);
  assert.equal(state.students.length, 2);

  state = removeImportContribution(state, "tka-import-c");
  assert.equal(state.students.length, 1);
});

test("removes an imported student after later document data is undone", () => {
  let state = createCurrentState();
  const baseStudent = {
    id: "s12",
    name: "Santri XII",
    className: "XII-A",
    academicYear: "2026/2027",
    semester: "Semester 2",
  };
  state = importBackup(state, { students: [baseStudent] }, "student-import");
  state = importBackup(
    state,
    {
      students: [
        {
          ...baseStudent,
          tkaReport: {
            items: [{ id: "math", subject: "Matematika", score: "88" }],
          },
        },
      ],
    },
    "document-import"
  );

  state = removeImportContribution(state, "student-import");
  assert.equal(state.students.length, 1);
  assert.equal(state.students[0].tkaReport.items[0].score, "88");

  state = removeImportContribution(state, "document-import");
  assert.equal(state.students.length, 0);
});

test("merges three Kelas XII backups and removes only the selected import", () => {
  let state = createCurrentState();
  state = importBackup(
    state,
    {
      students: [
        {
          id: "s12a",
          name: "Santri A",
          className: "Kelas XII-A",
          grades: { umum: { "Matematika A": 88 } },
        },
      ],
      itemsByType: { umum: [{ id: "u12a", name: "Matematika A" }] },
      pascaPklByStudent: {
        s12a: { studentName: "Santri A", TP: ["TP A"] },
      },
    },
    "import-a"
  );
  state = importBackup(
    state,
    {
      students: [
        {
          id: "s12a",
          name: "Santri A",
          className: "12A",
          grades: { umum: { "Matematika A": 88 } },
        },
      ],
    },
    "import-a-duplicate"
  );
  state = importBackup(
    state,
    {
      students: [
        {
          id: "s12b",
          name: "Santri B",
          className: "XII-B",
          grades: { diniyah: { Aqidah: 91 } },
        },
      ],
      pascaPklByStudent: {
        s12b: { studentName: "Santri B", TP: ["TP B"] },
      },
    },
    "import-b"
  );

  assert.equal(state.importedFiles.length, 3);
  assert.equal(state.students.length, 2);
  assert.equal(state.pascaPklByStudent.s12a.objectives[0].objective, "TP A");
  assert.equal(state.pascaPklByStudent.s12b.objectives[0].objective, "TP B");

  state = removeImportContribution(state, "import-b");
  assert.equal(state.students.length, 1);
  assert.equal(state.students[0].id, "s12a");
  assert.equal(state.pascaPklByStudent.s12b, undefined);
  state = removeImportContribution(state, "import-a-duplicate");
  assert.equal(state.students.length, 1);
  state = removeImportContribution(state, "import-a");
  assert.equal(state.students.length, 0);
  assert.equal(state.pascaPklByStudent.s12a, undefined);
});
