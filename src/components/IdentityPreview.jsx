const identityFields = [
  ["Nama lengkap", "name"],
  ["NIS", "nis"],
  ["NISN", "nisn"],
  ["Kelas", "className"],
  ["Tahun ajaran", "academicYear"],
  ["Semester", "semester"],
  ["Jenis kelamin", "gender"],
  ["Tempat, tanggal lahir", "birthInfo"],
  ["Agama", "religion"],
  ["Alamat", "address"],
  ["Nama ayah", "fatherName"],
  ["Nama ibu", "motherName"],
  ["Orang tua / wali", "guardianName"],
  ["Nomor telepon wali", "guardianPhone"],
];

export default function IdentityPreview({ student, schoolInfo }) {
  const birthInfo = [student?.birthPlace, student?.birthDate].filter(Boolean).join(", ");
  const values = {
    ...(student || {}),
    birthInfo,
  };

  return (
    <div className="print-only-wrapper flex justify-center">
      <article
        id="identity-paper"
        className="document-pdf-paper identity-paper bg-white text-slate-900 border border-slate-300 shadow-lg p-8"
      >
        <header className="flex items-center gap-4 border-b-2 border-slate-900 pb-4">
          <img
            src={schoolInfo.logoUrl || "./logo-kop-default.png"}
            alt="Logo sekolah"
            className="school-kop-logo"
          />
          <div className="flex-1 text-center">
            <h1 className="text-sm font-bold uppercase tracking-wide">{schoolInfo.schoolName}</h1>
            <p className="text-xs font-bold uppercase">{schoolInfo.schoolSubName}</p>
            <p className="mt-1 text-[10px] leading-snug">{schoolInfo.address}</p>
          </div>
        </header>

        <div className="mt-7 text-center">
          <h2 className="text-base font-bold uppercase tracking-widest">Lembar Identitas Siswa</h2>
          <p className="mt-1 text-[11px] text-slate-600">Tahun Ajaran {student?.academicYear || "-"}</p>
        </div>

        <div className="mt-7 grid grid-cols-[1fr_34mm] gap-5">
          <table className="w-full border-collapse text-[11px]">
            <tbody>
              {identityFields.map(([label, key]) => (
                <tr key={key}>
                  <th className="w-[42%] border border-slate-700 bg-[#e8e3cf] px-2.5 py-2 text-left font-semibold">{label}</th>
                  <td className="border border-slate-700 px-2.5 py-2">{values[key] || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex h-[45mm] items-center justify-center overflow-hidden border border-slate-700 bg-slate-50 text-center text-[10px] text-slate-500">
            {student?.photoUrl ? (
              <img src={student.photoUrl} alt={`Foto ${student.name || "siswa"}`} className="h-full w-full object-cover" />
            ) : (
              <span>FOTO<br />3 × 4</span>
            )}
          </div>
        </div>

        <div className="mt-6 border border-slate-700 p-3 text-[10px] leading-relaxed">
          <p className="font-bold uppercase">Pernyataan</p>
          <p className="mt-1">
            Data identitas ini dicatat untuk keperluan administrasi pendidikan di {schoolInfo.schoolName} {schoolInfo.schoolSubName}.
          </p>
        </div>

        <div className="mt-10 flex justify-end text-center text-[11px]">
          <div className="w-72 px-4">
            <p>{schoolInfo.cityDate}</p>
            <p className="mt-1 whitespace-pre-line">{schoolInfo.principalTitle}</p>
            <div className="my-2 flex min-h-[84px] items-center justify-center">
              {schoolInfo.principalSignature && (
                <img
                  src={schoolInfo.principalSignature}
                  alt="TTD Kepala Sekolah"
                  className="signature-image h-[100px] w-[220px] max-w-full object-contain mx-auto"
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
