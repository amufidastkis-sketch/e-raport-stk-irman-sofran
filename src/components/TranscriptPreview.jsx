import SchoolDocumentHeader from "./SchoolDocumentHeader";
import { CURRICULUM_VERSIONS } from "../data/defaultData";

export default function TranscriptPreview({ student, data, schoolInfo }) {
  const curriculum =
    data.curriculumVersion === "custom"
      ? data.customCurriculumVersion || "Kurikulum disesuaikan"
      : CURRICULUM_VERSIONS.find(
          (version) => version.id === data.curriculumVersion
        )?.label || data.curriculumVersion;

  return (
    <article
      id="transcript-paper"
      className="document-pdf-paper box-border min-h-[297mm] w-[210mm] border-4 border-double border-slate-800 bg-white p-8 text-slate-900 shadow-lg"
    >
      <SchoolDocumentHeader schoolInfo={schoolInfo} />
      <div className="mt-8 border-y-2 border-slate-700 py-4 text-center">
        <h2 className="text-xl font-bold uppercase tracking-[0.2em]">
          Transkrip Nilai
        </h2>
        <p className="mt-2 text-sm font-semibold">
          Nomor: {data.documentNumber || "................................"}
        </p>
      </div>

      <dl className="mt-7 grid grid-cols-[10rem_1fr] gap-x-3 gap-y-2 text-sm">
        {[
          ["Nama peserta didik", data.studentName || student.name],
          ["Tempat, tanggal lahir", [data.birthPlace, data.birthDate].filter(Boolean).join(", ")],
          ["NIS / NISN", [data.nis || student.nis, data.nisn || student.nisn].filter(Boolean).join(" / ")],
          ["Kelas", data.className || student.className],
          ["Jurusan / program", data.program],
          ["Kurikulum", curriculum],
        ].map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-semibold">{label}</dt>
            <dd className="break-words">: {value || "-"}</dd>
          </div>
        ))}
      </dl>

      <table className="mt-8 w-full table-fixed border-collapse border border-slate-800 text-xs">
        <thead>
          <tr className="bg-[#e8e3cf]">
            <th className="w-9 border border-slate-800 px-1.5 py-2 text-center">No.</th>
            <th className="w-24 border border-slate-800 px-1.5 py-2 text-center">Tahun / Semester</th>
            <th className="border border-slate-800 px-2 py-2 text-left">Mata Pelajaran</th>
            <th className="w-14 border border-slate-800 px-1.5 py-2 text-center">Nilai</th>
            <th className="w-20 border border-slate-800 px-1.5 py-2 text-center">Predikat</th>
            <th className="w-1/4 border border-slate-800 px-2 py-2 text-left">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          {data.items?.length ? (
            data.items.map((item, index) => (
              <tr key={item.id || index} className="break-inside-avoid">
                <td className="border border-slate-800 px-1.5 py-2 text-center">{index + 1}</td>
                <td className="break-words border border-slate-800 px-1.5 py-2 text-center">
                  {[item.academicYear, item.semester].filter(Boolean).join(" · ") || "-"}
                </td>
                <td className="break-words border border-slate-800 px-2 py-2">
                  {item.subject || "-"}
                </td>
                <td className="break-words border border-slate-800 px-1.5 py-2 text-center">
                  {item.score || "-"}
                </td>
                <td className="break-words border border-slate-800 px-1.5 py-2 text-center">
                  {item.predicate || "-"}
                </td>
                <td className="break-words border border-slate-800 px-2 py-2">
                  {item.description || "-"}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="border border-slate-800 px-3 py-6 text-center">
                Daftar nilai transkrip belum diisi.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <section className="mt-7 min-h-24 rounded border border-slate-700 p-3 text-sm">
        <h3 className="font-bold">Catatan</h3>
        <p className="mt-2 whitespace-pre-wrap">{data.note || "-"}</p>
      </section>

      <div className="mt-10 flex justify-end text-center text-sm">
        <div className="w-72 max-w-full px-4">
          <p>{data.cityDate || schoolInfo.cityDate}</p>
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
          <p className="break-words font-semibold underline">{schoolInfo.principalName}</p>
          {schoolInfo.principalNip && <p>NIP: {schoolInfo.principalNip}</p>}
          {schoolInfo.principalNuptk && <p>NUPTK: {schoolInfo.principalNuptk}</p>}
        </div>
      </div>
    </article>
  );
}
