import SchoolDocumentHeader from "./SchoolDocumentHeader";
import { CURRICULUM_VERSIONS } from "../data/defaultData";

export default function IjazahPreview({ student, data, schoolInfo }) {
  const placeDate = [data.issuePlace, data.issueDate].filter(Boolean).join(", ");
  const curriculum =
    data.curriculumVersion === "custom"
      ? data.customCurriculumVersion || "Kurikulum disesuaikan"
      : CURRICULUM_VERSIONS.find(
          (version) => version.id === data.curriculumVersion
        )?.label || data.curriculumVersion;
  const paperClass =
    "document-pdf-paper box-border min-h-[297mm] w-[210mm] border-4 border-double border-slate-800 bg-white p-8 text-slate-900 shadow-lg";

  return (
    <div className="print-only-wrapper flex flex-col items-center gap-5">
      <article
        id="ijazah-front-paper"
        className={paperClass}
      >
        <SchoolDocumentHeader schoolInfo={schoolInfo} />
        <div className="mt-5 border-2 border-double border-slate-700 p-2 text-center text-xs font-semibold uppercase tracking-widest">
          Dokumen Kelulusan
        </div>
        <div className="mt-7 text-center">
          <h2 className="text-2xl font-bold uppercase tracking-[0.3em]">Ijazah</h2>
          <p className="mt-2 text-sm font-semibold uppercase">
            Nomor: {data.diplomaNumber || "................................"}
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-2xl text-center text-base leading-relaxed">
          <p>Dengan ini menyatakan bahwa:</p>
          <p className="mt-4 text-xl font-bold uppercase underline underline-offset-4">
            {data.studentName || student.name || "-"}
          </p>
          <dl className="mx-auto mt-5 grid max-w-xl grid-cols-[12rem_1fr] gap-x-3 gap-y-1.5 text-left text-sm">
            {[
              ["Tempat, tanggal lahir", [data.birthPlace, data.birthDate].filter(Boolean).join(", ")],
              ["NIS", data.nis],
              ["NISN", data.nisn],
              ["Kelas", data.className],
              ["Program / Jurusan", data.program],
            ].map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="font-semibold">{label}</dt>
                <dd className="break-words">: {value || "-"}</dd>
              </div>
            ))}
            <div className="contents">
              <dt className="font-semibold">Kurikulum</dt>
              <dd className="break-words">: {curriculum}</dd>
            </div>
          </dl>
          <p className="mt-6">
            telah menyelesaikan pendidikan dan dinyatakan
          </p>
          <p className="mt-2 text-2xl font-bold uppercase tracking-widest">
            {data.graduationStatus || "LULUS"}
          </p>
        </div>

        <div className="mt-8 flex justify-end text-center text-sm">
          <div className="w-72 px-4">
            <p>{placeDate || schoolInfo.cityDate}</p>
            <p className="mt-1 whitespace-pre-line">{schoolInfo.principalTitle}</p>
            <div className="my-2 flex min-h-[84px] items-center justify-center">
              {schoolInfo.principalSignature && (
                <img
                  src={schoolInfo.principalSignature}
                  alt="TTD Kepala Sekolah"
                  className="signature-image mx-auto h-[100px] w-[220px] max-w-full object-contain"
                />
              )}
            </div>
            <p className="font-semibold underline">{schoolInfo.principalName}</p>
            {schoolInfo.principalNip && <p>NIP: {schoolInfo.principalNip}</p>}
            {schoolInfo.principalNuptk && <p>NUPTK: {schoolInfo.principalNuptk}</p>}
          </div>
        </div>
      </article>
      <article
        id="ijazah-back-paper"
        className={`${paperClass} page-break-before`}
        style={{ breakBefore: "page", pageBreakBefore: "always" }}
      >
        <SchoolDocumentHeader schoolInfo={schoolInfo} />
        <div className="mt-8 text-center">
          <h2 className="text-xl font-bold uppercase tracking-widest">
            Daftar Nilai Ijazah
          </h2>
          <p className="mt-2 text-sm font-semibold">
            {data.studentName || student.name || "-"}
          </p>
          <p className="text-xs">
            {data.className || student.className || "-"} · NISN {data.nisn || "-"}
          </p>
        </div>
        <table className="mt-8 w-full border-collapse border border-slate-800 text-sm">
          <thead>
            <tr className="bg-[#e8e3cf]">
              <th className="w-12 border border-slate-800 px-2 py-2 text-center">No.</th>
              <th className="border border-slate-800 px-3 py-2 text-left">Mata Pelajaran</th>
              <th className="w-24 border border-slate-800 px-2 py-2 text-center">Nilai</th>
              <th className="w-28 border border-slate-800 px-2 py-2 text-center">Predikat</th>
              <th className="w-1/3 border border-slate-800 px-3 py-2 text-left">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {data.grades?.length ? (
              data.grades.map((grade, index) => (
                <tr key={grade.id || index}>
                  <td className="border border-slate-800 px-2 py-2 text-center">{index + 1}</td>
                  <td className="border border-slate-800 px-3 py-2">{grade.subject || "-"}</td>
                  <td className="border border-slate-800 px-2 py-2 text-center">{grade.score || "-"}</td>
                  <td className="border border-slate-800 px-2 py-2 text-center">{grade.predicate || "-"}</td>
                  <td className="border border-slate-800 px-3 py-2">{grade.description || "-"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="border border-slate-800 px-3 py-6 text-center">
                  Daftar nilai belum diisi.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="mt-8 flex justify-end text-center text-sm">
          <div className="w-72 px-4">
            <p>{placeDate || schoolInfo.cityDate}</p>
            <p className="mt-1 whitespace-pre-line">{schoolInfo.principalTitle}</p>
            <div className="my-2 flex min-h-[84px] items-center justify-center">
              {schoolInfo.principalSignature && (
                <img
                  src={schoolInfo.principalSignature}
                  alt="TTD Kepala Sekolah"
                  className="signature-image mx-auto h-[100px] w-[220px] max-w-full object-contain"
                />
              )}
            </div>
            <p className="font-semibold underline">{schoolInfo.principalName}</p>
            {schoolInfo.principalNip && <p>NIP: {schoolInfo.principalNip}</p>}
          </div>
        </div>
      </article>
    </div>
  );
}
