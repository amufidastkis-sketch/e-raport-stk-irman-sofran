import SchoolDocumentHeader from "./SchoolDocumentHeader";

export default function IjazahPreview({ student, data, schoolInfo }) {
  const placeDate = [data.issuePlace, data.issueDate].filter(Boolean).join(", ");

  return (
    <div className="print-only-wrapper flex justify-center">
      <article
        id="ijazah-paper"
        className="box-border min-h-[297mm] w-[210mm] border-4 border-double border-slate-800 bg-white p-8 text-slate-900 shadow-lg"
      >
        <SchoolDocumentHeader schoolInfo={schoolInfo} />
        <div className="mt-8 text-center">
          <h2 className="text-2xl font-bold uppercase tracking-[0.3em]">Ijazah</h2>
          <p className="mt-2 text-sm font-semibold uppercase">
            Nomor: {data.diplomaNumber || "................................"}
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-2xl text-center text-base leading-relaxed">
          <p>Dengan ini menyatakan bahwa:</p>
          <p className="mt-5 text-xl font-bold uppercase underline underline-offset-4">
            {data.studentName || student.name || "-"}
          </p>
          <dl className="mx-auto mt-6 grid max-w-xl grid-cols-[12rem_1fr] gap-x-3 gap-y-2 text-left text-sm">
            {[
              ["Tempat, tanggal lahir", [data.birthPlace, data.birthDate].filter(Boolean).join(", ")],
              ["NIS", data.nis],
              ["NISN", data.nisn],
              ["Kelas", data.className],
              ["Program / Jurusan", data.program],
            ].map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="font-semibold">{label}</dt>
                <dd>: {value || "-"}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8">
            telah menyelesaikan pendidikan dan dinyatakan
          </p>
          <p className="mt-2 text-2xl font-bold uppercase tracking-widest">
            {data.graduationStatus || "LULUS"}
          </p>
        </div>

        <div className="mt-12 flex justify-end text-center text-sm">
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
    </div>
  );
}
