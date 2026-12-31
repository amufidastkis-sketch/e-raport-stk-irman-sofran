import { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import SignaturePad from "./SignaturePad";
import SchoolRecordPreview from "./SchoolRecordPreview";

const DOCUMENTS = {
  uts: { title: "Ujian Tengah Semester", period: "Tengah Semester" },
  uas: { title: "Ujian Akhir Semester", period: "Akhir Semester" },
  skl: { title: "Surat Keterangan Lulus", period: "" },
};

function createDefaultData(student, schoolInfo, documentType) {
  return {
    documentNumber: "",
    studentName: student.name || "",
    nis: student.nis || "",
    nisn: student.nisn || "",
    className: student.className || "",
    academicYear: student.academicYear || "",
    examPeriod: DOCUMENTS[documentType].period,
    graduationStatus: "LULUS",
    items: [],
    note: "",
    cityDate: schoolInfo.cityDate || "",
  };
}

export default function SchoolRecordPage({
  documentType,
  students,
  activeStudent,
  schoolInfo,
  onSelectStudent,
  onUpdateStudentData,
  onSchoolInfoChange,
  onSignatureChange,
}) {
  const config = DOCUMENTS[documentType];
  const dataField = `${documentType}Data`;
  const student = activeStudent || null;
  const data = useMemo(
    () =>
      student
        ? {
            ...createDefaultData(student, schoolInfo, documentType),
            ...(student[dataField] || {}),
          }
        : null,
    [student, schoolInfo, documentType, dataField]
  );

  const updateData = (patch) => {
    if (student) onUpdateStudentData(student.id, dataField, { ...data, ...patch });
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
          <h2 className="text-base font-bold text-slate-900">{config.title}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {documentType === "skl"
              ? "Dokumen kelulusan sementara sebelum ijazah resmi diterbitkan; tersimpan per siswa."
              : "Dokumen tersimpan per siswa dan terpisah dari raport."}
          </p>
        </div>
        <label className="block text-xs font-semibold text-slate-700">
          Siswa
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
        {student && data && (
          <>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {documentType === "skl" && (
                <>
                  <label className="text-xs font-semibold text-slate-700">
                    Nomor surat
                    <input
                      value={data.documentNumber}
                      onChange={(event) => updateData({ documentNumber: event.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">
                    Status kelulusan
                    <select
                      value={data.graduationStatus}
                      onChange={(event) => updateData({ graduationStatus: event.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-normal"
                    >
                      <option>LULUS</option>
                      <option>TIDAK LULUS</option>
                      <option>BELUM DITETAPKAN</option>
                    </select>
                  </label>
                </>
              )}
              {documentType !== "skl" && (
                <>
                  <label className="text-xs font-semibold text-slate-700">
                    Tahun ajaran
                    <input
                      value={data.academicYear}
                      onChange={(event) => updateData({ academicYear: event.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">
                    Periode / semester
                    <input
                      value={data.examPeriod}
                      onChange={(event) => updateData({ examPeriod: event.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                    />
                  </label>
                </>
              )}
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                Tempat dan tanggal
                <input
                  value={data.cityDate}
                  onChange={(event) => updateData({ cityDate: event.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                />
              </label>
            </div>
            {documentType !== "skl" && (
              <section className="space-y-2 border-t border-slate-200 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-800">Daftar nilai</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateData({
                        items: [
                          ...data.items,
                          {
                            id: `${documentType}-${Date.now()}`,
                            subject: "",
                            score: "",
                            predicate: "",
                            description: "",
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah baris
                  </button>
                </div>
                {data.items.map((item, index) => (
                  <div key={item.id} className="grid grid-cols-1 gap-2 rounded border border-slate-200 p-2">
                    <input
                      aria-label={`Mata pelajaran ${documentType} ${index + 1}`}
                      value={item.subject || ""}
                      onChange={(event) => updateItem(item.id, "subject", event.target.value)}
                      placeholder="Mata pelajaran"
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        aria-label={`Nilai ${documentType} ${index + 1}`}
                        value={item.score || ""}
                        onChange={(event) => updateItem(item.id, "score", event.target.value)}
                        placeholder="Nilai"
                        className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <input
                        aria-label={`Predikat ${documentType} ${index + 1}`}
                        value={item.predicate || ""}
                        onChange={(event) => updateItem(item.id, "predicate", event.target.value)}
                        placeholder="Predikat"
                        className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        aria-label={`Hapus nilai ${documentType} ${index + 1}`}
                        onClick={() =>
                          updateData({ items: data.items.filter((row) => row.id !== item.id) })
                        }
                        className="rounded bg-rose-50 px-2 text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <input
                      aria-label={`Keterangan ${documentType} ${index + 1}`}
                      value={item.description || ""}
                      onChange={(event) => updateItem(item.id, "description", event.target.value)}
                      placeholder="Keterangan"
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </section>
            )}
            <label className="block text-xs font-semibold text-slate-700">
              {documentType === "skl" ? "Isi keterangan" : "Catatan"}
              <textarea
                rows={3}
                value={data.note}
                onChange={(event) => updateData({ note: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
              />
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Nama Kepala Sekolah
                <input
                  value={schoolInfo.principalName || ""}
                  onChange={(event) => onSchoolInfoChange("principalName", event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Jabatan penandatangan
                <textarea
                  rows={2}
                  value={schoolInfo.principalTitle || ""}
                  onChange={(event) => onSchoolInfoChange("principalTitle", event.target.value)}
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
        )}
      </section>
      <section className="raport-preview-column min-w-0 max-w-full overflow-x-auto pb-6 lg:col-span-7">
        <div className="no-print mb-2 px-1 text-xs text-slate-500">
          Preview {config.title} — A4
        </div>
        {student && data ? (
          <div className="print-documents">
            <SchoolRecordPreview
              documentType={documentType}
              student={student}
              data={data}
              schoolInfo={schoolInfo}
            />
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
