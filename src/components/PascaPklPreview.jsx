import React from "react";

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function Information({ label, value }) {
  return (
    <div className="grid grid-cols-[36mm_1fr] gap-1">
      <span className="font-semibold">{label}</span>
      <span className="break-words">: {value || "-"}</span>
    </div>
  );
}

function Signer({ title, name, identityLabel, identityNumber, signature, cityDate }) {
  return (
    <div className="flex min-h-[50mm] flex-col items-center px-3 text-center">
      {cityDate ? <p>{cityDate}</p> : <div className="h-[1.25em]" />}
      <p className="mt-1 font-semibold">{title || "-"}</p>
      <div className="my-1 flex h-[27mm] w-full items-center justify-center">
        {signature ? (
          <img
            src={signature}
            alt={`Tanda tangan ${title || "pembimbing"}`}
            className="signature-image h-[100px] w-[220px] max-w-full object-contain"
          />
        ) : (
          <div className="h-[100px] w-[220px] max-w-full" aria-hidden="true" />
        )}
      </div>
      <p className="font-semibold underline">{name || " "}</p>
      {identityNumber && (
        <p>
          {identityLabel || "Nomor Identitas"}: {identityNumber}
        </p>
      )}
    </div>
  );
}

export default function PascaPklPreview({ data, schoolInfo }) {
  return (
    <div className="print-only-wrapper flex justify-center">
      <article
        id="pasca-pkl-paper"
        className="pasca-pkl-paper bg-white text-slate-900 border border-slate-300 shadow-lg p-7"
      >
        <header className="flex items-center gap-4 border-b-2 border-slate-900 pb-3">
          <img
            src={schoolInfo.logoUrl || "./logo-kop-default.png"}
            alt="Logo STK Irman Sofran"
            className="h-16 w-16 shrink-0 object-contain"
          />
          <div className="flex-1 text-center">
            <h1 className="text-sm font-bold uppercase tracking-wide">
              {schoolInfo.schoolName}
            </h1>
            {schoolInfo.schoolSubName && (
              <p className="text-xs font-bold uppercase">{schoolInfo.schoolSubName}</p>
            )}
            <p className="mt-0.5 text-[10px] leading-snug">{schoolInfo.address}</p>
          </div>
        </header>

        <div className="my-4 text-center">
          <h2 className="text-sm font-bold uppercase tracking-wider">
            Laporan Hasil Praktik Kerja Lapangan
          </h2>
          <p className="mt-0.5 text-xs font-semibold uppercase">Pasca PKL</p>
          <p className="mt-1 text-[11px]">Tahun Pelajaran {data.academicYear || "-"}</p>
        </div>

        <section className="mb-4 grid grid-cols-2 gap-x-6 gap-y-1 border border-slate-800 p-3 text-[10.5px]">
          <Information label="Nama Peserta Didik" value={data.studentName} />
          <Information label="Kelas" value={data.className} />
          <Information label="NIS" value={data.nis} />
          <Information label="NISN" value={data.nisn} />
          <Information label="Program Keahlian" value={data.programKeahlian} />
          <Information label="Konsentrasi Keahlian" value={data.concentrationKeahlian} />
          <Information label="Tempat PKL" value={data.pklPlace} />
          <Information label="Nama Instruktur" value={data.instructorName} />
          <Information label="Tanggal PKL Mulai" value={formatDate(data.pklStartDate)} />
          <Information label="Tanggal PKL Selesai" value={formatDate(data.pklEndDate)} />
          <Information label="Nama Pembimbing" value={data.advisorName} />
        </section>

        <section className="mb-4">
          <h3 className="mb-1.5 text-center text-xs font-bold uppercase">
            Tujuan Pembelajaran
          </h3>
          <table className="w-full border-collapse border border-slate-800 text-[10px]">
            <thead>
              <tr className="bg-[#e8e3cf] font-bold">
                <th className="w-9 border border-slate-800 px-1.5 py-1.5 text-center">No</th>
                <th className="border border-slate-800 px-2 py-1.5 text-left">
                  Tujuan Pembelajaran
                </th>
                <th className="w-16 border border-slate-800 px-1.5 py-1.5 text-center">Skor</th>
                <th className="w-[38%] border border-slate-800 px-2 py-1.5 text-left">
                  Deskripsi
                </th>
              </tr>
            </thead>
            <tbody>
              {data.objectives.length ? (
                data.objectives.map((objective, index) => (
                  <tr key={objective.id} className="break-inside-avoid">
                    <td className="border border-slate-800 px-1.5 py-1.5 text-center">
                      {index + 1}
                    </td>
                    <td className="whitespace-pre-wrap border border-slate-800 px-2 py-1.5">
                      {objective.objective || "-"}
                    </td>
                    <td className="whitespace-pre-wrap border border-slate-800 px-1.5 py-1.5 text-center">
                      {objective.score || "-"}
                    </td>
                    <td className="whitespace-pre-wrap border border-slate-800 px-2 py-1.5">
                      {objective.description || "-"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="border border-slate-800 px-2 py-3 text-center">
                    Belum ada tujuan pembelajaran.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="mb-4 break-inside-avoid border border-slate-800 p-2.5">
          <h3 className="mb-1 text-[10px] font-bold uppercase">Catatan / Evaluasi Akhir</h3>
          <p className="min-h-10 whitespace-pre-wrap text-[10.5px] leading-relaxed">
            {data.finalEvaluation || "-"}
          </p>
        </section>

        <section className="mb-3 break-inside-avoid">
          <h3 className="mb-1.5 text-center text-[10px] font-bold uppercase">
            Ketidakhadiran
          </h3>
          <table className="w-full border-collapse border border-slate-800 text-[10px]">
            <thead>
              <tr className="bg-[#e8e3cf] font-bold">
                <th className="border border-slate-800 px-2 py-1.5 text-left">Keterangan</th>
                <th className="w-36 border border-slate-800 px-2 py-1.5 text-center">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Sakit", data.absences.sick],
                ["Ijin / Izin", data.absences.permission],
                ["Tanpa Keterangan", data.absences.withoutNotice],
              ].map(([label, amount]) => (
                <tr key={label}>
                  <td className="border border-slate-800 px-2 py-1.5">{label}</td>
                  <td className="border border-slate-800 px-2 py-1.5 text-center">
                    {amount || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-2 grid grid-cols-2 gap-6 text-[10px]">
          <Signer
            title={data.leftSignTitle}
            name={data.leftSignName}
            identityLabel={data.leftIdentityLabel}
            identityNumber={data.leftIdentityNumber}
            signature={data.leftSignature}
          />
          <Signer
            title={data.rightSignTitle}
            name={data.rightSignName}
            identityLabel={data.rightIdentityLabel}
            identityNumber={data.rightIdentityNumber}
            signature={data.rightSignature}
            cityDate={data.cityDate}
          />
        </section>
      </article>
    </div>
  );
}
