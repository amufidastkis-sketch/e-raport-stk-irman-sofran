import { Plus, Trash2 } from "lucide-react";
import SignaturePad from "./SignaturePad";

const informationFields = [
  ["Tahun Pelajaran", "academicYear"],
  ["Nama Peserta Didik", "studentName"],
  ["NIS", "nis"],
  ["NISN", "nisn"],
  ["Kelas", "className"],
  ["Program Keahlian", "programKeahlian"],
  ["Konsentrasi Keahlian", "concentrationKeahlian"],
  ["Tempat PKL", "pklPlace"],
  ["Tanggal PKL Mulai", "pklStartDate", "date"],
  ["Tanggal PKL Selesai", "pklEndDate", "date"],
  ["Nama Instruktur", "instructorName"],
  ["Nama Pembimbing", "advisorName"],
];

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs";

function createObjective() {
  return {
    id: `pasca-pkl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    objective: "",
    score: "",
    description: "",
  };
}

export default function PascaPklEditor({
  data,
  globalSignatures = {},
  onChange,
}) {
  const updateField = (field, value) => {
    onChange({ ...data, [field]: value });
  };

  const updateAbsence = (field, value) => {
    onChange({
      ...data,
      absences: { ...data.absences, [field]: value },
    });
  };

  const updateObjective = (objectiveId, field, value) => {
    onChange({
      ...data,
      objectives: data.objectives.map((objective) =>
        objective.id === objectiveId
          ? { ...objective, [field]: value }
          : objective
      ),
    });
  };

  const addObjective = () => {
    onChange({ ...data, objectives: [...data.objectives, createObjective()] });
  };

  const deleteObjective = (objectiveId) => {
    onChange({
      ...data,
      objectives: data.objectives.filter((objective) => objective.id !== objectiveId),
    });
  };

  const moveObjective = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= data.objectives.length) return;
    const objectives = [...data.objectives];
    [objectives[index], objectives[targetIndex]] = [
      objectives[targetIndex],
      objectives[index],
    ];
    onChange({ ...data, objectives });
  };

  return (
    <div className="space-y-4">
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Raport Pasca PKL Kelas XII</h2>
          <p className="text-[11px] text-slate-500">
            Data khusus Pasca PKL tersimpan per siswa dan dapat diedit kapan saja.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {informationFields.map(([label, field, type]) => (
            <label key={field} className="block">
              <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                {label}
              </span>
              <input
                type={type || "text"}
                value={data[field] || ""}
                onChange={(event) => updateField(field, event.target.value)}
                className={inputClassName}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-2 border-t border-slate-200 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-800">Tujuan Pembelajaran</h3>
            <p className="text-[10px] text-slate-500">
              Ubah teks, skor, deskripsi, atau urutan setiap baris.
            </p>
          </div>
          <button
            type="button"
            onClick={addObjective}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Tujuan
          </button>
        </div>

        {data.objectives.map((objective, index) => (
          <div
            key={objective.id}
            className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700">
                Tujuan #{index + 1}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Pindahkan tujuan ${index + 1} ke atas`}
                  onClick={() => moveObjective(index, -1)}
                  disabled={index === 0}
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold disabled:opacity-40"
                >
                  Naik
                </button>
                <button
                  type="button"
                  aria-label={`Pindahkan tujuan ${index + 1} ke bawah`}
                  onClick={() => moveObjective(index, 1)}
                  disabled={index === data.objectives.length - 1}
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold disabled:opacity-40"
                >
                  Turun
                </button>
                <button
                  type="button"
                  aria-label={`Hapus tujuan ${index + 1}`}
                  onClick={() => deleteObjective(objective.id)}
                  className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700"
                >
                  <Trash2 className="h-3 w-3" />
                  Hapus
                </button>
              </div>
            </div>
            <label className="block">
              <span className="mb-1 block text-[10px] font-semibold text-slate-600">
                Tujuan Pembelajaran
              </span>
              <textarea
                rows={2}
                value={objective.objective}
                onChange={(event) =>
                  updateObjective(objective.id, "objective", event.target.value)
                }
                className={inputClassName}
              />
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[110px_1fr]">
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold text-slate-600">
                  Skor
                </span>
                <input
                  type="text"
                  value={objective.score}
                  onChange={(event) =>
                    updateObjective(objective.id, "score", event.target.value)
                  }
                  className={inputClassName}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold text-slate-600">
                  Deskripsi
                </span>
                <textarea
                  rows={2}
                  value={objective.description}
                  onChange={(event) =>
                    updateObjective(objective.id, "description", event.target.value)
                  }
                  className={inputClassName}
                />
              </label>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-2 border-t border-slate-200 pt-3">
        <h3 className="text-xs font-bold text-slate-800">Catatan / Evaluasi Akhir</h3>
        <textarea
          rows={4}
          value={data.finalEvaluation}
          onChange={(event) => updateField("finalEvaluation", event.target.value)}
          className={inputClassName}
        />
      </section>

      <section className="space-y-2 border-t border-slate-200 pt-3">
        <h3 className="text-xs font-bold text-slate-800">Ketidakhadiran</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            ["Sakit", "sick"],
            ["Ijin / Izin", "permission"],
            ["Tanpa Keterangan", "withoutNotice"],
          ].map(([label, field]) => (
            <label key={field} className="block">
              <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                {label}
              </span>
              <input
                type="text"
                value={data.absences[field] || ""}
                onChange={(event) => updateAbsence(field, event.target.value)}
                className={inputClassName}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-3">
        <h3 className="text-xs font-bold text-slate-800">Tanda Tangan Pasca PKL</h3>
        <div className="grid grid-cols-1 gap-3">
          {[
            {
              title: data.leftSignTitle,
              name: data.leftSignName,
              identityLabel: data.leftIdentityLabel,
              identityNumber: data.leftIdentityNumber,
              signature: data.leftSignature,
              globalSignature: globalSignatures.homeroom,
              overrideEnabled: data.leftSignatureOverrideEnabled,
              titleField: "leftSignTitle",
              nameField: "leftSignName",
              identityLabelField: "leftIdentityLabel",
              identityNumberField: "leftIdentityNumber",
              signatureField: "leftSignature",
              overrideEnabledField: "leftSignatureOverrideEnabled",
              sectionTitle: "Kolom kiri — Guru Pembimbing",
            },
            {
              title: data.rightSignTitle,
              name: data.rightSignName,
              identityLabel: data.rightIdentityLabel,
              identityNumber: data.rightIdentityNumber,
              signature: data.rightSignature,
              globalSignature: globalSignatures.workplace,
              overrideEnabled: data.rightSignatureOverrideEnabled,
              titleField: "rightSignTitle",
              nameField: "rightSignName",
              identityLabelField: "rightIdentityLabel",
              identityNumberField: "rightIdentityNumber",
              signatureField: "rightSignature",
              overrideEnabledField: "rightSignatureOverrideEnabled",
              sectionTitle: "Kolom kanan — Pembimbing Dunia Kerja",
            },
          ].map((signer) => {
            const isOverride =
              signer.overrideEnabled ?? Boolean(signer.signature);
            return (
              <div
                key={signer.titleField}
                className="space-y-2 rounded-lg border border-slate-200 p-2.5"
              >
                <h4 className="text-[11px] font-bold text-slate-700">{signer.sectionTitle}</h4>
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold text-slate-600">
                  Label jabatan
                </span>
                <input
                  type="text"
                  value={signer.title || ""}
                  onChange={(event) => updateField(signer.titleField, event.target.value)}
                  className={inputClassName}
                />
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold text-slate-600">
                    Nama
                  </span>
                  <input
                    type="text"
                    value={signer.name || ""}
                    onChange={(event) => updateField(signer.nameField, event.target.value)}
                    className={inputClassName}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold text-slate-600">
                    Label identitas (PTK/NUP/NIP)
                  </span>
                  <input
                    type="text"
                    value={signer.identityLabel || ""}
                    onChange={(event) =>
                      updateField(signer.identityLabelField, event.target.value)
                    }
                    className={inputClassName}
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold text-slate-600">
                  Nomor identitas
                </span>
                <input
                  type="text"
                  value={signer.identityNumber || ""}
                  onChange={(event) =>
                    updateField(signer.identityNumberField, event.target.value)
                  }
                  className={inputClassName}
                />
              </label>
              <SignaturePad
                label={signer.sectionTitle}
                value={isOverride ? signer.signature || "" : ""}
                onChange={(value) =>
                  onChange({
                    ...data,
                    [signer.signatureField]: value,
                    [signer.overrideEnabledField]: true,
                  })
                }
              />
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="text-slate-500">
                  {isOverride
                    ? "Override khusus siswa aktif."
                    : signer.globalSignature
                    ? "Saat ini memakai TTD global."
                    : "Belum ada TTD global; kolom ini kosong."}
                </span>
                <button
                  type="button"
                  disabled={!isOverride}
                  onClick={() =>
                    onChange({
                      ...data,
                      [signer.signatureField]: "",
                      [signer.overrideEnabledField]: false,
                    })
                  }
                  className="rounded bg-slate-100 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Gunakan TTD global
                </button>
              </div>
              {!isOverride && signer.globalSignature && (
                <div className="flex items-center gap-2 rounded bg-slate-50 p-2">
                  <img
                    src={signer.globalSignature}
                    alt={`TTD global ${signer.sectionTitle}`}
                    className="signature-image"
                  />
                  <span className="text-[10px] text-slate-500">
                    Tanda tangan global yang digunakan pada raport.
                  </span>
                </div>
              )}
              </div>
            );
          })}
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-700">
              Kota &amp; tanggal tanda tangan
            </span>
            <input
              type="text"
              value={data.cityDate || ""}
              onChange={(event) => updateField("cityDate", event.target.value)}
              className={inputClassName}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
