import { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import { CURRICULUM_VERSIONS } from "../data/defaultData";
import SignaturePad from "./SignaturePad";
import TranscriptPreview from "./TranscriptPreview";

function createDefaultTranscriptData(student, schoolInfo) {
  return {
    documentNumber: "",
    studentName: student.name || "",
    birthPlace: student.birthPlace || "",
    birthDate: student.birthDate || "",
    nis: student.nis || "",
    nisn: student.nisn || "",
    className: student.className || "",
    program: student.programKeahlian || student.major || "",
    curriculumVersion: schoolInfo.curriculumVersion || "merdeka-2025",
    customCurriculumVersion: schoolInfo.customCurriculumVersion || "",
    items: [],
    note: "",
    cityDate: schoolInfo.cityDate || "",
  };
}

export default function TranscriptPage({
  students,
  activeStudent,
  schoolInfo,
  onSelectStudent,
  onUpdateStudentData,
  onSchoolInfoChange,
  onSignatureChange,
}) {
  const student = activeStudent || null;
  const data = useMemo(
    () =>
      student
        ? {
            ...createDefaultTranscriptData(student, schoolInfo),
            ...(student.transcriptData || {}),
          }
        : null,
    [student, schoolInfo]
  );

  const updateData = (patch) => {
    if (student) {
      onUpdateStudentData(student.id, "transcriptData", { ...data, ...patch });
    }
  };

  const updateItem = (id, field, value) =>
    updateData({
      items: data.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    });

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <section className="no-print min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Transkrip Nilai</h2>
          <p className="mt-1 text-xs text-slate-500">
            Dokumen tersendiri dengan daftar nilai yang berbeda dari halaman belakang ijazah.
          </p>
        </div>

        <label className="block text-xs font-semibold text-slate-700">
          Peserta didik
          <select
            value={student?.id || ""}
            onChange={(event) => onSelectStudent(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            <option value="">Pilih siswa</option>
            {students.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.className}
              </option>
            ))}
          </select>
        </label>

        {student && data ? (
          <>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Nomor transkrip
                <input
                  value={data.documentNumber || ""}
                  onChange={(event) => updateData({ documentNumber: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Kurikulum
                <select
                  value={data.curriculumVersion || ""}
                  onChange={(event) => updateData({ curriculumVersion: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-normal"
                >
                  {!CURRICULUM_VERSIONS.some(
                    (version) => version.id === data.curriculumVersion
                  ) && (
                    <option value={data.curriculumVersion}>
                      {data.curriculumVersion}
                    </option>
                  )}
                  {CURRICULUM_VERSIONS.map((version) => (
                    <option key={version.id} value={version.id}>
                      {version.label}
                    </option>
                  ))}
                </select>
              </label>
              {data.curriculumVersion === "custom" && (
                <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                  Nama kurikulum kustom
                  <input
                    value={data.customCurriculumVersion || ""}
                    onChange={(event) =>
                      updateData({ customCurriculumVersion: event.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                  />
                </label>
              )}
              {[
                ["Nama lengkap", "studentName"],
                ["Tempat lahir", "birthPlace"],
                ["Tanggal lahir", "birthDate"],
                ["NIS", "nis"],
                ["NISN", "nisn"],
                ["Kelas", "className"],
                ["Jurusan / program", "program"],
                ["Tempat dan tanggal terbit", "cityDate"],
              ].map(([label, field]) => (
                <label key={field} className="text-xs font-semibold text-slate-700">
                  {label}
                  <input
                    value={data[field] || ""}
                    onChange={(event) => updateData({ [field]: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                  />
                </label>
              ))}
            </div>

            <section className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Daftar nilai transkrip</h3>
                  <p className="text-[11px] text-slate-500">
                    Setiap baris dapat ditambah, diubah, atau dihapus.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateData({
                      items: [
                        ...data.items,
                        {
                          id: `transcript-${Date.now()}`,
                          academicYear: "",
                          semester: "",
                          subject: "",
                          score: "",
                          predicate: "",
                          description: "",
                        },
                      ],
                    })
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah baris
                </button>
              </div>
              {data.items.map((item, index) => (
                <div
                  key={item.id}
                  className="grid min-w-0 grid-cols-1 gap-2 rounded border border-slate-200 p-2 sm:grid-cols-2"
                >
                  {[
                    ["Tahun ajaran", "academicYear"],
                    ["Semester", "semester"],
                    ["Mata pelajaran", "subject"],
                    ["Nilai", "score"],
                    ["Predikat", "predicate"],
                    ["Keterangan", "description"],
                  ].map(([label, field]) => (
                    <input
                      key={field}
                      aria-label={`${label} transkrip ${index + 1}`}
                      value={item[field] || ""}
                      onChange={(event) => updateItem(item.id, field, event.target.value)}
                      placeholder={label}
                      className="min-w-0 w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  ))}
                  <button
                    type="button"
                    aria-label={`Hapus baris transkrip ${index + 1}`}
                    onClick={() =>
                      updateData({
                        items: data.items.filter((row) => row.id !== item.id),
                      })
                    }
                    className="inline-flex min-h-8 items-center justify-center gap-1 rounded bg-rose-50 px-2 text-xs text-rose-700 sm:col-span-2"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Hapus baris
                  </button>
                </div>
              ))}
            </section>

            <label className="block text-xs font-semibold text-slate-700">
              Catatan
              <textarea
                rows={3}
                value={data.note || ""}
                onChange={(event) => updateData({ note: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
              />
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Nama Kepala Sekolah
                <input
                  value={schoolInfo.principalName || ""}
                  onChange={(event) =>
                    onSchoolInfoChange("principalName", event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Jabatan penandatangan
                <textarea
                  rows={2}
                  value={schoolInfo.principalTitle || ""}
                  onChange={(event) =>
                    onSchoolInfoChange("principalTitle", event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                />
              </label>
            </div>
            <SignaturePad
              label="TTD Global Kepala Sekolah"
              value={schoolInfo.principalSignature || ""}
              onChange={onSignatureChange}
            />
          </>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500">
            Pilih siswa untuk mengisi transkrip.
          </p>
        )}
      </section>

      <section className="raport-preview-column min-w-0 max-w-full overflow-x-auto pb-6 lg:col-span-7">
        <div className="no-print mb-2 px-1 text-xs text-slate-500">
          Preview Transkrip Nilai — A4
        </div>
        {student && data ? (
          <div className="print-documents">
            <TranscriptPreview student={student} data={data} schoolInfo={schoolInfo} />
          </div>
        ) : (
          <div className="no-print rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Pilih siswa untuk menampilkan preview.
          </div>
        )}
      </section>
    </div>
  );
}
