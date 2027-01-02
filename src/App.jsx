import React, { useEffect, useMemo, useRef, useState } from "react";
import html2pdf from "html2pdf.js";
import {
  FileText,
  Trophy,
  Save,
  Download,
  Upload,
  Printer,
  UserPlus,
  Trash2,
  Plus,
  Settings,
  Search,
  IdCard,
  Pencil,
} from "lucide-react";
import {
  RAPORT_TYPES,
  CURRICULUM_VERSIONS,
  DEFAULT_SCHOOL_INFO,
  DEFAULT_PREDICATES,
  DEFAULT_ACADEMIC_YEARS,
  INITIAL_STUDENTS,
  getCurrentAcademicYear,
} from "./data/defaultData";
import {
  calculateRaportSummary,
  computeRankings,
  getItemsForStudent,
  isGradeTwelve,
  isSemesterTwo,
} from "./utils/calculations";
import { normalizeImportBackup } from "./utils/importBackup";
import {
  mergeImportContribution,
  removeImportContribution,
} from "./utils/importHistory";
import { normalizePascaPklData } from "./data/pascaPkl";
import RaportPreview from "./components/RaportPreview";
import PascaPklEditor from "./components/PascaPklEditor";
import PascaPklPreview from "./components/PascaPklPreview";
import RankingPanel from "./components/RankingPanel";
import SignaturePad from "./components/SignaturePad";
import IdentityPreview from "./components/IdentityPreview";
import TkaPage from "./components/TkaPage";
import IjazahPage from "./components/IjazahPage";
import SchoolRecordPage from "./components/SchoolRecordPage";
import TranscriptPage from "./components/TranscriptPage";

const STORAGE_KEY = "sistem_input_raport_v1";
const DEFAULT_KOP_LOGO_URL = `${import.meta.env.BASE_URL}logo-kop-default.png`;

function resolveKopLogoUrl(logoUrl) {
  if (
    !logoUrl ||
    ["/logo-stk-is.svg", "/logo-stk-is.png", "/logo-kop-default.png"].includes(logoUrl)
  ) {
    return DEFAULT_KOP_LOGO_URL;
  }
  return logoUrl;
}

const SIGNATURE_LEGACY_FIELDS = {
  homeroom: "homeroomSignature",
  principal: "principalSignature",
  coordinator: "coordinatorSignature",
  workplace: "workplaceSignature",
};

function buildInitialGlobalSignatures(savedData) {
  const savedSignatures = savedData?.globalSignatures || {};
  const savedSchoolInfo = savedData?.schoolInfo || {};

  return Object.fromEntries(
    Object.entries(SIGNATURE_LEGACY_FIELDS).map(([role, legacyField]) => [
      role,
      typeof savedSignatures[role] === "string"
        ? savedSignatures[role]
        : typeof savedSchoolInfo[legacyField] === "string"
        ? savedSchoolInfo[legacyField]
        : "",
    ])
  );
}

function withLegacySignatures(schoolInfo, signatures) {
  return {
    ...schoolInfo,
    ...Object.fromEntries(
      Object.entries(SIGNATURE_LEGACY_FIELDS).map(([role, legacyField]) => [
        legacyField,
        signatures[role] || "",
      ])
    ),
  };
}

function buildInitialItemsByType() {
  return {
    umum: RAPORT_TYPES.umum.defaultItems.map((i) => ({ ...i })),
    diniyah: RAPORT_TYPES.diniyah.defaultItems.map((i) => ({ ...i })),
    tahfidz: RAPORT_TYPES.tahfidz.defaultItems.map((i) => ({ ...i })),
  };
}

function buildInitialWeightSettings(savedData) {
  return Object.fromEntries(
    Object.entries(RAPORT_TYPES).map(([key, config]) => {
      const savedSetting = savedData?.useWeightsByType?.[key];
      const items = savedData?.itemsByType?.[key] || config.defaultItems;
      return [
        key,
        typeof savedSetting === "boolean"
          ? savedSetting
          : items.some((item) => Number(item.weight) > 0),
      ];
    })
  );
}

function buildInitialNoteDefaults(savedData) {
  const legacyWeightNotes = savedData?.weightNotes || {};
  return {
    note: Object.fromEntries(
      Object.entries(RAPORT_TYPES).map(([key, config]) => [
        key,
        savedData?.noteDefaults?.note?.[key] ?? config.defaultNote,
      ])
    ),
    promotion: Object.fromEntries(
      Object.entries(RAPORT_TYPES).map(([key, config]) => [
        key,
        savedData?.noteDefaults?.promotion?.[key] ?? config.defaultPromotionNote,
      ])
    ),
    weight: Object.fromEntries(
      Object.entries(RAPORT_TYPES).map(([key, config]) => [
        key,
        savedData?.noteDefaults?.weight?.[key] ??
          legacyWeightNotes[key] ??
          config.defaultWeightNote,
      ])
    ),
  };
}

function getDefaultPromotionNote(className, type, promotionDefaults) {
  const configuredDefault = promotionDefaults?.[type];
  if (
    configuredDefault &&
    configuredDefault !== RAPORT_TYPES[type].defaultPromotionNote
  ) {
    return configuredDefault;
  }
  if (isGradeTwelve(className)) return "LULUS";
  if (/\b(xi|11)\b/i.test(String(className || ""))) {
    return "Naik ke Kelas XII (Dua Belas)";
  }
  if (/\b(x|10)\b/i.test(String(className || ""))) {
    return "Naik ke Kelas XI (Sebelas)";
  }
  return "Naik ke kelas berikutnya";
}

export default function App() {
  const savedData = useMemo(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.error("Gagal membaca data localStorage:", error);
      return null;
    }
  }, []);

  const [pageView, setPageView] = useState("editor");
  const [activeType, setActiveType] = useState("diniyah"); // "umum" | "diniyah" | "tahfidz"
  const [leftTab, setLeftTab] = useState("grades");
  const [reportMode, setReportMode] = useState("regular");

  const [students, setStudents] = useState(() =>
    (savedData?.students || INITIAL_STUDENTS).map((student) => ({
      ...student,
      academicYear: student.academicYear || getCurrentAcademicYear(),
    }))
  );
  const [selectedStudentId, setSelectedStudentId] = useState(
    savedData?.students?.[0]?.id || INITIAL_STUDENTS[0].id
  );
  const [searchStudent, setSearchStudent] = useState("");
  const [studentListSearch, setStudentListSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [academicYearFilter, setAcademicYearFilter] = useState("ALL");
  const [semesterFilter, setSemesterFilter] = useState("ALL");
  const [academicYears, setAcademicYears] = useState(
    savedData?.academicYears?.length
      ? savedData.academicYears
      : DEFAULT_ACADEMIC_YEARS
  );
  const [newAcademicYear, setNewAcademicYear] = useState("");

  const [itemsByType, setItemsByType] = useState(
    savedData?.itemsByType || buildInitialItemsByType()
  );
  const [useWeightsByType, setUseWeightsByType] = useState(() =>
    buildInitialWeightSettings(savedData)
  );
  const [schoolInfo, setSchoolInfo] = useState({
    ...DEFAULT_SCHOOL_INFO,
    ...(savedData?.schoolInfo || {}),
    logoUrl: resolveKopLogoUrl(savedData?.schoolInfo?.logoUrl),
  });
  const [globalSignatures, setGlobalSignatures] = useState(() =>
    buildInitialGlobalSignatures(savedData)
  );
  const [predicates, setPredicates] = useState(
    savedData?.predicates?.length === 5 ? savedData.predicates : DEFAULT_PREDICATES
  );
  const [noteDefaults, setNoteDefaults] = useState(() =>
    buildInitialNoteDefaults(savedData)
  );
  const [pascaPklByStudent, setPascaPklByStudent] = useState(() => {
    const savedPascaPklData = savedData?.pascaPklByStudent;
    return savedPascaPklData &&
      typeof savedPascaPklData === "object" &&
      !Array.isArray(savedPascaPklData)
      ? savedPascaPklData
      : {};
  });
  const [importedFiles, setImportedFiles] = useState(() =>
    Array.isArray(savedData?.importedFiles) ? savedData.importedFiles : []
  );

  // Form tambah siswa baru
  const [newStudent, setNewStudent] = useState({
    name: "",
    nis: "",
    nisn: "",
    className: "XI (Sebelas)",
    academicYear: getCurrentAcademicYear(),
    semester: "Semester 2",
  });

  // Form tambah mapel / komponen baru
  const [newItem, setNewItem] = useState({
    name: "",
    kkm: 70,
    weight: 0,
  });

  const [toastMessage, setToastMessage] = useState("");
  const [pendingImportNotice, setPendingImportNotice] = useState("");
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const importInputRef = useRef(null);
  const studentEditRef = useRef(null);
  const skipNextAutoSaveRef = useRef(false);

  const notify = (msg) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(""), 3000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    setIsAppInstalled(Boolean(standalone));

    const handleInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredInstallPrompt(event);
    };
    const handleInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsAppInstalled(true);
      setShowInstallGuide(false);
      notify("E-Raport STK Irman Sofran berhasil dipasang.");
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const buildPersistedPayload = (nextState = {}) => {
    const signatures = nextState.globalSignatures ?? globalSignatures;
    const schoolSettings = nextState.schoolInfo ?? schoolInfo;
    return {
      students: nextState.students ?? students,
      itemsByType: nextState.itemsByType ?? itemsByType,
      schoolInfo: withLegacySignatures(schoolSettings, signatures),
      globalSignatures: signatures,
      predicates: nextState.predicates ?? predicates,
      noteDefaults: nextState.noteDefaults ?? noteDefaults,
      academicYears: nextState.academicYears ?? academicYears,
      useWeightsByType: nextState.useWeightsByType ?? useWeightsByType,
      pascaPklByStudent: nextState.pascaPklByStudent ?? pascaPklByStudent,
      importedFiles: nextState.importedFiles ?? importedFiles,
    };
  };

  const persistAll = (nextState = {}) => {
    const payload = buildPersistedPayload(nextState);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error("Gagal menyimpan ke localStorage:", err);
      return false;
    }
    return true;
  };

  // Auto-save ke localStorage
  useEffect(() => {
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    persistAll();
  }, [
    students,
    itemsByType,
    schoolInfo,
    globalSignatures,
    predicates,
    noteDefaults,
    academicYears,
    useWeightsByType,
    pascaPklByStudent,
    importedFiles,
  ]);

  useEffect(() => {
    if (pendingImportNotice) {
      notify(pendingImportNotice);
      setPendingImportNotice("");
    }
  }, [pendingImportNotice]);

  const handleManualSave = () => {
    notify(
      persistAll()
        ? "Semua data berhasil disimpan ke browser (localStorage)."
        : "Gagal menyimpan data. Periksa kapasitas penyimpanan browser."
    );
  };

  const activeStudent = useMemo(() => {
    return students.find((s) => s.id === selectedStudentId) || students[0] || null;
  }, [students, selectedStudentId]);
  const isPascaPklEligible = isGradeTwelve(activeStudent?.className);
  const currentPascaPklData = useMemo(
    () =>
      normalizePascaPklData(
        activeStudent,
        schoolInfo,
        activeStudent ? pascaPklByStudent[activeStudent.id] : null
      ),
    [activeStudent, schoolInfo, pascaPklByStudent]
  );
  const effectiveSchoolInfo = useMemo(() => {
    const overrides = activeStudent?.signatureOverrides || {};
    const resolveSignature = (role) =>
      Object.hasOwn(overrides, role)
        ? overrides[role] || ""
        : globalSignatures[role] || "";

    return {
      ...schoolInfo,
      principalSignature: resolveSignature("principal"),
      homeroomSignature: resolveSignature("homeroom"),
      coordinatorSignature: resolveSignature("coordinator"),
    };
  }, [activeStudent, globalSignatures, schoolInfo]);
  const globalPrincipalSchoolInfo = useMemo(
    () => ({
      ...schoolInfo,
      principalSignature: globalSignatures.principal || "",
    }),
    [globalSignatures.principal, schoolInfo]
  );
  const effectivePascaPklData = useMemo(() => {
    const leftOverride =
      currentPascaPklData.leftSignatureOverrideEnabled ??
      Boolean(currentPascaPklData.leftSignature);
    const rightOverride =
      currentPascaPklData.rightSignatureOverrideEnabled ??
      Boolean(currentPascaPklData.rightSignature);

    return {
      ...currentPascaPklData,
      leftSignature: leftOverride
        ? currentPascaPklData.leftSignature || ""
        : globalSignatures.homeroom || "",
      rightSignature: rightOverride
        ? currentPascaPklData.rightSignature || ""
        : globalSignatures.workplace || "",
    };
  }, [currentPascaPklData, globalSignatures]);

  useEffect(() => {
    if (isPascaPklEligible) return;
    if (reportMode === "pasca-pkl") setReportMode("regular");
    if (leftTab === "pasca-pkl") setLeftTab("grades");
  }, [isPascaPklEligible, leftTab, reportMode]);

  const updatePascaPklData = (nextData) => {
    if (!activeStudent) return;
    setPascaPklByStudent((prev) => ({
      ...prev,
      [activeStudent.id]: nextData,
    }));
  };

  const updateGlobalSignature = (role, value) => {
    setGlobalSignatures((prev) => ({ ...prev, [role]: value }));
  };

  const classOptions = useMemo(() => {
    const set = new Set(students.map((s) => (s.className || "").trim()).filter(Boolean));
    return Array.from(set);
  }, [students]);

  const academicYearOptions = useMemo(() => {
    const savedYears = students
      .map((student) => String(student.academicYear || "").trim())
      .filter(Boolean);
    return Array.from(
      new Set([...DEFAULT_ACADEMIC_YEARS, ...academicYears, ...savedYears])
    ).sort((a, b) => {
      const startYear = (value) => Number(String(value).match(/^\d{4}/)?.[0]);
      const yearDifference = startYear(a) - startYear(b);
      return Number.isNaN(yearDifference) || yearDifference === 0
        ? a.localeCompare(b)
        : yearDifference;
    });
  }, [academicYears, students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchClass = classFilter === "ALL" || s.className === classFilter;
      const matchAcademicYear =
        academicYearFilter === "ALL" || s.academicYear === academicYearFilter;
      const matchSemester =
        semesterFilter === "ALL" ||
        (semesterFilter === "Semester 2"
          ? isSemesterTwo(s.semester)
          : !isSemesterTwo(s.semester));
      const q = searchStudent.trim().toLowerCase();
      const searchableFields = [
        s.name,
        s.nis,
        s.nisn,
        s.gender,
        s.birthPlace,
        s.birthDate,
        s.religion,
        s.address,
        s.academicYear,
        s.fatherName,
        s.motherName,
        s.guardianName,
        s.guardianPhone,
      ];
      const matchQuery = !q || searchableFields.some((value) => String(value || "").toLowerCase().includes(q));
      return matchClass && matchAcademicYear && matchSemester && matchQuery;
    });
  }, [students, classFilter, academicYearFilter, semesterFilter, searchStudent]);

  const filteredStudentList = useMemo(() => {
    const query = studentListSearch.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      [
        student.name,
        student.nis,
        student.nisn,
        student.className,
        student.academicYear,
        student.semester,
      ].some((value) => String(value || "").toLowerCase().includes(query))
    );
  }, [students, studentListSearch]);

  useEffect(() => {
    if (
      filteredStudents.length > 0 &&
      !filteredStudents.some((student) => student.id === selectedStudentId)
    ) {
      setSelectedStudentId(filteredStudents[0].id);
    }
  }, [filteredStudents, selectedStudentId]);

  const currentItems = itemsByType[activeType] || [];
  const currentReportItems = useMemo(
    () =>
      activeStudent
        ? getItemsForStudent(currentItems, activeStudent)
        : currentItems,
    [currentItems, activeStudent]
  );
  const currentStudentGrades = activeStudent?.grades?.[activeType] || {};
  const usesWeights = Boolean(useWeightsByType[activeType]);
  const isSecondSemester = isSemesterTwo(activeStudent?.semester);
  const storedPromotionNote = activeStudent?.promotionNotes?.[activeType];
  const promotionTemplateNote = getDefaultPromotionNote(
    activeStudent?.className,
    activeType,
    noteDefaults.promotion
  );
  const currentPromotionNote =
    storedPromotionNote &&
    storedPromotionNote !== RAPORT_TYPES[activeType].defaultPromotionNote
      ? storedPromotionNote
      : promotionTemplateNote;

  const summary = useMemo(() => {
    return calculateRaportSummary(
      activeType,
      currentReportItems,
      currentStudentGrades,
      predicates,
      usesWeights
    );
  }, [activeType, currentReportItems, currentStudentGrades, predicates, usesWeights]);

  // Ranking per kelas & satu sekolah untuk jenis raport aktif
  const schoolRankingList = useMemo(() => {
    return computeRankings({
      students,
      itemsByType,
      scopeType: "all",
      selectedClass: "ALL",
      selectedType: activeType,
      predicates,
      useWeightsByType,
    });
  }, [students, itemsByType, activeType, predicates, useWeightsByType]);

  const classRankingList = useMemo(() => {
    if (!activeStudent?.className) return [];
    return computeRankings({
      students,
      itemsByType,
      scopeType: "all",
      selectedClass: activeStudent.className,
      selectedType: activeType,
      predicates,
      useWeightsByType,
    });
  }, [students, itemsByType, activeStudent, activeType, predicates, useWeightsByType]);

  const activeSchoolRank = useMemo(() => {
    if (!activeStudent) return null;
    const found = schoolRankingList.find((r) => r.studentId === activeStudent.id);
    return found ? `${found.rank}/${schoolRankingList.length}` : null;
  }, [schoolRankingList, activeStudent]);

  const activeClassRank = useMemo(() => {
    if (!activeStudent) return null;
    const found = classRankingList.find((r) => r.studentId === activeStudent.id);
    return found ? `${found.rank}/${classRankingList.length}` : null;
  }, [classRankingList, activeStudent]);

  const updateStudentField = (field, value) => {
    if (!activeStudent) return;
    setStudents((prev) =>
      prev.map((s) => (s.id === activeStudent.id ? { ...s, [field]: value } : s))
    );
  };

  const updateStudentByIdField = (studentId, field, value) => {
    setStudents((previous) =>
      previous.map((student) =>
        student.id === studentId ? { ...student, [field]: value } : student
      )
    );
  };

  const openGraduationDocument = (view) => {
    const firstGradeTwelve = students.find((student) =>
      isGradeTwelve(student.className)
    );
    if (firstGradeTwelve) setSelectedStudentId(firstGradeTwelve.id);
    setPageView(view);
  };

  const updateStudentSignatureOverride = (role, value) => {
    if (!activeStudent) return;
    updateStudentField("signatureOverrides", {
      ...(activeStudent.signatureOverrides || {}),
      [role]: value,
    });
  };

  const clearStudentSignatureOverride = (role) => {
    if (!activeStudent) return;
    const signatureOverrides = { ...(activeStudent.signatureOverrides || {}) };
    delete signatureOverrides[role];
    updateStudentField("signatureOverrides", signatureOverrides);
  };

  const updateWeightSetting = (enabled) => {
    setUseWeightsByType((previous) => ({
      ...previous,
      [activeType]: enabled,
    }));
  };

  const handleAddAcademicYear = (event) => {
    event.preventDefault();
    const year = newAcademicYear.trim();
    if (!year) {
      notify("Tahun ajaran wajib diisi.");
      return;
    }
    if (academicYearOptions.includes(year)) {
      notify("Tahun ajaran tersebut sudah tersedia.");
      return;
    }
    setAcademicYears((previous) => [...previous, year]);
    setNewAcademicYear("");
    notify(`Tahun ajaran ${year} berhasil ditambahkan.`);
  };

  const handleRemoveAcademicYear = (year) => {
    if (students.some((student) => student.academicYear === year)) {
      notify("Tahun ajaran ini masih digunakan oleh data siswa.");
      return;
    }
    if (newStudent.academicYear === year) {
      notify("Pilih tahun ajaran lain sebelum menghapus pilihan tahun ini.");
      return;
    }
    setAcademicYears((previous) => previous.filter((item) => item !== year));
  };

  const handleInstallApp = async () => {
    if (!deferredInstallPrompt) {
      setShowInstallGuide(true);
      return;
    }
    try {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        setIsAppInstalled(true);
        setShowInstallGuide(false);
      }
      setDeferredInstallPrompt(null);
    } catch (error) {
      console.error("Gagal menampilkan prompt instalasi:", error);
      notify("Instalasi otomatis tidak tersedia. Ikuti panduan instalasi browser.");
      setShowInstallGuide(true);
    }
  };

  const updateGradeValue = (itemId, rawValue) => {
    if (!activeStudent) return;
    const parsedValue = Number(rawValue);
    const num =
      rawValue === ""
        ? ""
        : Math.max(0, Math.min(100, Number.isFinite(parsedValue) ? parsedValue : 0));
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== activeStudent.id) return s;
        return {
          ...s,
          grades: {
            ...s.grades,
            [activeType]: {
              ...(s.grades?.[activeType] || {}),
              [itemId]: num,
            },
          },
        };
      })
    );
  };

  const updateStudentNote = (value) => {
    if (!activeStudent) return;
    setStudents((prev) =>
      prev.map((s) =>
        s.id === activeStudent.id
          ? {
              ...s,
              notes: {
                ...(s.notes || {}),
                [activeType]: value,
              },
            }
          : s
      )
    );
  };

  const updateStudentPromotionNote = (value) => {
    if (!activeStudent) return;
    setStudents((prev) =>
      prev.map((s) =>
        s.id === activeStudent.id
          ? {
              ...s,
              promotionNotes: {
                ...(s.promotionNotes || {}),
                [activeType]: value,
              },
            }
          : s
      )
    );
  };

  const updateStudentWeightNote = (value) => {
    if (!activeStudent) return;
    setStudents((prev) =>
      prev.map((s) =>
        s.id === activeStudent.id
          ? {
              ...s,
              weightNotes: {
                ...(s.weightNotes || {}),
                [activeType]: value,
              },
            }
          : s
      )
    );
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!newStudent.name.trim()) {
      notify("Nama siswa wajib diisi.");
      return;
    }
    const created = {
      id: `s-${Date.now()}`,
      name: newStudent.name.trim(),
      nis: newStudent.nis.trim(),
      nisn: newStudent.nisn.trim(),
      className: newStudent.className.trim() || "XI (Sebelas)",
      semester: newStudent.semester.trim() || "Semester 2",
      academicYear: newStudent.academicYear || academicYears[0] || "",
      gender: "",
      birthPlace: "",
      birthDate: "",
      religion: "Islam",
      address: "",
      fatherName: "",
      motherName: "",
      guardianName: "",
      guardianPhone: "",
      photoUrl: "",
      tahfidzSubject: RAPORT_TYPES.tahfidz.subjectNameDefault,
      notes: {
        umum: noteDefaults.note.umum,
        diniyah: noteDefaults.note.diniyah,
        tahfidz: noteDefaults.note.tahfidz,
      },
      promotionNotes: {
        umum: isSemesterTwo(newStudent.semester)
          ? getDefaultPromotionNote(newStudent.className, "umum", noteDefaults.promotion)
          : "",
        diniyah: isSemesterTwo(newStudent.semester)
          ? getDefaultPromotionNote(newStudent.className, "diniyah", noteDefaults.promotion)
          : "",
        tahfidz: isSemesterTwo(newStudent.semester)
          ? getDefaultPromotionNote(newStudent.className, "tahfidz", noteDefaults.promotion)
          : "",
      },
      weightNotes: { ...noteDefaults.weight },
      grades: { umum: {}, diniyah: {}, tahfidz: {} },
    };

    setStudents((prev) => [...prev, created]);
    setSelectedStudentId(created.id);
    setNewStudent({
      name: "",
      nis: "",
      nisn: "",
      className: newStudent.className,
      academicYear: newStudent.academicYear,
      semester: newStudent.semester,
    });
    notify(`Siswa "${created.name}" berhasil ditambahkan.`);
  };

  const handleDeleteStudent = (studentId) => {
    const remaining = students.filter((s) => s.id !== studentId);
    setStudents(remaining);
    if (selectedStudentId === studentId) {
      setSelectedStudentId(remaining[0]?.id || "");
    }
    notify("Data siswa dihapus.");
  };

  const handleSelectStudentForEdit = (studentId) => {
    setSelectedStudentId(studentId);
    requestAnimationFrame(() => {
      studentEditRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!newItem.name.trim()) {
      notify("Nama mapel / komponen nilai wajib diisi.");
      return;
    }
    const enteredKkm = Number(newItem.kkm);
    const createdItem = {
      id: `${activeType}-${Date.now()}`,
      name: newItem.name.trim().toUpperCase(),
      kkm: Math.max(0, Math.min(100, Number.isFinite(enteredKkm) ? enteredKkm : 70)),
      weight: Math.max(0, Math.min(100, Number(newItem.weight) || 0)),
    };
    setItemsByType((prev) => ({
      ...prev,
      [activeType]: [...(prev[activeType] || []), createdItem],
    }));
    setNewItem({ name: "", kkm: 70, weight: 0 });
    notify(`"${createdItem.name}" berhasil ditambahkan.`);
  };

  const handleUpdateItem = (itemId, field, value) => {
    setItemsByType((prev) => ({
      ...prev,
      [activeType]: (prev[activeType] || []).map((it) => {
        if (it.id !== itemId) return it;
        if (field === "name") return { ...it, name: value };
        const num = Math.max(0, Math.min(100, Number(value) || 0));
        return { ...it, [field]: num };
      }),
    }));
  };

  const handleDeleteItem = (itemId) => {
    setItemsByType((prev) => ({
      ...prev,
      [activeType]: (prev[activeType] || []).filter((it) => it.id !== itemId),
    }));
    notify("Item berhasil dihapus.");
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      notify("Logo kop surat harus berformat PNG, JPG, atau WEBP.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSchoolInfo((prev) => ({ ...prev, logoUrl: String(reader.result || "") }));
      notify("Logo sekolah berhasil dimuat.");
    };
    reader.onerror = () => {
      console.error("Gagal membaca file logo sekolah.");
      notify("Logo gagal dibaca. Silakan pilih file gambar lain.");
    };
    reader.readAsDataURL(file);
  };

  const handleStudentPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeStudent) return;
    if (!file.type.startsWith("image/")) {
      notify("Foto siswa harus berupa file gambar.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => updateStudentField("photoUrl", String(reader.result || ""));
    reader.onerror = () => {
      console.error("Gagal membaca foto siswa.");
      notify("Foto siswa gagal dibaca.");
    };
    reader.readAsDataURL(file);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      ...buildPersistedPayload(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `backup-raport-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Backup JSON berhasil diunduh.");
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const normalized = normalizeImportBackup(parsed, {
          students,
          itemsByType,
          schoolInfo,
          globalSignatures,
          predicates,
          noteDefaults,
          academicYears,
          useWeightsByType,
          pascaPklByStudent,
        });
        const incomingState = {
          ...normalized,
          students: normalized.students,
          schoolInfo: {
            ...normalized.schoolInfo,
            logoUrl: resolveKopLogoUrl(normalized.schoolInfo.logoUrl),
          },
          noteDefaults: buildInitialNoteDefaults(normalized),
          useWeightsByType: buildInitialWeightSettings(normalized),
        };
        const currentState = buildPersistedPayload();
        const { state: mergedState, record } = mergeImportContribution(
          currentState,
          incomingState,
          {
            id: `import-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            name: file.name,
            importedAt: new Date().toISOString(),
            defaultAcademicYear:
              normalized.academicYears[0] || getCurrentAcademicYear(),
            defaultSemester: "Semester 2",
            defaultClassName: "XI (Sebelas)",
          }
        );
        const nextImportedFiles = [...importedFiles, record];
        const importedState = {
          ...mergedState,
          importedFiles: nextImportedFiles,
        };

        if (!persistAll(importedState)) {
          notify("Import dibatalkan: data tidak dapat disimpan ke localStorage.");
          return;
        }

        skipNextAutoSaveRef.current = true;
        setStudents(importedState.students);
        setSelectedStudentId((selectedId) =>
          importedState.students.some((student) => student.id === selectedId)
            ? selectedId
            : importedState.students[0]?.id || ""
        );
        setItemsByType(importedState.itemsByType);
        setSchoolInfo(importedState.schoolInfo);
        setGlobalSignatures(importedState.globalSignatures);
        setPredicates(importedState.predicates);
        setNoteDefaults(importedState.noteDefaults);
        setAcademicYears(importedState.academicYears);
        setUseWeightsByType(importedState.useWeightsByType);
        setPascaPklByStudent(importedState.pascaPklByStudent);
        setImportedFiles(nextImportedFiles);
        setSearchStudent("");
        setStudentListSearch("");
        setClassFilter("ALL");
        setAcademicYearFilter("ALL");
        setSemesterFilter("ALL");

        const itemCount = Object.values(record.added.itemsByType).reduce(
          (total, ids) => total + ids.length,
          0
        );
        const signatureCount = Object.values(incomingState.globalSignatures).filter(
          Boolean
        ).length;
        const tkaCount = record.added.tkaReportUpdates.length;
        const ijazahCount = record.added.ijazahDataUpdates.length;
        const schoolDocumentCount = [
          ...record.added.utsDataUpdates,
          ...record.added.uasDataUpdates,
          ...record.added.sklDataUpdates,
        ].length;
        const transcriptCount = record.added.transcriptDataUpdates.length;
        const gradeCount = record.added.gradeUpdates.length;
        const warningSummary = normalized.warnings.length
          ? ` Peringatan: ${normalized.warnings.slice(0, 3).join(" ")}`
          : "";
        setPendingImportNotice(
          `${file.name} digabungkan: ${record.added.students.length} siswa baru, ${gradeCount} siswa dengan nilai raport baru, ${itemCount} mapel/komponen baru, ${record.added.pascaPklStudentIds.length} data Pasca PKL baru, ${tkaCount} laporan TKA, ${ijazahCount} data ijazah, ${transcriptCount} transkrip nilai, ${schoolDocumentCount} dokumen UTS/UAS/SKL, ${signatureCount} TTD tersedia.${warningSummary}`
        );
      } catch (error) {
        console.error("Gagal mengimpor backup JSON:", error);
        notify(
          error instanceof SyntaxError
            ? "File JSON tidak valid."
            : error.message ||
                "Struktur backup tidak sesuai format E-Raport STK Irman Sofran."
        );
      }
    };
    reader.onerror = () => {
      console.error("Gagal membaca file backup JSON.");
      notify("File backup gagal dibaca.");
    };
    reader.readAsText(file);
  };

  const handleRemoveImportedFile = (file) => {
    if (
      !window.confirm(
        `Batalkan data yang ditambahkan oleh "${file.name}"? Entri yang sudah diubah setelah impor akan dipertahankan.`
      )
    ) {
      return;
    }

    const nextState = removeImportContribution(buildPersistedPayload(), file.id);
    if (!nextState) {
      notify("Riwayat impor tidak ditemukan. Muat ulang aplikasi dan coba lagi.");
      return;
    }
    if (!persistAll(nextState)) {
      notify("Pembatalan gagal: data tidak dapat disimpan ke localStorage.");
      return;
    }

    skipNextAutoSaveRef.current = true;
    setStudents(nextState.students);
    setSelectedStudentId((selectedId) =>
      nextState.students.some((student) => student.id === selectedId)
        ? selectedId
        : nextState.students[0]?.id || ""
    );
    setItemsByType(nextState.itemsByType);
    setSchoolInfo(nextState.schoolInfo);
    setGlobalSignatures(nextState.globalSignatures);
    setPredicates(nextState.predicates);
    setNoteDefaults(nextState.noteDefaults);
    setAcademicYears(nextState.academicYears);
    setUseWeightsByType(nextState.useWeightsByType);
    setPascaPklByStudent(nextState.pascaPklByStudent);
    setImportedFiles(nextState.importedFiles);
    notify(`Impor "${file.name}" dibatalkan.`);
  };

  const handleDownloadPdf = async () => {
    if (!activeStudent) {
      notify("Pilih siswa terlebih dahulu sebelum mengunduh PDF.");
      return;
    }

    const identityOnly = pageView === "identity";
    const isTkaView = pageView === "tka";
    const isIjazahView = pageView === "ijazah";
    const isTranscriptView = pageView === "transcript";
    const isSchoolRecordView = ["uts", "uas", "skl"].includes(pageView);
    const isRaportView = pageView === "editor";
    const isPascaPklReport =
      isRaportView && reportMode === "pasca-pkl" && isPascaPklEligible;
    const includeIdentity =
      isRaportView && schoolInfo.includeIdentityPage;
    const element = document.getElementById(
      identityOnly
        ? "identity-paper"
        : isTkaView
        ? "tka-paper"
        : isIjazahView
        ? "ijazah-document"
        : isTranscriptView
        ? "transcript-paper"
        : isSchoolRecordView
        ? `${pageView}-paper`
        : includeIdentity
        ? "print-documents"
        : isPascaPklReport
        ? "pasca-pkl-paper"
        : "raport-paper"
    );
    if (!element) {
      notify("Lembar yang akan diunduh belum tersedia.");
      return;
    }

    setIsDownloadingPdf(true);
    try {
      const safeName = (activeStudent.name || "Siswa")
        .trim()
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "");
      const documentType = isTkaView
        ? "Hasil TKA"
        : isIjazahView
        ? "Ijazah"
        : isTranscriptView
        ? "Transkrip Nilai"
        : isSchoolRecordView
        ? { uts: "UTS", uas: "UAS", skl: "SKL" }[pageView]
        : isPascaPklReport
        ? "Pasca PKL"
        : RAPORT_TYPES[activeType].shortLabel;
      const safeType = documentType
        .replace(/&/g, "dan")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "");
      const filename = identityOnly
        ? `Identitas_${safeName}.pdf`
        : isTkaView
        ? `Laporan_TKA_${safeName}.pdf`
        : isIjazahView
        ? `Ijazah_${safeName}.pdf`
        : isTranscriptView
        ? `Transkrip_Nilai_${safeName}.pdf`
        : isSchoolRecordView
        ? `${documentType}_${safeName}.pdf`
        : `${includeIdentity ? "Identitas_Raport" : "Raport"}_${safeType}_${safeName}.pdf`;

      const pdfElement = isIjazahView ? element.cloneNode(true) : element;
      if (isIjazahView) {
        const backPaper = pdfElement.querySelector("#ijazah-back-paper");
        if (!backPaper) {
          throw new Error("Halaman belakang ijazah tidak ditemukan.");
        }
        backPaper.classList.remove("page-break-before");
        backPaper.style.removeProperty("break-before");
        backPaper.style.removeProperty("page-break-before");
      }

      const opt = {
        margin: 0,
        filename,
        image: { type: "jpeg", quality: 0.98 },
        pagebreak: {
          mode: ["css", "legacy"],
          before: [".page-break-before"],
          avoid: [
            ".report-signature-block",
            ".report-signature-signer",
            ".pasca-signature-block",
            ".pasca-signature-signer",
            ".tka-signature-block",
          ],
        },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
      };

      await html2pdf()
        .set(opt)
        .from(pdfElement)
        .toContainer()
        .then(function preparePdfContainer() {
          const container = this.prop.container;
          const exportRoot = container.querySelector(`#${element.id}`);
          if (!exportRoot) {
            throw new Error("Elemen PDF tidak ditemukan pada salinan ekspor.");
          }
          exportRoot.classList.add("pdf-export-root");

          if (exportRoot.classList.contains("print-documents")) {
            exportRoot.style.setProperty("display", "block", "important");
            exportRoot.style.setProperty("width", "210mm", "important");
            exportRoot.style.setProperty("gap", "0", "important");

            exportRoot.querySelectorAll(".print-only-wrapper").forEach((wrapper) => {
              wrapper.style.setProperty("display", "block", "important");
              wrapper.style.setProperty("width", "100%", "important");
              wrapper.style.setProperty("margin", "0", "important");
              wrapper.style.setProperty("padding", "0", "important");
            });
          }

          const paperSelector =
            "#identity-paper, #raport-paper, #pasca-pkl-paper, #tka-paper, #ijazah-front-paper, #ijazah-back-paper, #transcript-paper, #uts-paper, #uas-paper, #skl-paper";
          const papers = [];
          if (exportRoot.matches(paperSelector)) {
            papers.push(exportRoot);
          }
          papers.push(...exportRoot.querySelectorAll(paperSelector));
          papers.forEach((paper) => {
            paper.style.setProperty("min-height", "0", "important");
            paper.style.setProperty("height", "auto", "important");
          });

          if (isIjazahView) {
            const frontPaper = exportRoot.querySelector("#ijazah-front-paper");
            const backPaper = exportRoot.querySelector("#ijazah-back-paper");
            if (!frontPaper || !backPaper) {
              throw new Error("Halaman depan atau belakang ijazah tidak ditemukan.");
            }

            const pageHeight = this.prop.pageSize.inner.px.height;
            const containerTop = container.getBoundingClientRect().top;
            const backTop = backPaper.getBoundingClientRect().top - containerTop;
            const remainder = backTop % pageHeight;
            const pageBreakHeight =
              remainder < 0.5 || pageHeight - remainder < 0.5
                ? 0
                : pageHeight - remainder;
            if (pageBreakHeight > 0) {
              const pageBreak = container.ownerDocument.createElement("div");
              pageBreak.setAttribute("aria-hidden", "true");
              pageBreak.style.height = `${pageBreakHeight}px`;
              pageBreak.style.width = "100%";
              backPaper.parentNode.insertBefore(pageBreak, backPaper);
            }
          }

          if (includeIdentity) {
            const identityPaper = exportRoot.querySelector("#identity-paper");
            const reportPaper = exportRoot.querySelector(
              isPascaPklReport ? "#pasca-pkl-paper" : "#raport-paper"
            );
            if (!identityPaper || !reportPaper) {
              throw new Error("Lembar identitas atau raport tidak ditemukan untuk ekspor.");
            }

            const pageHeight = this.prop.pageSize.inner.px.height;
            const containerTop = container.getBoundingClientRect().top;
            const reportTop =
              reportPaper.getBoundingClientRect().top - containerTop;
            const remainder = reportTop % pageHeight;
            const pageBreakHeight =
              remainder < 0.5 || pageHeight - remainder < 0.5
                ? 0
                : pageHeight - remainder;

            if (pageBreakHeight > 0) {
              const pageBreak = container.ownerDocument.createElement("div");
              pageBreak.setAttribute("aria-hidden", "true");
              pageBreak.style.height = `${pageBreakHeight}px`;
              pageBreak.style.width = "100%";
              reportPaper.parentNode.insertBefore(pageBreak, reportPaper);
            }
          }
        })
        .toCanvas()
        .toPdf()
        .save();
      notify(`PDF "${filename}" berhasil diunduh.`);
    } catch (err) {
      console.error("Gagal generate PDF:", err);
      notify("Gagal mengunduh PDF. Coba gunakan tombol Print -> Save as PDF.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const currentNote =
    activeStudent?.notes?.[activeType] ?? noteDefaults.note[activeType];
  const currentWeightNote =
    activeStudent?.weightNotes?.[activeType] ?? noteDefaults.weight[activeType];

  const updateNoteDefault = (field, value) => {
    setNoteDefaults((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [activeType]: value,
      },
    }));
  };

  const updatePredicate = (target, field, value) => {
    setPredicates((prev) =>
      prev.map((predicate) => {
        if (predicate !== target) return predicate;
        if (field === "min") {
          const min = value === "" ? "" : Math.max(0, Math.min(100, Number(value) || 0));
          return { ...predicate, min };
        }
        return { ...predicate, [field]: value };
      })
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      {/* Top Navbar */}
      <header className="no-print bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="mx-auto flex w-full max-w-[1550px] flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-4">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}logo-app.png`}
              alt="Logo tetap E-Raport STK Irman Sofran"
              className="h-10 w-10 rounded-lg bg-white object-contain p-0.5"
            />
            <div>
              <h1 className="text-sm md:text-base font-bold leading-tight">
                E-Raport STK Irman Sofran
              </h1>
              <p className="text-[11px] text-slate-400">
                Umum &amp; Kejuruan · Diniyah · Tahfidz · TKA · Ijazah · Transkrip · Ranking Kelas &amp; Sekolah
              </p>
            </div>
          </div>

          {/* Navigasi Halaman Utama */}
          <div className="flex w-full flex-wrap items-stretch justify-center gap-1.5 rounded-lg bg-slate-800 p-1 sm:w-auto">
            <button
              type="button"
              onClick={() => setPageView("editor")}
              className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:flex-none sm:px-3 sm:py-1.5 ${
                pageView === "editor"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Input &amp; Cetak Raport
            </button>
            <button
              type="button"
              onClick={() => setPageView("identity")}
              className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:flex-none sm:px-3 sm:py-1.5 ${
                pageView === "identity"
                  ? "bg-sky-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <IdCard className="w-3.5 h-3.5" />
              Identitas Siswa
            </button>
            <button
              type="button"
              onClick={() => openGraduationDocument("tka")}
              className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:flex-none sm:px-3 sm:py-1.5 ${
                pageView === "tka"
                  ? "bg-violet-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Hasil TKA
            </button>
            <button
              type="button"
              onClick={() => openGraduationDocument("ijazah")}
              className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:flex-none sm:px-3 sm:py-1.5 ${
                pageView === "ijazah"
                  ? "bg-indigo-300 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <IdCard className="w-3.5 h-3.5" />
              Ijazah
            </button>
            <button
              type="button"
              onClick={() => setPageView("transcript")}
              className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:flex-none sm:px-3 sm:py-1.5 ${
                pageView === "transcript"
                  ? "bg-teal-300 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Transkrip Nilai
            </button>
            {[
              ["uts", "UTS"],
              ["uas", "UAS"],
              ["skl", "SKL"],
            ].map(([view, label]) => (
              <button
                key={view}
                type="button"
                onClick={() => setPageView(view)}
                className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:flex-none sm:px-3 sm:py-1.5 ${
                  pageView === view
                    ? "bg-cyan-300 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPageView("ranking")}
              className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:flex-none sm:px-3 sm:py-1.5 ${
                pageView === "ranking"
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Ranking Kelas &amp; Sekolah
            </button>
          </div>

          {/* Tombol Aksi Data & Cetak */}
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            {!isAppInstalled && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 sm:min-h-0"
              >
                <Download className="h-3.5 w-3.5" />
                Install Aplikasi
              </button>
            )}
            <button
              type="button"
              onClick={handleManualSave}
              className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-700 sm:min-h-0"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              Simpan
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-700 sm:min-h-0"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-700 sm:min-h-0"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              Import JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="hidden"
            />

            {["editor", "identity", "tka", "ijazah", "transcript", "uts", "uas", "skl"].includes(pageView) && (
              <>
                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={handleDownloadPdf}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-2 py-1.5 text-center text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60 sm:min-h-0 sm:px-3"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isDownloadingPdf
                    ? "Menyusun PDF..."
                    : pageView === "identity"
                    ? "Download PDF Identitas"
                    : pageView === "tka"
                    ? "Download PDF TKA"
                    : pageView === "ijazah"
                    ? "Download PDF Ijazah"
                    : pageView === "transcript"
                    ? "Download PDF Transkrip"
                    : pageView === "uts"
                    ? "Download PDF UTS"
                    : pageView === "uas"
                    ? "Download PDF UAS"
                    : pageView === "skl"
                    ? "Download PDF SKL"
                    : "Download PDF Raport"}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 sm:min-h-0 sm:px-3"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Toast Notifikasi */}
      {toastMessage && (
        <div className="no-print fixed bottom-4 right-4 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg border border-slate-700">
          {toastMessage}
        </div>
      )}

      {showInstallGuide && (
        <aside
          className="no-print fixed inset-x-3 bottom-4 z-40 mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-2xl sm:inset-x-auto sm:right-5"
          role="dialog"
          aria-label="Panduan instalasi aplikasi"
        >
          <div className="mb-2 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Pasang E-Raport di perangkat</h2>
              <p className="mt-1 text-xs text-slate-500">
                Aplikasi bisa dibuka dari layar utama seperti aplikasi biasa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="rounded px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              aria-label="Tutup panduan"
            >
              Tutup
            </button>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed">
            <li>Android: buka menu ⋮ Chrome, lalu pilih “Install app” atau “Tambahkan ke layar utama”.</li>
            <li>iPhone/iPad: di Safari pilih tombol Bagikan, lalu “Add to Home Screen”.</li>
            <li>Laptop/desktop: di Chrome atau Edge pilih ikon instal di bilah alamat, atau menu browser → “Install app”.</li>
          </ul>
        </aside>
      )}

      {/* Konten Utama */}
      <main className="mx-auto w-full max-w-[1550px] min-w-0 p-3 sm:p-4">
        <aside className="no-print mb-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] leading-relaxed text-sky-950 sm:px-4 sm:text-xs">
          Data hanya tersimpan di <strong>localStorage browser/perangkat ini</strong> dan tidak
          tersinkron ke server atau perangkat lain. Gunakan <strong>Export JSON</strong> untuk
          backup/pindah perangkat dan <strong>Import JSON</strong> untuk memulihkan data.
        </aside>
        {importedFiles.length > 0 && (
          <section className="no-print mb-4 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <h2 className="mb-2 text-xs font-bold text-slate-800">
              Riwayat file JSON diimpor
            </h2>
            <ul className="space-y-2">
              {importedFiles.map((file) => {
                const added = file.added || {};
                const itemCount = Object.values(added.itemsByType || {}).reduce(
                  (total, ids) => total + ids.length,
                  0
                );
                const studentCount = (added.students || []).length;
                const pascaCount = (added.pascaPklStudentIds || []).length;
                const tkaCount = (added.tkaReportUpdates || []).length;
                const ijazahCount = (added.ijazahDataUpdates || []).length;
                const schoolDocumentCount = [
                  ...(added.utsDataUpdates || []),
                  ...(added.uasDataUpdates || []),
                  ...(added.sklDataUpdates || []),
                ].length;
                const transcriptCount = (added.transcriptDataUpdates || []).length;
                const gradeCount = (added.gradeUpdates || []).length;
                return (
                  <li
                    key={file.id}
                    className="flex flex-col gap-2 rounded-md border border-slate-100 px-2.5 py-2 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="break-all text-xs font-semibold text-slate-800">
                        {file.name || "File JSON"}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {file.importedAt
                          ? new Date(file.importedAt).toLocaleString("id-ID")
                          : "Waktu impor tidak tersedia"}
                        {" · "}
                        {studentCount} siswa · {gradeCount} siswa dengan nilai baru · {itemCount} mapel/komponen · {pascaCount} Pasca PKL · {tkaCount} TKA · {ijazahCount} ijazah · {transcriptCount} transkrip · {schoolDocumentCount} UTS/UAS/SKL
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveImportedFile(file)}
                      className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 sm:min-h-0"
                      aria-label={`Hapus atau batalkan impor ${file.name || "file JSON"}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus / Batalkan
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {pageView === "ranking" ? (
          <RankingPanel
            students={students}
            itemsByType={itemsByType}
            predicates={predicates}
            useWeightsByType={useWeightsByType}
                  academicYearOptions={academicYearOptions}
                  schoolInfo={schoolInfo}
            onSelectStudentForRaport={(studentId, typeKey) => {
              setSelectedStudentId(studentId);
              setActiveType(typeKey);
              setPageView("editor");
            }}
          />
        ) : pageView === "tka" ? (
          <TkaPage
            students={students}
            activeStudent={activeStudent}
            schoolInfo={globalPrincipalSchoolInfo}
            globalSignature={globalSignatures.principal}
            onSelectStudent={setSelectedStudentId}
            onUpdateStudentData={updateStudentByIdField}
            onSchoolInfoChange={(field, value) =>
              setSchoolInfo((previous) => ({ ...previous, [field]: value }))
            }
            onSignatureChange={(value) => updateGlobalSignature("principal", value)}
          />
        ) : pageView === "ijazah" ? (
          <IjazahPage
            students={students}
            activeStudent={activeStudent}
            schoolInfo={globalPrincipalSchoolInfo}
            globalSignature={globalSignatures.principal}
            onSelectStudent={setSelectedStudentId}
            onUpdateStudentData={updateStudentByIdField}
            onSchoolInfoChange={(field, value) =>
              setSchoolInfo((previous) => ({ ...previous, [field]: value }))
            }
            onSignatureChange={(value) => updateGlobalSignature("principal", value)}
          />
        ) : pageView === "transcript" ? (
          <TranscriptPage
            students={students}
            activeStudent={activeStudent}
            schoolInfo={globalPrincipalSchoolInfo}
            onSelectStudent={setSelectedStudentId}
            onUpdateStudentData={updateStudentByIdField}
            onSchoolInfoChange={(field, value) =>
              setSchoolInfo((previous) => ({ ...previous, [field]: value }))
            }
            onSignatureChange={(value) => updateGlobalSignature("principal", value)}
          />
        ) : ["uts", "uas", "skl"].includes(pageView) ? (
          <SchoolRecordPage
            documentType={pageView}
            students={students}
            activeStudent={activeStudent}
            schoolInfo={globalPrincipalSchoolInfo}
            onSelectStudent={setSelectedStudentId}
            onUpdateStudentData={updateStudentByIdField}
            onSchoolInfoChange={(field, value) =>
              setSchoolInfo((previous) => ({ ...previous, [field]: value }))
            }
            onSignatureChange={(value) => updateGlobalSignature("principal", value)}
          />
        ) : pageView === "identity" ? (
          <div className="identity-layout grid min-w-0 grid-cols-1 gap-5 items-start lg:grid-cols-12">
            <section className="no-print min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 lg:col-span-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">Identitas Siswa</h2>
                <p className="text-xs text-slate-500">Lengkapi data siswa; perubahan tersimpan otomatis.</p>
              </div>
              <select
                value={activeStudent?.id || ""}
                onChange={(event) => setSelectedStudentId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                {!students.length && <option value="">Belum ada data siswa</option>}
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} — {student.nis || "Tanpa NIS"}
                  </option>
                ))}
              </select>

              {activeStudent && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {[
                    ["Nama lengkap", "name"],
                    ["NIS", "nis"],
                    ["NISN", "nisn"],
                    ["Kelas", "className"],
                    ["Tahun ajaran", "academicYear"],
                    ["Semester", "semester"],
                    ["Jenis kelamin", "gender"],
                    ["Tempat lahir", "birthPlace"],
                    ["Tanggal lahir", "birthDate"],
                    ["Agama", "religion"],
                    ["Nama ayah", "fatherName"],
                    ["Nama ibu", "motherName"],
                    ["Orang tua / wali", "guardianName"],
                    ["Telepon wali", "guardianPhone"],
                  ].map(([label, field]) => (
                    <label key={field} className={field === "name" || field === "address" ? "sm:col-span-2" : ""}>
                      <span className="mb-1 block font-semibold text-slate-700">{label}</span>
                      {field === "academicYear" ? (
                        <select
                          value={activeStudent.academicYear || ""}
                          onChange={(event) => updateStudentField(field, event.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                        >
                          <option value="">Pilih tahun ajaran</option>
                          {academicYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
                        </select>
                      ) : field === "semester" ? (
                        <select
                          value={isSemesterTwo(activeStudent.semester) ? "Semester 2" : "Semester 1"}
                          onChange={(event) => updateStudentField(field, event.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                        >
                          <option value="Semester 1">Semester 1</option>
                          <option value="Semester 2">Semester 2</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={activeStudent[field] || ""}
                          onChange={(event) => updateStudentField(field, event.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                        />
                      )}
                    </label>
                  ))}
                  <label className="sm:col-span-2">
                    <span className="mb-1 block font-semibold text-slate-700">Alamat</span>
                    <textarea
                      rows={3}
                      value={activeStudent.address || ""}
                      onChange={(event) => updateStudentField("address", event.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="mb-1 block font-semibold text-slate-700">Foto siswa (opsional)</span>
                    <input type="file" accept="image/*" onChange={handleStudentPhotoUpload} className="w-full text-[11px]" />
                  </label>
                  {activeStudent.photoUrl && (
                    <button
                      type="button"
                      onClick={() => updateStudentField("photoUrl", "")}
                      className="sm:col-span-2 justify-self-start rounded bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
                    >
                      Hapus foto
                    </button>
                  )}
                  <label className="sm:col-span-2 flex items-center gap-2 border-t border-slate-200 pt-3 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(schoolInfo.includeIdentityPage)}
                      onChange={(event) =>
                        setSchoolInfo((prev) => ({ ...prev, includeIdentityPage: event.target.checked }))
                      }
                    />
                    Sertakan lembar identitas sebelum raport saat unduh PDF raport / print
                  </label>
                </div>
              )}
            </section>

            <section className="raport-preview-column min-w-0 max-w-full overflow-x-auto pb-6 lg:col-span-7">
              <div className="no-print mb-2 flex items-center justify-between px-1 text-xs text-slate-500">
                <span>Live Preview Identitas Siswa (Ukuran A4)</span>
                <span>PDF dan print mengikuti lembar ini</span>
              </div>
              <div id="print-documents" className="print-documents">
                <IdentityPreview
                  student={activeStudent}
                  schoolInfo={effectiveSchoolInfo}
                />
              </div>
            </section>
          </div>
        ) : (
          <div className="raport-layout grid min-w-0 grid-cols-1 gap-5 items-start lg:grid-cols-12">
            {/* Kolom Kiri: Kontrol & Form Input */}
            <section className="no-print min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 lg:col-span-5">
              {/* Pilihan 3 Jenis Raport */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  1. Pilih Jenis Raport
                </label>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-lg">
                  {Object.values(RAPORT_TYPES).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveType(t.id)}
                      className={`py-2 px-2 rounded-md text-xs font-semibold text-center transition ${
                        activeType === t.id
                          ? "bg-slate-900 text-white shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {t.shortLabel}
                    </button>
                  ))}
                </div>
                <label className="mt-2 flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={usesWeights}
                    onChange={(event) => updateWeightSetting(event.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Gunakan Perhitungan Bobot (%)
                </label>
                <p className="mt-1 text-[10px] text-slate-500">
                  {usesWeights
                    ? "Nilai akhir dihitung berdasarkan bobot yang diatur."
                    : "Bobot disembunyikan; nilai akhir menggunakan rata-rata biasa."}
                </p>
              </div>

              {/* Pilih Siswa */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">
                    2. Pilih Siswa Aktif
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Total: {students.length} siswa
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={searchStudent}
                      onChange={(e) => setSearchStudent(e.target.value)}
                      placeholder="Cari nama, NIS/NISN, atau identitas..."
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="ALL">Semua Kelas</option>
                    {classOptions.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                  <select
                    value={academicYearFilter}
                    onChange={(e) => setAcademicYearFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    aria-label="Filter tahun ajaran"
                  >
                    <option value="ALL">Semua Tahun Ajaran</option>
                    {academicYearOptions.map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  <select
                    value={semesterFilter}
                    onChange={(e) => setSemesterFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="ALL">Semua Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
                  </select>
                </div>

                <select
                  value={activeStudent?.id || ""}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                >
                  {!filteredStudents.length && <option value="">Tidak ada siswa sesuai filter</option>}
                  {filteredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.className} ({s.nis || "Tanpa NIS"})
                    </option>
                  ))}
                </select>

                {activeStudent && (
                  <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] text-slate-700">
                    <p className="font-semibold text-blue-900">
                      Ringkasan nilai {RAPORT_TYPES[activeType].shortLabel} — otomatis dari nilai mapel/komponen aktif
                    </p>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {usesWeights ? "Nilai Akhir" : "Rata-rata"}:{" "}
                        <strong className="text-slate-900">{summary.averageScore}</strong>
                        {" | "}Jumlah:{" "}
                        <strong className="text-slate-900">{summary.totalScore}</strong>
                      </span>
                      <span className="font-semibold text-emerald-700">
                        Rank Kelas #{activeClassRank || "-"} · Sekolah #{activeSchoolRank || "-"}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Sub-Tab Panel Kiri */}
              <div
                className={`grid ${
                  isPascaPklEligible ? "grid-cols-5" : "grid-cols-4"
                } gap-1 border-b border-slate-200 pb-2`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setLeftTab("grades");
                    setReportMode("regular");
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold ${
                    leftTab === "grades"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Input Nilai
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLeftTab("students");
                    setReportMode("regular");
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold ${
                    leftTab === "students"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Siswa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLeftTab("items");
                    setReportMode("regular");
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold ${
                    leftTab === "items"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Mapel/Item
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLeftTab("settings");
                    setReportMode("regular");
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 ${
                    leftTab === "settings"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Settings className="w-3 h-3" />
                  Kop/TTD
                </button>
                {isPascaPklEligible && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeftTab("pasca-pkl");
                      setReportMode("pasca-pkl");
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold ${
                      leftTab === "pasca-pkl"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    Pasca PKL
                  </button>
                )}
              </div>

              {/* TAB 1: INPUT NILAI & CATATAN */}
              {leftTab === "grades" && activeStudent && (
                <div className="space-y-3">
                  {activeType === "tahfidz" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama Mata Pelajaran / Program Tahfidz
                      </label>
                      <input
                        type="text"
                        value={activeStudent.tahfidzSubject || ""}
                        onChange={(e) => updateStudentField("tahfidzSubject", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                  )}

                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                          <th className="py-2 px-2.5 text-left">
                            {RAPORT_TYPES[activeType].itemLabel}
                          </th>
                          <th className="py-2 px-2 w-16 text-center">KKM</th>
                          {usesWeights && (
                            <th className="py-2 px-2 w-16 text-center">Bobot</th>
                          )}
                          <th className="py-2 px-2 w-20 text-center">Nilai</th>
                          <th className="py-2 px-2 w-24 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {summary.rows.map((row) => (
                          <tr key={row.id}>
                            <td className="py-2 px-2.5 font-medium text-slate-800">
                              {row.name}
                            </td>
                            <td className="py-2 px-2 text-center text-slate-600">{row.kkm}</td>
                            {usesWeights && (
                              <td className="py-2 px-2 text-center text-slate-600">
                                {row.weight}%
                              </td>
                            )}
                            <td className="py-2 px-1.5 text-center">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={currentStudentGrades[row.id] ?? ""}
                                onChange={(e) => updateGradeValue(row.id, e.target.value)}
                                className="w-16 text-center rounded border border-slate-300 px-1.5 py-1 font-semibold"
                              />
                            </td>
                            <td className="py-2 px-2 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  row.status === "Tuntas"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {isSecondSemester && <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Keterangan Kenaikan Kelas / Kelulusan (Semester 2)
                    </label>
                    <input
                      type="text"
                      value={currentPromotionNote}
                      onChange={(e) => updateStudentPromotionNote(e.target.value)}
                      placeholder={isGradeTwelve(activeStudent.className) ? "LULUS" : "Naik ke kelas berikutnya"}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                  </div>}

                  {usesWeights && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Keterangan Bobot Nilai (Per Siswa)
                      </label>
                      <textarea
                        rows={2}
                        value={currentWeightNote}
                        onChange={(e) => updateStudentWeightNote(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Catatan Raport / Wali Kelas (Per Siswa)
                    </label>
                    <textarea
                      rows={3}
                      value={currentNote}
                      onChange={(e) => updateStudentNote(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: KELOLA SISWA */}
              {leftTab === "students" && (
                <div className="min-w-0 space-y-3 overflow-visible">
                  <form
                    onSubmit={handleAddStudent}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2"
                  >
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5" />
                      Tambah Siswa Baru
                    </div>
                    <input
                      type="text"
                      placeholder="Nama Lengkap Siswa"
                      value={newStudent.name}
                      onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                      <input
                        type="text"
                        placeholder="NIS"
                        value={newStudent.nis}
                        onChange={(e) => setNewStudent({ ...newStudent, nis: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="NISN"
                        value={newStudent.nisn}
                        onChange={(e) => setNewStudent({ ...newStudent, nisn: e.target.value })}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Kelas"
                        value={newStudent.className}
                        onChange={(e) =>
                          setNewStudent({ ...newStudent, className: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                      />
                      <select
                        aria-label="Tahun ajaran siswa baru"
                        value={newStudent.academicYear}
                        onChange={(e) => setNewStudent({ ...newStudent, academicYear: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        {academicYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
                      </select>
                      <select
                        aria-label="Semester siswa baru"
                        value={newStudent.semester}
                        onChange={(e) => setNewStudent({ ...newStudent, semester: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="Semester 1">Semester 1</option>
                        <option value="Semester 2">Semester 2</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      + Simpan Siswa
                    </button>
                  </form>

                  <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-3">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold text-slate-800">
                          Daftar Siswa yang Sudah Terinput
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Total siswa: <strong className="text-slate-700">{students.length}</strong>
                          {" · "}Ditampilkan: {filteredStudentList.length}
                        </p>
                      </div>
                      <div className="relative w-full sm:max-w-xs">
                        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="search"
                          value={studentListSearch}
                          onChange={(event) => setStudentListSearch(event.target.value)}
                          placeholder="Cari nama, NIS/NISN, kelas, tahun..."
                          aria-label="Cari pada daftar siswa"
                          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-2.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="max-w-full overflow-x-auto">
                      <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-100 text-slate-700">
                            <th className="px-2.5 py-2">Nama</th>
                            <th className="px-2.5 py-2">NIS</th>
                            <th className="px-2.5 py-2">NISN</th>
                            <th className="px-2.5 py-2">Kelas</th>
                            <th className="px-2.5 py-2">Tahun Ajaran</th>
                            <th className="px-2.5 py-2">Semester</th>
                            <th className="px-2.5 py-2 text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredStudentList.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-3 py-6 text-center text-slate-500">
                                {students.length
                                  ? "Tidak ada siswa yang cocok dengan pencarian."
                                  : "Belum ada siswa yang ditambahkan."}
                              </td>
                            </tr>
                          ) : (
                            filteredStudentList.map((student) => (
                              <tr
                                key={student.id}
                                className={
                                  student.id === activeStudent?.id
                                    ? "bg-emerald-50/70"
                                    : "hover:bg-slate-50"
                                }
                              >
                                <td className="max-w-48 px-2.5 py-2 font-semibold text-slate-900">
                                  <span className="block truncate">{student.name || "-"}</span>
                                </td>
                                <td className="px-2.5 py-2 text-slate-700">{student.nis || "-"}</td>
                                <td className="px-2.5 py-2 text-slate-700">{student.nisn || "-"}</td>
                                <td className="px-2.5 py-2 text-slate-700">{student.className || "-"}</td>
                                <td className="px-2.5 py-2 text-slate-700">{student.academicYear || "-"}</td>
                                <td className="px-2.5 py-2 text-slate-700">{student.semester || "-"}</td>
                                <td className="px-2.5 py-2">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSelectStudentForEdit(student.id)}
                                      className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-1 font-semibold text-blue-700 hover:bg-blue-100"
                                      aria-label={`Edit ${student.name}`}
                                    >
                                      <Pencil className="h-3 w-3" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteStudent(student.id)}
                                      className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-1 font-semibold text-rose-700 hover:bg-rose-100"
                                      aria-label={`Hapus ${student.name}`}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                      Hapus
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {activeStudent && (
                    <div
                      ref={studentEditRef}
                      className="min-w-0 scroll-mt-4 border border-slate-200 rounded-lg p-3 space-y-2"
                    >
                      <div className="text-xs font-bold text-slate-800">
                        Edit Siswa Terpilih
                      </div>
                      <input
                        type="text"
                        value={activeStudent.name}
                        onChange={(e) => updateStudentField("name", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                        <input
                          type="text"
                          value={activeStudent.nis || ""}
                          onChange={(e) => updateStudentField("nis", e.target.value)}
                          placeholder="NIS"
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={activeStudent.nisn}
                          onChange={(e) => updateStudentField("nisn", e.target.value)}
                          placeholder="NISN"
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={activeStudent.className}
                          onChange={(e) => updateStudentField("className", e.target.value)}
                          placeholder="Kelas"
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <select
                          aria-label="Tahun ajaran siswa"
                          value={activeStudent.academicYear || ""}
                          onChange={(e) => updateStudentField("academicYear", e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="">Pilih tahun ajaran</option>
                          {academicYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
                        </select>
                        <select
                          aria-label="Semester siswa"
                          value={isSemesterTwo(activeStudent.semester) ? "Semester 2" : "Semester 1"}
                          onChange={(e) => updateStudentField("semester", e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="Semester 1">Semester 1</option>
                          <option value="Semester 2">Semester 2</option>
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(activeStudent.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus Siswa Ini
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: KELOLA MAPEL / KOMPONEN NILAI */}
              {leftTab === "items" && (
                <div className="space-y-3">
                  <form
                    onSubmit={handleAddItem}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2"
                  >
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5" />
                      Tambah {RAPORT_TYPES[activeType].itemLabel} ({RAPORT_TYPES[activeType].shortLabel})
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <input
                        type="text"
                        placeholder="Nama Mapel / Komponen"
                        value={newItem.name}
                        onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-6"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        placeholder="KKM"
                        value={newItem.kkm}
                        onChange={(e) => setNewItem({ ...newItem, kkm: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-xs sm:col-span-3"
                      />
                      {usesWeights && (
                        <input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="Bobot %"
                          value={newItem.weight}
                          onChange={(e) => setNewItem({ ...newItem, weight: e.target.value })}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-xs sm:col-span-3"
                        />
                      )}
                    </div>
                    <button
                      type="submit"
                      className="w-full py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      + Tambah Item
                    </button>
                  </form>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {currentItems.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg p-2"
                      >
                        <input
                          type="text"
                          value={it.name}
                          onChange={(e) => handleUpdateItem(it.id, "name", e.target.value)}
                          className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs font-medium"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={it.kkm}
                          onChange={(e) => handleUpdateItem(it.id, "kkm", e.target.value)}
                          title="KKM"
                          className="w-14 rounded border border-slate-300 px-1.5 py-1 text-xs text-center"
                        />
                        {usesWeights && (
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={it.weight}
                            onChange={(e) => handleUpdateItem(it.id, "weight", e.target.value)}
                            title="Bobot %"
                            className="w-14 rounded border border-slate-300 px-1.5 py-1 text-xs text-center"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(it.id)}
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-50"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  {usesWeights && (
                    <p className="text-[11px] text-slate-500">
                      Bobot 0% berarti nilai memakai rata-rata biasa. Jika bobot diisi, nilai akhir
                      dihitung berdasarkan proporsi bobot.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 4: PENGATURAN KOP & TANDA TANGAN */}
              {leftTab === "settings" && (
                <div className="space-y-2.5 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <h3 className="font-bold text-slate-800">Tahun Ajaran Tersedia</h3>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Daftar tahun berjalan dan rentang tahun sekitarnya terbuat otomatis setiap tahun. Anda juga dapat menambah tahun khusus.
                    </p>
                    <form onSubmit={handleAddAcademicYear} className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={newAcademicYear}
                        onChange={(event) => setNewAcademicYear(event.target.value)}
                        placeholder="Contoh: 2028/2029"
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
                      >
                        Tambah Tahun
                      </button>
                    </form>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {academicYearOptions.map((year) => {
                        const isInUse = students.some((student) => student.academicYear === year);
                        return (
                          <span key={year} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px]">
                            {year}
                            {!isInUse && !DEFAULT_ACADEMIC_YEARS.includes(year) && (
                              <button
                                type="button"
                                onClick={() => handleRemoveAcademicYear(year)}
                                className="font-bold text-rose-600 hover:text-rose-800"
                                aria-label={`Hapus tahun ajaran ${year}`}
                              >
                                ×
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Versi Kurikulum
                    </label>
                    <select
                      value={schoolInfo.curriculumVersion || "merdeka-2025"}
                      onChange={(event) =>
                        setSchoolInfo((previous) => ({
                          ...previous,
                          curriculumVersion: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    >
                      {!CURRICULUM_VERSIONS.some(
                        (version) => version.id === schoolInfo.curriculumVersion
                      ) &&
                        schoolInfo.curriculumVersion && (
                          <option value={schoolInfo.curriculumVersion}>
                            {schoolInfo.curriculumVersion}
                          </option>
                        )}
                      {CURRICULUM_VERSIONS.map((version) => (
                        <option key={version.id} value={version.id}>
                          {version.label}
                        </option>
                      ))}
                    </select>
                    {schoolInfo.curriculumVersion === "custom" && (
                      <input
                        type="text"
                        value={schoolInfo.customCurriculumVersion || ""}
                        onChange={(event) =>
                          setSchoolInfo((previous) => ({
                            ...previous,
                            customCurriculumVersion: event.target.value,
                          }))
                        }
                        placeholder="Tuliskan nama/versi kurikulum"
                        className="mt-2 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    )}
                    <p className="mt-1 text-[10px] text-slate-500">
                      Kurikulum Merdeka — Permendikdasmen No. 13 Tahun 2025 (berlaku; mengubah Permendikbudristek No. 12 Tahun 2024). Pilihan raport yang ada tetap tersedia.
                    </p>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nama Sekolah / Instansi
                    </label>
                    <input
                      type="text"
                      value={schoolInfo.schoolName}
                      onChange={(e) =>
                        setSchoolInfo({ ...schoolInfo, schoolName: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Sub-judul Kop / Yayasan
                    </label>
                    <input
                      type="text"
                      value={schoolInfo.schoolSubName}
                      onChange={(e) =>
                        setSchoolInfo({ ...schoolInfo, schoolSubName: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Alamat Sekolah</label>
                    <textarea
                      rows={2}
                      value={schoolInfo.address}
                      onChange={(e) => setSchoolInfo({ ...schoolInfo, address: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Logo Kop Surat (Raport &amp; Identitas Siswa)
                    </label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="w-full text-[11px]"
                    />
                    <p className="mt-1 text-[10px] text-slate-500">
                      Khusus dokumen. Logo aplikasi dan favicon tidak berubah saat logo kop diunggah.
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <img src={schoolInfo.logoUrl || DEFAULT_SCHOOL_INFO.logoUrl} alt="Pratinjau logo kop surat" className="h-12 w-12 rounded border border-slate-200 bg-white object-contain p-1" />
                      {schoolInfo.logoUrl !== DEFAULT_SCHOOL_INFO.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setSchoolInfo((prev) => ({ ...prev, logoUrl: DEFAULT_SCHOOL_INFO.logoUrl }))}
                          className="rounded bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          Pulihkan logo bawaan
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tanggal Cetak Raport
                      </label>
                      <input
                        type="text"
                        value={schoolInfo.cityDate}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, cityDate: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tanggal Raport Tahfidz
                      </label>
                      <input
                        type="text"
                        value={schoolInfo.tahfidzDate}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, tahfidzDate: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                    <div>
                      <h3 className="font-bold text-slate-800">Tanda Tangan Global</h3>
                      <p className="mt-1 text-[11px] text-slate-600">
                        TTD ini otomatis digunakan semua siswa di raport terkait. Gunakan
                        override per siswa hanya bila diperlukan.
                      </p>
                    </div>
                    <SignaturePad
                      label="Wali Kelas / Guru Pembimbing Pasca PKL"
                      value={globalSignatures.homeroom || ""}
                      onChange={(value) => updateGlobalSignature("homeroom", value)}
                    />
                    <SignaturePad
                      label="Kepala Sekolah"
                      value={globalSignatures.principal || ""}
                      onChange={(value) => updateGlobalSignature("principal", value)}
                    />
                    <SignaturePad
                      label="Koordinator Tahfidz"
                      value={globalSignatures.coordinator || ""}
                      onChange={(value) => updateGlobalSignature("coordinator", value)}
                    />
                    <SignaturePad
                      label="Pembimbing Dunia Kerja — Pasca PKL"
                      value={globalSignatures.workplace || ""}
                      onChange={(value) => updateGlobalSignature("workplace", value)}
                    />
                  </div>
                  {activeStudent && (
                    <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                      <div>
                        <h3 className="font-bold text-slate-800">
                          Override TTD per Siswa — {activeStudent.name}
                        </h3>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Kosongkan override untuk memakai TTD global. Override hanya
                          memengaruhi siswa yang sedang dipilih.
                        </p>
                      </div>
                      {[
                        ["principal", "Kepala Sekolah"],
                        ["homeroom", "Wali Kelas / Guru Pembimbing"],
                        ["coordinator", "Koordinator Tahfidz"],
                      ].map(([role, label]) => {
                        const overrides = activeStudent.signatureOverrides || {};
                        const hasOverride = Object.hasOwn(overrides, role);
                        return (
                          <div key={role} className="space-y-1">
                            <SignaturePad
                              label={`${label} — ${activeStudent.name}`}
                              value={hasOverride ? overrides[role] || "" : ""}
                              onChange={(value) =>
                                updateStudentSignatureOverride(role, value)
                              }
                            />
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <span className="text-slate-500">
                                {hasOverride
                                  ? "Override khusus siswa aktif."
                                  : globalSignatures[role]
                                  ? "Saat ini memakai TTD global."
                                  : "Belum ada TTD global; kolom ini kosong."}
                              </span>
                              <button
                                type="button"
                                disabled={!hasOverride}
                                onClick={() => clearStudentSignatureOverride(role)}
                                className="rounded bg-slate-100 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Gunakan TTD global
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Wali Kelas</label>
                      <input
                        type="text"
                        value={schoolInfo.homeroomName}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, homeroomName: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Kepala Sekolah / STK
                      </label>
                      <input
                        type="text"
                        value={schoolInfo.principalName}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, principalName: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">NIP Kepala Sekolah</label>
                      <input
                        type="text"
                        value={schoolInfo.principalNip || ""}
                        onChange={(e) => setSchoolInfo({ ...schoolInfo, principalNip: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">NUPTK Kepala Sekolah</label>
                      <input
                        type="text"
                        value={schoolInfo.principalNuptk || ""}
                        onChange={(e) => setSchoolInfo({ ...schoolInfo, principalNuptk: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Koordinator Tahfidz
                    </label>
                    <input
                      type="text"
                      value={schoolInfo.coordinatorName}
                      onChange={(e) =>
                        setSchoolInfo({ ...schoolInfo, coordinatorName: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Label Orang Tua / Wali
                      </label>
                      <input
                        type="text"
                        value={schoolInfo.parentLabel}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, parentLabel: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Garis TTD Orang Tua / Wali
                      </label>
                      <input
                        type="text"
                        value={schoolInfo.parentPlaceholder}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, parentPlaceholder: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Jabatan Wali Kelas
                      </label>
                      <input
                        type="text"
                        value={schoolInfo.homeroomTitle}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, homeroomTitle: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Jabatan Kepala Sekolah / STK
                      </label>
                      <textarea
                        rows={2}
                        value={schoolInfo.principalTitle}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, principalTitle: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Jabatan Koordinator Tahfidz
                      </label>
                      <input
                        type="text"
                        value={schoolInfo.coordinatorTitle}
                        onChange={(e) =>
                          setSchoolInfo({ ...schoolInfo, coordinatorTitle: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div className="border-t border-slate-200 pt-3 space-y-2">
                    <div>
                      <h3 className="font-bold text-slate-800">
                        Template Catatan Default — {RAPORT_TYPES[activeType].shortLabel}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Digunakan untuk siswa baru dan catatan siswa yang belum diisi.
                      </p>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Catatan Raport / Wali Kelas Default
                      </label>
                      <textarea
                        rows={2}
                        value={noteDefaults.note[activeType]}
                        onChange={(e) => updateNoteDefault("note", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Template Kenaikan Kelas / Kelulusan (Semester 2)
                      </label>
                      <input
                        type="text"
                        value={noteDefaults.promotion[activeType]}
                        onChange={(e) => updateNoteDefault("promotion", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                    {usesWeights && (
                      <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Keterangan Bobot Nilai Default
                      </label>
                      <textarea
                        rows={2}
                        value={noteDefaults.weight[activeType]}
                        onChange={(e) => updateNoteDefault("weight", e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                      </div>
                    )}
                  </div>
                  <div className="border-t border-slate-200 pt-3 space-y-2">
                    <div>
                      <h3 className="font-bold text-slate-800">Lima Kategori Predikat</h3>
                      <p className="text-[11px] text-slate-500">Batas nilai awal kategori bawah menentukan rentang kategori tersebut.</p>
                    </div>
                    {[...predicates]
                      .sort((a, b) => Number(b.min) - Number(a.min))
                      .map((predicate, index, ordered) => {
                        const max = index === 0 ? 100 : Number(ordered[index - 1].min) - 1;
                        return (
                          <div key={`${predicate.label}-${index}`} className="grid grid-cols-1 gap-1.5 rounded-lg border border-slate-200 p-2 sm:grid-cols-12">
                            <div className="text-[10px] font-semibold text-slate-500 sm:col-span-12">
                              Rentang saat ini: {predicate.min || 0}–{Math.max(Number(predicate.min) || 0, max)}
                            </div>
                            <input
                              aria-label={`Nama predikat ${index + 1}`}
                              type="text"
                              value={predicate.label}
                              onChange={(event) => updatePredicate(predicate, "label", event.target.value)}
                              className="rounded border border-slate-300 px-2 py-1 sm:col-span-5"
                            />
                            <input
                              aria-label={`Nilai minimum predikat ${index + 1}`}
                              type="number"
                              min={0}
                              max={100}
                              value={predicate.min}
                              onChange={(event) => updatePredicate(predicate, "min", event.target.value)}
                              className="rounded border border-slate-300 px-2 py-1 text-center sm:col-span-2"
                            />
                            <input
                              aria-label={`Teks Arab predikat ${index + 1}`}
                              type="text"
                              value={predicate.arabic || ""}
                              onChange={(event) => updatePredicate(predicate, "arabic", event.target.value)}
                              className="rounded border border-slate-300 px-2 py-1 text-right sm:col-span-5"
                              dir="rtl"
                            />
                          </div>
                        );
                      })}
                  </div>
                  <label className="flex items-center gap-2 pt-1 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={schoolInfo.showRankOnRaport}
                      onChange={(e) =>
                        setSchoolInfo({ ...schoolInfo, showRankOnRaport: e.target.checked })
                      }
                    />
                    Tampilkan info Ranking Kelas &amp; Sekolah pada lembar raport
                  </label>
                </div>
              )}
              {leftTab === "pasca-pkl" && activeStudent && isPascaPklEligible && (
                <PascaPklEditor
                  data={currentPascaPklData}
                  globalSignatures={globalSignatures}
                  onChange={updatePascaPklData}
                />
              )}
            </section>

            {/* Kolom Kanan: Live Preview Lembar Raport A4 */}
            <section className="raport-preview-column min-w-0 max-w-full overflow-x-auto pb-6 lg:col-span-7">
              <div className="no-print mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
                <span>
                  {reportMode === "pasca-pkl" && isPascaPklEligible
                    ? "Live Preview Raport Pasca PKL (Ukuran A4)"
                    : "Live Preview Lembar Raport (Ukuran A4)"}
                </span>
                {isPascaPklEligible && (
                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      aria-pressed={reportMode === "regular"}
                      onClick={() => {
                        setReportMode("regular");
                        if (leftTab === "pasca-pkl") setLeftTab("grades");
                      }}
                      className={`rounded-md px-2.5 py-1.5 font-semibold ${
                        reportMode === "regular"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600"
                      }`}
                    >
                      Raport Reguler
                    </button>
                    <button
                      type="button"
                      aria-pressed={reportMode === "pasca-pkl"}
                      onClick={() => {
                        setReportMode("pasca-pkl");
                        setLeftTab("pasca-pkl");
                      }}
                      className={`rounded-md px-2.5 py-1.5 font-semibold ${
                        reportMode === "pasca-pkl"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-600"
                      }`}
                    >
                      Pasca PKL
                    </button>
                  </div>
                )}
              </div>
              <div
                id="print-documents"
                className={`print-documents ${schoolInfo.includeIdentityPage ? "with-identity" : ""}`}
              >
                {schoolInfo.includeIdentityPage && (
                  <IdentityPreview
                    student={activeStudent}
                    schoolInfo={effectiveSchoolInfo}
                  />
                )}
                {reportMode === "pasca-pkl" && isPascaPklEligible ? (
                  <PascaPklPreview
                    data={effectivePascaPklData}
                    schoolInfo={schoolInfo}
                  />
                ) : (
                  <RaportPreview
                    activeType={activeType}
                    student={activeStudent}
                    summary={summary}
                    schoolInfo={effectiveSchoolInfo}
                    noteText={currentNote}
                    promotionNoteText={currentPromotionNote}
                    weightNoteText={currentWeightNote}
                    useWeights={usesWeights}
                    classRank={activeClassRank}
                    schoolRank={activeSchoolRank}
                  />
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
