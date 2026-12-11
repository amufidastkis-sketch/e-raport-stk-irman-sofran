import React, { useMemo, useState } from "react";
import html2pdf from "html2pdf.js";
import { Trophy, Download, Users, School } from "lucide-react";
import { RAPORT_TYPES } from "../data/defaultData";
import { computeRankings, isSemesterTwo } from "../utils/calculations";

const TYPE_LABELS = {
  umum: RAPORT_TYPES.umum.label,
  diniyah: RAPORT_TYPES.diniyah.label,
  tahfidz: RAPORT_TYPES.tahfidz.label,
  combined: "Gabungan Ketiga Raport",
};

const FILE_LABELS = {
  umum: "umum-kejuruan",
  diniyah: "diniyah",
  tahfidz: "tahfidz",
  combined: "gabungan",
};

export default function RankingPanel({
  students,
  itemsByType,
  predicates,
  useWeightsByType,
  academicYearOptions = [],
  schoolInfo,
  onSelectStudentForRaport,
}) {
  const [scopeMode, setScopeMode] = useState("class");
  const [selectedClass, setSelectedClass] = useState("ALL");
  const [selectedType, setSelectedType] = useState("umum");
  const [selectedAcademicYear, setSelectedAcademicYear] = useState("ALL");
  const [selectedSemester, setSelectedSemester] = useState("ALL");
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const uniqueClasses = useMemo(() => {
    const set = new Set(
      students.map((student) => (student.className || "").trim()).filter(Boolean)
    );
    return Array.from(set);
  }, [students]);

  const effectiveClass = scopeMode === "school" ? "ALL" : selectedClass;
  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        const matchesYear =
          selectedAcademicYear === "ALL" ||
          student.academicYear === selectedAcademicYear;
        const matchesSemester =
          selectedSemester === "ALL" ||
          isSemesterTwo(student.semester) === (selectedSemester === "Semester 2");
        return matchesYear && matchesSemester;
      }),
    [students, selectedAcademicYear, selectedSemester]
  );

  const rankings = useMemo(
    () =>
      computeRankings({
        students: filteredStudents,
        itemsByType,
        scopeType: selectedType === "combined" ? "combined" : "all",
        selectedClass: effectiveClass,
        selectedType: selectedType === "combined" ? "umum" : selectedType,
        predicates,
        useWeightsByType,
      }),
    [
      filteredStudents,
      itemsByType,
      selectedType,
      effectiveClass,
      predicates,
      useWeightsByType,
    ]
  );

  const scopeLabel =
    scopeMode === "school"
      ? "Satu Sekolah"
      : effectiveClass === "ALL"
      ? "Per Kelas — Semua Kelas"
      : `Per Kelas — ${effectiveClass}`;
  const academicYearLabel =
    selectedAcademicYear === "ALL" ? "Semua Tahun Ajaran" : selectedAcademicYear;
  const semesterLabel =
    selectedSemester === "ALL" ? "Semua Semester" : selectedSemester;

  const handleDownloadPdf = async () => {
    const element = document.getElementById("ranking-paper");
    if (!element) return;

    const safeScope = (scopeMode === "school" ? "satu-sekolah" : effectiveClass)
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "");
    const safeYear = selectedAcademicYear === "ALL" ? "semua-tahun" : selectedAcademicYear;
    const safeSemester =
      selectedSemester === "ALL" ? "semua-semester" : selectedSemester.toLowerCase().replace(/\s+/g, "-");
    const filename = `ranking-${FILE_LABELS[selectedType]}-${safeScope}-${safeYear}-${safeSemester}.pdf`;

    setIsDownloadingPdf(true);
    try {
      await html2pdf()
        .set({
          margin: 0,
          filename,
          image: { type: "jpeg", quality: 0.98 },
          pagebreak: { mode: ["css", "legacy"], avoid: [".ranking-pdf-row"] },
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
        })
        .from(element)
        .save();
    } catch (error) {
      console.error("Gagal membuat PDF ranking:", error);
      window.alert("PDF ranking gagal dibuat. Silakan coba kembali.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Urutan Ranking Siswa (Per Kelas &amp; Satu Sekolah)
              </h2>
              <p className="text-xs text-slate-500">
                Peringkat dihitung otomatis berdasarkan nilai akhir dan jumlah nilai.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isDownloadingPdf}
            onClick={handleDownloadPdf}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {isDownloadingPdf ? "Menyusun PDF..." : "Download PDF Ranking"}
          </button>
        </div>

        <div className="my-4 grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Cakupan Peringkat
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setScopeMode("class")}
                className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                  scopeMode === "class"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Per Kelas
              </button>
              <button
                type="button"
                onClick={() => {
                  setScopeMode("school");
                  setSelectedClass("ALL");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                  scopeMode === "school"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <School className="h-3.5 w-3.5" />
                Satu Sekolah
              </button>
            </div>
          </div>

          <label className="block text-xs font-semibold text-slate-700">
            Pilih Kelas
            <select
              disabled={scopeMode === "school"}
              value={scopeMode === "school" ? "ALL" : selectedClass}
              onChange={(event) => setSelectedClass(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="ALL">Semua Kelas (Gabungan)</option>
              {uniqueClasses.map((className) => (
                <option key={className} value={className}>
                  {className}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-700">
            Jenis Raport / Rekap
            <select
              value={selectedType}
              onChange={(event) => setSelectedType(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="umum">{RAPORT_TYPES.umum.label}</option>
              <option value="diniyah">{RAPORT_TYPES.diniyah.label}</option>
              <option value="tahfidz">{RAPORT_TYPES.tahfidz.label}</option>
              <option value="combined">Gabungan Ketiga Raport</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-700">
            Tahun Ajaran
            <select
              value={selectedAcademicYear}
              onChange={(event) => setSelectedAcademicYear(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="ALL">Semua Tahun Ajaran</option>
              {academicYearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-700">
            Semester
            <select
              value={selectedSemester}
              onChange={(event) => setSelectedSemester(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="ALL">Semua Semester</option>
              <option value="Semester 1">Semester 1</option>
              <option value="Semester 2">Semester 2</option>
            </select>
          </label>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-700">
                <th className="w-20 px-3 py-2.5 text-center">Ranking</th>
                <th className="px-3 py-2.5">Nama Siswa</th>
                <th className="px-3 py-2.5">NISN</th>
                <th className="px-3 py-2.5">Kelas</th>
                <th className="px-3 py-2.5 text-right">Jumlah Nilai</th>
                <th className="px-3 py-2.5 text-right">Rata-rata / Akhir</th>
                <th className="px-3 py-2.5 text-center">Predikat</th>
                <th className="px-3 py-2.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rankings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-slate-500">
                    Belum ada data siswa untuk filter ranking ini.
                  </td>
                </tr>
              ) : (
                rankings.map((row) => (
                  <tr
                    key={row.studentId}
                    className={row.rank <= 3 ? "bg-amber-50/40 hover:bg-amber-50/80" : "hover:bg-slate-50"}
                  >
                    <td className="px-3 py-2.5 text-center font-bold">#{row.rank}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900">{row.name}</td>
                    <td className="px-3 py-2.5 text-slate-600">{row.nisn || "-"}</td>
                    <td className="px-3 py-2.5 text-slate-700">{row.className || "-"}</td>
                    <td className="px-3 py-2.5 text-right font-medium text-slate-800">{row.totalScore}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-blue-700">{row.averageScore}</td>
                    <td className="px-3 py-2.5 text-center text-slate-700">{row.predicate}</td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectStudentForRaport(
                            row.studentId,
                            selectedType === "combined" ? "umum" : selectedType
                          )
                        }
                        className="rounded bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-900"
                      >
                        Buka Raport
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
          Pratinjau dokumen PDF ranking (A4)
        </h3>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-2 sm:p-4">
          <article
            id="ranking-paper"
            className="mx-auto min-h-[297mm] w-[210mm] bg-white p-[12mm] text-slate-900 shadow-md"
            style={{ boxSizing: "border-box", printColorAdjust: "exact" }}
          >
            <header className="flex items-center justify-center gap-4 border-b-2 border-slate-900 pb-4 text-center">
              {schoolInfo?.logoUrl && (
                <img
                  src={schoolInfo.logoUrl}
                  alt="Logo sekolah"
                  className="h-16 w-16 object-contain"
                  crossOrigin="anonymous"
                />
              )}
              <div>
                <p className="text-sm font-bold uppercase tracking-wide">
                  {schoolInfo?.schoolName || "SEKOLAH TAHFIDZ KEJURUAN"}
                </p>
                <p className="text-lg font-extrabold uppercase">
                  {schoolInfo?.schoolSubName || "IRMAN SOFRAN"}
                </p>
                {schoolInfo?.address && (
                  <p className="mt-1 max-w-[150mm] text-[9px]">{schoolInfo.address}</p>
                )}
              </div>
            </header>

            <div className="py-5 text-center">
              <h1 className="text-xl font-extrabold uppercase tracking-wide">
                Rekap Peringkat Siswa
              </h1>
              <p className="mt-1 text-sm font-semibold">{TYPE_LABELS[selectedType]}</p>
            </div>

            <dl className="mb-4 grid grid-cols-2 gap-x-8 gap-y-2 border-y border-slate-300 py-3 text-xs">
              <div className="flex gap-2">
                <dt className="w-32 font-semibold">Cakupan</dt>
                <dd>{scopeLabel}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-32 font-semibold">Tahun Ajaran</dt>
                <dd>{academicYearLabel}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-32 font-semibold">Semester</dt>
                <dd>{semesterLabel}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-32 font-semibold">Jumlah Siswa</dt>
                <dd>{rankings.length}</dd>
              </div>
            </dl>

            <table className="w-full border-collapse text-[9px]">
              <thead>
                <tr className="bg-slate-200">
                  {["Peringkat", "Nama Siswa", "NISN", "Kelas", "Jumlah", "Rata-rata / Nilai Akhir", "Predikat"].map(
                    (heading) => (
                      <th
                        key={heading}
                        className="border border-slate-500 px-2 py-2 text-center font-bold"
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {rankings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border border-slate-500 px-2 py-5 text-center">
                      Belum ada data untuk filter ranking yang dipilih.
                    </td>
                  </tr>
                ) : (
                  rankings.map((row) => (
                    <tr key={row.studentId} className="ranking-pdf-row">
                      <td className="border border-slate-500 px-2 py-1.5 text-center">{row.rank}</td>
                      <td className="border border-slate-500 px-2 py-1.5">{row.name}</td>
                      <td className="border border-slate-500 px-2 py-1.5 text-center">{row.nisn || "-"}</td>
                      <td className="border border-slate-500 px-2 py-1.5 text-center">{row.className || "-"}</td>
                      <td className="border border-slate-500 px-2 py-1.5 text-right">{row.totalScore}</td>
                      <td className="border border-slate-500 px-2 py-1.5 text-right font-semibold">{row.averageScore}</td>
                      <td className="border border-slate-500 px-2 py-1.5">{row.predicate}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <footer className="mt-6 border-t border-slate-300 pt-2 text-right text-[9px] text-slate-500">
              E-Raport STK Irman Sofran
            </footer>
          </article>
        </div>
      </section>
    </div>
  );
}
