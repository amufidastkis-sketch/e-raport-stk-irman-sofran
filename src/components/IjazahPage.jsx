import { useMemo } from "react";
import { CURRICULUM_VERSIONS } from "../data/defaultData";
import { isGradeTwelve } from "../utils/calculations";
import IjazahPreview from "./IjazahPreview";
import SignaturePad from "./SignaturePad";

function createDefaultIjazahData(student, schoolInfo) {
  const [issuePlace = "", issueDate = ""] = String(schoolInfo.cityDate || "").split(
    /,\s*/,
    2
  );
  return {
    diplomaNumber: "",
    studentName: student.name || "",
    birthPlace: student.birthPlace || "",
    birthDate: student.birthDate || "",
    nis: student.nis || "",
    nisn: student.nisn || "",
    className: student.className || "",
    program: student.programKeahlian || student.major || "",
    graduationStatus: "LULUS",
    curriculumVersion: schoolInfo.curriculumVersion || "merdeka-2025",
    customCurriculumVersion: schoolInfo.customCurriculumVersion || "",
    grades: [],
    issuePlace,
    issueDate,
  };
}

export default function IjazahPage({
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
  const data = student
    ? {
        ...createDefaultIjazahData(student, schoolInfo),
        ...(student.ijazahData || {}),
      }
    : null;

  const updateData = (field, value) => {
    if (student) {
      onUpdateStudentData(student.id, "ijazahData", { ...data, [field]: value });
    }
  };

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <section className="no-print min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Ijazah Kelas XII</h2>
          <p className="mt-1 text-xs text-slate-500">
            Isian disimpan per siswa; nama dan tanda tangan Kepala Sekolah memakai data global.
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
            Pilih siswa Kelas XII untuk mengisi ijazah.
          </p>
        )}

        {student && (
          <>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Nomor ijazah
                <input
                  value={data.diplomaNumber}
                  onChange={(event) => updateData("diplomaNumber", event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Status kelulusan
                <select
                  value={data.graduationStatus}
                  onChange={(event) => updateData("graduationStatus", event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-normal"
                >
                  <option value="LULUS">Lulus</option>
                  <option value="TIDAK LULUS">Tidak lulus</option>
                  <option value="BELUM DITETAPKAN">Belum ditetapkan</option>
                  <option value="LAINNYA">Lainnya</option>
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                Kurikulum
                <select
                  value={data.curriculumVersion}
                  onChange={(event) => updateData("curriculumVersion", event.target.value)}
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
                      updateData("customCurriculumVersion", event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                  />
                </label>
              )}
              {[
                ["Nama peserta didik", "studentName"],
                ["Tempat lahir", "birthPlace"],
                ["Tanggal lahir", "birthDate"],
                ["NIS", "nis"],
                ["NISN", "nisn"],
                ["Kelas", "className"],
                ["Jurusan / program keahlian", "program"],
                ["Tempat penetapan / terbit", "issuePlace"],
                ["Tanggal penetapan / terbit", "issueDate"],
              ].map(([label, field]) => (
                <label key={field} className="text-xs font-semibold text-slate-700">
                  {label}
                  <input
                    value={data[field] || ""}
                    onChange={(event) => updateData(field, event.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-normal"
                  />
                </label>
              ))}
              <label className="text-xs font-semibold text-slate-700">
                Nama penandatangan (Kepala Sekolah)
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
            <section className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Daftar nilai ijazah</h3>
                  <p className="text-[11px] text-slate-500">Baris dapat diubah, ditambah, atau dihapus.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateData("grades", [
                      ...data.grades,
                      {
                        id: `ijazah-grade-${Date.now()}`,
                        subject: "",
                        score: "",
                        predicate: "",
                        description: "",
                      },
                    ])
                  }
                  className="rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  Tambah baris
                </button>
              </div>
              {data.grades.map((grade, index) => (
                <div key={grade.id} className="grid grid-cols-1 gap-2 rounded border border-slate-200 p-2 sm:grid-cols-2">
                  <input
                    aria-label={`Mata pelajaran ijazah ${index + 1}`}
                    value={grade.subject}
                    onChange={(event) =>
                      updateData(
                        "grades",
                        data.grades.map((item) =>
                          item.id === grade.id
                            ? { ...item, subject: event.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Mata pelajaran"
                    className="rounded border border-slate-300 px-2 py-1.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      aria-label={`Nilai ijazah ${index + 1}`}
                      value={grade.score}
                      onChange={(event) =>
                        updateData(
                          "grades",
                          data.grades.map((item) =>
                            item.id === grade.id
                              ? { ...item, score: event.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Nilai"
                      className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <input
                      aria-label={`Predikat ijazah ${index + 1}`}
                      value={grade.predicate}
                      onChange={(event) =>
                        updateData(
                          "grades",
                          data.grades.map((item) =>
                            item.id === grade.id
                              ? { ...item, predicate: event.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Predikat"
                      className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      aria-label={`Hapus mata pelajaran ijazah ${index + 1}`}
                      onClick={() =>
                        updateData(
                          "grades",
                          data.grades.filter((item) => item.id !== grade.id)
                        )
                      }
                      className="rounded bg-rose-50 px-2 text-xs font-semibold text-rose-700"
                    >
                      Hapus
                    </button>
                  </div>
                  <input
                    aria-label={`Keterangan nilai ijazah ${index + 1}`}
                    value={grade.description}
                    onChange={(event) =>
                      updateData(
                        "grades",
                        data.grades.map((item) =>
                          item.id === grade.id
                            ? { ...item, description: event.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Keterangan"
                    className="rounded border border-slate-300 px-2 py-1.5 text-xs sm:col-span-2"
                  />
                </div>
              ))}
            </section>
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
          Preview Ijazah — halaman depan dan belakang A4
        </div>
        {student && data ? (
          <div id="ijazah-document" className="print-documents">
            <IjazahPreview
              student={student}
              data={data}
              schoolInfo={schoolInfo}
            />
          </div>
        ) : (
          <div className="no-print rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Preview ijazah akan tampil setelah siswa Kelas XII dipilih.
          </div>
        )}
      </section>
    </div>
  );
}
