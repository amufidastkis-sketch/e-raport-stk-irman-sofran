import SchoolDocumentHeader from "./SchoolDocumentHeader";

export default function TkaPreview({ student, report, schoolInfo }) {
  const items = Array.isArray(report?.items) ? report.items : [];

  return (
    <div className="print-only-wrapper flex justify-center">
      <article
        id="tka-paper"
        className="document-pdf-paper box-border min-h-[297mm] w-[210mm] border border-slate-300 bg-white p-8 text-slate-900 shadow-lg"
      >
        <SchoolDocumentHeader schoolInfo={schoolInfo} />
        <div className="mt-7 text-center">
          <h2 className="text-lg font-bold uppercase tracking-widest">
            Laporan Hasil Tes Kemampuan Akademik
          </h2>
          <p className="mt-1 text-sm font-semibold">TAHUN AJARAN {student.academicYear || "-"}</p>
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          {[
            ["Nama Peserta Didik", student.name],
            ["Kelas", student.className],
            ["NIS", student.nis],
            ["NISN", student.nisn],
          ].map(([label, value]) => (
            <div key={label} className="grid grid-cols-[9rem_1fr] gap-2">
              <dt className="font-semibold">{label}</dt>
              <dd>: {value || "-"}</dd>
            </div>
          ))}
        </dl>

        <table className="mt-7 w-full table-fixed border-collapse border border-slate-800 text-sm">
          <thead>
            <tr className="bg-[#e8e3cf]">
              <th className="w-12 border border-slate-800 px-2 py-2 text-center">No.</th>
              <th className="border border-slate-800 px-3 py-2 text-left">
                Mata Pelajaran / Komponen TKA
              </th>
              <th className="w-28 border border-slate-800 px-2 py-2 text-center">
                Nilai / Skor
              </th>
              <th className="w-24 border border-slate-800 px-2 py-2 text-center">
                Predikat
              </th>
              <th className="w-1/3 border border-slate-800 px-3 py-2 text-left">
                Keterangan
              </th>
            </tr>
          </thead>
          <tbody>
            {items.length ? (
              items.map((item, index) => (
                <tr key={item.id || index}>
                  <td className="border border-slate-800 px-2 py-2 text-center">
                    {index + 1}
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {item.subject || "-"}
                  </td>
                  <td className="border border-slate-800 px-2 py-2 text-center">
                    {item.score || "-"}
                  </td>
                  <td className="border border-slate-800 px-2 py-2 text-center">
                    {item.predicate || "-"}
                  </td>
                  <td className="border border-slate-800 px-3 py-2">
                    {item.description || "-"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="border border-slate-800 px-3 py-5 text-center text-slate-500"
                >
                  Belum ada nilai TKA yang diinput.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <section className="mt-6 min-h-24 rounded border border-slate-700 p-3 text-sm">
          <h3 className="font-bold">Catatan</h3>
          <p className="mt-2 whitespace-pre-wrap">{report?.note || "-"}</p>
        </section>

        <div className="tka-signature-block mt-8 flex justify-end text-center text-sm">
          <div className="w-72 px-4">
            <p>{report?.cityDate || schoolInfo.cityDate}</p>
            <p className="mt-1 whitespace-pre-line">{schoolInfo.principalTitle}</p>
            <div className="my-2 flex h-[28mm] items-center justify-center">
              {schoolInfo.principalSignature && (
                <img
                  src={schoolInfo.principalSignature}
                  alt="TTD Kepala Sekolah"
                  className="signature-image tka-signature-image mx-auto max-w-full object-contain"
                />
              )}
            </div>
            <p className="font-semibold underline">{schoolInfo.principalName}</p>
            {schoolInfo.principalNip && <p>NIP: {schoolInfo.principalNip}</p>}
            {schoolInfo.principalNuptk && <p>NUPTK: {schoolInfo.principalNuptk}</p>}
          </div>
        </div>
      </article>
    </div>
  );
}
