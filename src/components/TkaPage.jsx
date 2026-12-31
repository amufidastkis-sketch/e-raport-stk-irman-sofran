import { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import { isGradeTwelve } from "../utils/calculations";
import SignaturePad from "./SignaturePad";
import TkaPreview from "./TkaPreview";

const DEFAULT_TKA_ITEMS = [
  { id: "tka-bahasa-indonesia", subject: "Bahasa Indonesia", score: "", predicate: "", description: "" },
  { id: "tka-matematika", subject: "Matematika", score: "", predicate: "", description: "" },
  { id: "tka-bahasa-inggris", subject: "Bahasa Inggris", score: "", predicate: "", description: "" },
];

export default function TkaPage({
  students,
  activeStudent,
  schoolInfo,
  globalSignature,
  onSelectStudent,
  onUpdateStudentData,
  onSchoolInfoChange,
  onSignatureChange,
}) {
  const gradeTwelveStudents = useMemo(
    () => students.filter((student) => isGradeTwelve(student.className)),
    [students]
  );
  const student = isGradeTwelve(activeStudent?.className) ? activeStudent : null;
  const savedReport = student?.tkaReport;
  const report = {
    ...(savedReport || {}),
    items: Array.isArray(savedReport?.items)
      ? savedReport.items
      : DEFAULT_TKA_ITEMS.map((item) => ({ ...item })),
    note: typeof savedReport?.note === "string" ? savedReport.note : "",
    cityDate: savedReport?.cityDate ?? schoolInfo.cityDate ?? "",
  };

  const updateReport = (patch) => {
    if (student) onUpdateStudentData(student.id, "tkaReport", { ...report, ...patch });
  };

  const updateItem = (itemId, field, value) => {
    updateReport({
      items: report.items.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      ),
    });
  };

  const addItem = () => {
    updateReport({
      items: [
        ...report.items,
        {
          id: `tka-${Date.now()}`,
          subject: "",
          score: "",
          predicate: "",
          description: "",
        },
      ],
    });
  };

  const removeItem = (itemId) => {
    updateReport({ items: report.items.filter((item) => item.id !== itemId) });
  };

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <section className="no-print min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Laporan Hasil TKA Kelas XII</h2>
          <p className="mt-1 text-xs text-slate-500">
            Data dan komponen nilai disimpan terpisah untuk setiap siswa.
          </p>
        </div>
        <label className="block text-xs font-semibold text-slate-700">
          Siswa Kelas XII
          <select
            value={student?.id || ""}
            onChange={(event) => onSelectStudent(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            <option value="">Pilih siswa Kelas XII</option>
            {gradeTwelveStudents.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {item.className}
              </option>
            ))}
          </select>
        </label>

        {!gradeTwelveStudents.length && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Belum ada siswa Kelas XII. Tambahkan atau perbarui data siswa terlebih dahulu.
          </p>
        )}
        {gradeTwelveStudents.length > 0 && !student && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Pilih siswa Kelas XII untuk mengisi laporan TKA.
          </p>
        )}

        {student && (
          <>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-800">
                  Mata Pelajaran / Komponen TKA
                </h3>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah
                </button>
              </div>
              {report.items.map((item, index) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 p-2 sm:grid-cols-12"
                >
                  <span className="text-[10px] font-semibold text-slate-500 sm:col-span-12">
                    Komponen {index + 1}
                  </span>
                  <input
                    aria-label={`Mata pelajaran TKA ${index + 1}`}
                    value={item.subject || ""}
                    onChange={(event) => updateItem(item.id, "subject", event.target.value)}
                    placeholder="Mata pelajaran / komponen"
                    className="rounded border border-slate-300 px-2 py-1.5 text-xs sm:col-span-4"
                  />
                  <input
                    aria-label={`Nilai TKA ${index + 1}`}
                    value={item.score || ""}
                    onChange={(event) => updateItem(item.id, "score", event.target.value)}
                    placeholder="Nilai / skor"
                    className="rounded border border-slate-300 px-2 py-1.5 text-xs sm:col-span-2"
                  />
                  <input
                    aria-label={`Predikat TKA ${index + 1}`}
                    value={item.predicate || ""}
                    onChange={(event) =>
                      updateItem(item.id, "predicate", event.target.value)
                    }
                    placeholder="Predikat"
                    className="rounded border border-slate-300 px-2 py-1.5 text-xs sm:col-span-2"
                  />
                  <input
                    aria-label={`Keterangan TKA ${index + 1}`}
                    value={item.description || ""}
                    onChange={(event) =>
                      updateItem(item.id, "description", event.target.value)
                    }
                    placeholder="Keterangan"
                    className="rounded border border-slate-300 px-2 py-1.5 text-xs sm:col-span-3"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Hapus komponen TKA ${index + 1}`}
                    className="inline-flex items-center justify-center rounded bg-rose-50 px-2 text-rose-700 hover:bg-rose-100 sm:col-span-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <label className="block text-xs font-semibold text-slate-700">
              Catatan
              <textarea
                rows={3}
                value={report.note}
                onChange={(event) => updateReport({ note: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Tempat dan tanggal
              <input
                value={report.cityDate}
                onChange={(event) => updateReport({ cityDate: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
              />
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">
                Nama Kepala Sekolah
                <input
                  value={schoolInfo.principalName || ""}
                  onChange={(event) =>
                    onSchoolInfoChange("principalName", event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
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
              value={globalSignature || ""}
              onChange={onSignatureChange}
            />
          </>
        )}
      </section>

      <section className="raport-preview-column min-w-0 max-w-full overflow-x-auto pb-6 lg:col-span-7">
        <div className="no-print mb-2 px-1 text-xs text-slate-500">
          Live Preview Laporan Hasil TKA (lembar A4 tersendiri)
        </div>
        {student ? (
          <div className="print-documents">
            <TkaPreview
              student={student}
              report={report}
              schoolInfo={schoolInfo}
            />
          </div>
        ) : (
          <div className="no-print rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Preview laporan TKA akan tampil setelah siswa Kelas XII dipilih.
          </div>
        )}
      </section>
    </div>
  );
}
