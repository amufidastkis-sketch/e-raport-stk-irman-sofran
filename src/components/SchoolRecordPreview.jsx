import SchoolDocumentHeader from "./SchoolDocumentHeader";

const DOCUMENTS = {
  uts: {
    title: "Laporan Hasil Ujian Tengah Semester",
    heading: "HASIL UJIAN TENGAH SEMESTER",
  },
  uas: {
    title: "Laporan Hasil Ujian Akhir Semester",
    heading: "HASIL UJIAN AKHIR SEMESTER",
  },
  skl: {
    title: "Surat Keterangan Lulus",
    heading: "SURAT KETERANGAN LULUS",
  },
};

export default function SchoolRecordPreview({
  documentType,
  student,
  data,
  schoolInfo,
}) {
  const config = DOCUMENTS[documentType];
  const isSkl = documentType === "skl";

  return (
    <div className="print-only-wrapper flex justify-center">
      <article
        id={`${documentType}-paper`}
        className="document-pdf-paper box-border min-h-[297mm] w-[210mm] border border-slate-800 bg-white p-8 text-slate-900 shadow-lg"
      >
        <SchoolDocumentHeader schoolInfo={schoolInfo} />
        <div className="mt-7 text-center">
          <h2 className="text-lg font-bold uppercase tracking-widest">{config.heading}</h2>
          <p className="mt-2 text-sm">
            {isSkl ? `Nomor: ${data.documentNumber || "........................"}` : data.academicYear || student.academicYear || "-"}
          </p>
          {!isSkl && (
            <p className="text-sm">{data.examPeriod || "Semester"} · Tahun Ajaran</p>
          )}
        </div>

        <dl className="mt-8 grid grid-cols-[10rem_1fr] gap-x-3 gap-y-2 text-sm">
          {[
            ["Nama peserta didik", data.studentName || student.name],
            ["NIS", data.nis || student.nis],
            ["NISN", data.nisn || student.nisn],
            ["Kelas", data.className || student.className],
          ].map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="font-semibold">{label}</dt>
              <dd className="break-words">: {value || "-"}</dd>
            </div>
          ))}
        </dl>

        {isSkl ? (
          <div className="mt-8 space-y-4 text-sm leading-relaxed">
            <p>
              Dengan ini menerangkan bahwa peserta didik tersebut di atas telah
              menyelesaikan seluruh program pendidikan dan dinyatakan:
            </p>
            <p className="text-center text-xl font-bold uppercase tracking-widest">
              {data.graduationStatus || "LULUS"}
            </p>
            <p>{data.note || "Surat keterangan ini dibuat untuk digunakan sebagaimana mestinya."}</p>
          </div>
        ) : (
          <>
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
                {data.items?.length ? (
                  data.items.map((item, index) => (
                    <tr key={item.id || index}>
                      <td className="border border-slate-800 px-2 py-2 text-center">{index + 1}</td>
                      <td className="border border-slate-800 px-3 py-2">{item.subject || "-"}</td>
                      <td className="border border-slate-800 px-2 py-2 text-center">{item.score || "-"}</td>
                      <td className="border border-slate-800 px-2 py-2 text-center">{item.predicate || "-"}</td>
                      <td className="border border-slate-800 px-3 py-2">{item.description || "-"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="border border-slate-800 px-3 py-6 text-center">
                      Belum ada nilai yang diinput.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <section className="mt-7 min-h-24 rounded border border-slate-700 p-3 text-sm">
              <h3 className="font-bold">Catatan</h3>
              <p className="mt-2 whitespace-pre-wrap">{data.note || "-"}</p>
            </section>
          </>
        )}

        <div className="mt-12 flex justify-end text-center text-sm">
          <div className="w-72 px-4">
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
            <p className="font-semibold underline">{schoolInfo.principalName}</p>
            {schoolInfo.principalNip && <p>NIP: {schoolInfo.principalNip}</p>}
          </div>
        </div>
      </article>
    </div>
  );
}
