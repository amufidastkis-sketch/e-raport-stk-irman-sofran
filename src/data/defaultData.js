export const RAPORT_TYPES = {
  umum: {
    id: "umum",
    label: "Raport Mapel Umum & Kejuruan",
    shortLabel: "Umum & Kejuruan",
    title: "RAPORT",
    subtitle: "MAPEL UMUM & KEJURUAN",
    itemLabel: "Mata Pelajaran",
    useWeight: true,
    defaultItems: [
      { id: "u-1", name: "MATEMATIKA", kkm: 75, weight: 0 },
      { id: "u-2", name: "BAHASA INDONESIA", kkm: 75, weight: 0 },
      { id: "u-3", name: "BAHASA INGGRIS", kkm: 75, weight: 0 },
      { id: "u-4", name: "IPAS / IPA", kkm: 75, weight: 0 },
      { id: "u-5", name: "DASAR KEJURUAN / PRODUKTIF", kkm: 75, weight: 0 },
    ],
    defaultNoteLabel: "Catatan Wali Kelas",
    defaultNote: "Tingkatkan ketekunan belajar dan kedisiplinan dalam menyelesaikan tugas praktik maupun teori.",
    defaultPromotionNote: "Naik ke Kelas XII (Dua Belas)",
    defaultWeightNote: "",
    signerRole: "wali_kepsek",
  },
  diniyah: {
    id: "diniyah",
    label: "Raport Diniyah",
    shortLabel: "Diniyah",
    title: "RAPORT",
    subtitleArabic: "(كَشْفُ الدَّرَجَاتِ)",
    itemLabel: "Mata Pelajaran",
    useWeight: true,
    defaultItems: [
      { id: "d-1", name: "AQIDAH", kkm: 70, weight: 0 },
      { id: "d-2", name: "FIQIH", kkm: 70, weight: 0 },
      { id: "d-3", name: "ADAB ISLAMI", kkm: 70, weight: 0 },
      { id: "d-4", name: "BAHASA ARAB", kkm: 70, weight: 0 },
      { id: "d-5", name: "DO'A & DZIKIR", kkm: 70, weight: 0 },
      { id: "d-6", name: "SHOROF", kkm: 70, weight: 0 },
    ],
    defaultNoteLabel: "Catatan",
    defaultNote: "Pertahankan hafalan dan pemahaman kitab serta adab keseharian di lingkungan sekolah/pondok.",
    defaultPromotionNote: "Naik ke Kelas XII (Dua Belas)",
    defaultWeightNote: "",
    signerRole: "wali_kepsek",
  },
  tahfidz: {
    id: "tahfidz",
    label: "Raport Tahfidz",
    shortLabel: "Tahfidz",
    title: "RAPORT",
    subtitleArabic: "(كَشْفُ الدَّرَجَاتِ)",
    itemLabel: "Komponen Nilai",
    useWeight: true,
    subjectNameDefault: "Tahfidz Al Qur'an",
    defaultItems: [
      { id: "t-1", name: "HALAQOH", kkm: 70, weight: 60 },
      { id: "t-2", name: "TASMI' PTS", kkm: 70, weight: 20 },
      { id: "t-3", name: "TASMI' PAS", kkm: 70, weight: 20 },
    ],
    defaultNoteLabel: "KETERANGAN NILAI",
    defaultNote: "Istiqomah muroja'ah harian agar hafalan semakin mutqin dan terjaga kelancarannya.",
    defaultPromotionNote: "",
    defaultWeightNote: "60% Keseharian Halaqoh | 20% Tasmi' PTS | 20% Tasmi' PAS",
    signerRole: "koordinator",
  },
};

export const CURRICULUM_VERSIONS = [
  {
    id: "merdeka-2025",
    label: "Kurikulum Merdeka — penyesuaian Permendikdasmen No. 13 Tahun 2025",
  },
  {
    id: "merdeka-2024",
    label: "Kurikulum Merdeka — Permendikbudristek No. 12 Tahun 2024",
  },
  { id: "k13", label: "Kurikulum 2013 (K13)" },
  { id: "ktsp-2006", label: "KTSP 2006" },
  { id: "custom", label: "Lainnya / disesuaikan satuan pendidikan" },
];

export const DEFAULT_SCHOOL_INFO = {
  schoolName: "SEKOLAH TAHFIDZ KEJURUAN",
  schoolSubName: "IRMAN SOFRAN",
  address: "Kp. Eurih RT 004 RW 03, Desa/Kel. Tambang Ayam, Kec. Anyar, Kab. Serang, Banten, 42166, Indonesia",
  logoUrl: "./logo-kop-default.png",
  cityDate: "Serang, 21 Juni 2026",
  tahfidzDate: "Serang, 20 Desember 2025",
  includeIdentityPage: false,
  curriculumVersion: "merdeka-2025",
  customCurriculumVersion: "",
  parentLabel: "Orang Tua / Wali",
  parentPlaceholder: "..........................................",
  homeroomTitle: "Wali Kelas",
  homeroomName: "Ikamuddin Baqiqi, S.Pd.",
  principalTitle: "Mengetahui,\nKepala STK IS",
  principalName: "Ajwar, S.Pd.",
  principalNip: "",
  principalNuptk: "",
  coordinatorTitle: "Koordinator Tahfidz Al-Qur'an",
  coordinatorName: "Muhammad Yunus",
  showRankOnRaport: true,
};

export const DEFAULT_PREDICATES = [
  { min: 90, label: "Mumtaz", arabic: "(مُمْتَازٌ)" },
  { min: 80, label: "Jayyid Jiddan", arabic: "(جَيِّدٌ جِدًّا)" },
  { min: 70, label: "Jayyid", arabic: "(جَيِّدٌ)" },
  { min: 60, label: "Maqbul", arabic: "(مَقْبُولٌ)" },
  { min: 0, label: "Rosib", arabic: "(رَاسِبٌ)" },
];

export function getCurrentAcademicYear(date = new Date()) {
  const startYear = date.getFullYear() - (date.getMonth() < 6 ? 1 : 0);
  return `${startYear}/${startYear + 1}`;
}

const currentAcademicYearStart = Number(getCurrentAcademicYear().slice(0, 4));
export const DEFAULT_ACADEMIC_YEARS = Array.from({ length: 11 }, (_, index) => {
  const startYear = currentAcademicYearStart + index - 5;
  return `${startYear}/${startYear + 1}`;
});

export const INITIAL_STUDENTS = [
  {
    id: "s-1",
    name: "Nugroho Kholik Pratama Wibowo",
    nis: "STK-001",
    nisn: "3097014606",
    className: "XI (Sebelas)",
    semester: "2 (Dua)",
    academicYear: "2025/2026",
    tahfidzSubject: "Tahfidz Al Qur'an",
    notes: {
      umum: "Nilai akademik dan kejuruan berjalan baik, terus tingkatkan ketelitian saat praktik.",
      diniyah: "Pemahaman materi diniyah sangat baik, pertahankan adab dan hafalan.",
      tahfidz: "Tetap semangat muroja'ah dan tingkatkan kelancaran tasmi' di semester berikutnya.",
    },
    promotionNotes: {
      umum: "Naik ke Kelas XII (Dua Belas)",
      diniyah: "Naik ke Kelas XII (Dua Belas)",
      tahfidz: "",
    },
    grades: {
      umum: {
        "u-1": 88,
        "u-2": 86,
        "u-3": 84,
        "u-4": 87,
        "u-5": 90,
      },
      diniyah: {
        "d-1": 94,
        "d-2": 94,
        "d-3": 80,
        "d-4": 94,
        "d-5": 85,
        "d-6": 88,
      },
      tahfidz: {
        "t-1": 90,
        "t-2": 85,
        "t-3": 88,
      },
    },
  },
  {
    id: "s-2",
    name: "Aisyah Humaira Azzahra",
    nis: "STK-002",
    nisn: "3098123451",
    className: "XI (Sebelas)",
    semester: "2 (Dua)",
    academicYear: "2025/2026",
    tahfidzSubject: "Tahfidz Al Qur'an",
    notes: {
      umum: "Prestasi sangat membanggakan, pertahankan konsistensi belajar.",
      diniyah: "Sangat tekun dan teliti dalam menyelesaikan tugas diniyah.",
      tahfidz: "Hafalan terjaga dengan baik, lanjutkan target ziyadah dan muroja'ah.",
    },
    promotionNotes: {
      umum: "Naik ke Kelas XII (Dua Belas)",
      diniyah: "Naik ke Kelas XII (Dua Belas)",
      tahfidz: "",
    },
    grades: {
      umum: {
        "u-1": 92,
        "u-2": 90,
        "u-3": 89,
        "u-4": 91,
        "u-5": 93,
      },
      diniyah: {
        "d-1": 95,
        "d-2": 92,
        "d-3": 90,
        "d-4": 91,
        "d-5": 92,
        "d-6": 89,
      },
      tahfidz: {
        "t-1": 94,
        "t-2": 90,
        "t-3": 92,
      },
    },
  },
  {
    id: "s-3",
    name: "Farhan Maulana Rizki",
    nis: "STK-003",
    nisn: "3096543219",
    className: "X (Sepuluh)",
    semester: "2 (Dua)",
    academicYear: "2025/2026",
    tahfidzSubject: "Tahfidz Al Qur'an",
    notes: {
      umum: "Perlu lebih fokus pada latihan soal hitungan dan praktik kejuruan.",
      diniyah: "Sudah cukup baik, tingkatkan latihan baca kitab dan bahasa Arab.",
      tahfidz: "Perbanyak setoran muroja'ah harian agar semakin lancar saat tasmi'.",
    },
    promotionNotes: {
      umum: "Naik ke Kelas XI (Sebelas)",
      diniyah: "Naik ke Kelas XI (Sebelas)",
      tahfidz: "",
    },
    grades: {
      umum: {
        "u-1": 78,
        "u-2": 82,
        "u-3": 76,
        "u-4": 80,
        "u-5": 81,
      },
      diniyah: {
        "d-1": 84,
        "d-2": 79,
        "d-3": 82,
        "d-4": 76,
        "d-5": 85,
        "d-6": 75,
      },
      tahfidz: {
        "t-1": 82,
        "t-2": 78,
        "t-3": 80,
      },
    },
  },
];
