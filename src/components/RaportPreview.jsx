import React from "react";
import { RAPORT_TYPES } from "../data/defaultData";
import { isSemesterTwo } from "../utils/calculations";

export default function RaportPreview({
  activeType,
  student,
  summary,
  schoolInfo,
  noteText,
  promotionNoteText,
  weightNoteText,
  useWeights,
  classRank,
  schoolRank,
}) {
  const config = RAPORT_TYPES[activeType];
  if (!config) return null;

  const isTahfidz = activeType === "tahfidz";
  const isDiniyah = activeType === "diniyah";
  const displayStudent = student || { name: "", nisn: "", className: "", semester: "" };
  const showPromotionNote = isSemesterTwo(displayStudent.semester);
  const displayDate = isTahfidz ? schoolInfo.tahfidzDate : schoolInfo.cityDate;

  return (
    <div className="print-only-wrapper flex justify-center">
      <div
        id="raport-paper"
        className="bg-white text-slate-900 border border-slate-300 shadow-lg p-5"
      >
        {/* Kop Sekolah */}
        <div className="flex items-center gap-3 pb-2 border-b-2 border-slate-900">
          <img
            src={schoolInfo.logoUrl || "./logo-kop-default.png"}
            alt="Logo Sekolah"
            className="school-kop-logo"
          />
          <div className="min-w-0 flex-1 text-center">
            <h1 className="text-sm font-bold tracking-wide uppercase text-slate-900">
              {schoolInfo.schoolName}
            </h1>
            {schoolInfo.schoolSubName && (
              <p className="text-xs font-bold tracking-wide uppercase text-slate-800">
                {schoolInfo.schoolSubName}
              </p>
            )}
            <p className="text-[10px] text-slate-700 leading-snug mt-0.5">
              {schoolInfo.address}
            </p>
          </div>
        </div>

        {/* Judul Raport */}
        <div className="text-center mt-2 mb-2">
          <div className="text-sm font-bold tracking-widest uppercase">
            {config.title}
          </div>
          {config.subtitleArabic && (
            <div className="font-arabic text-base font-bold leading-tight text-slate-900">
              {config.subtitleArabic}
            </div>
          )}
          {!config.subtitleArabic && config.subtitle && (
            <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-700 mt-0.5">
              {config.subtitle}
            </div>
          )}
        </div>

        {/* Identitas Siswa */}
        <div className="report-student-details grid grid-cols-2 gap-x-6 text-[11px] mb-2">
          <div className="space-y-0.5">
            <div className="flex">
              <span className="w-16 font-semibold">Nama</span>
              <span className="mr-1.5">:</span>
              <span className="font-semibold flex-1">{displayStudent.name || "-"}</span>
            </div>
            <div className="flex">
              <span className="w-16 font-semibold">NISN</span>
              <span className="mr-1.5">:</span>
              <span>{displayStudent.nisn || "-"}</span>
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="flex">
              <span className="w-24 font-semibold">Kelas</span>
              <span className="mr-1.5">:</span>
              <span>{displayStudent.className || "-"}</span>
            </div>
            {isTahfidz && (
              <div className="flex">
                <span className="w-24 font-semibold">Mata Pelajaran</span>
                <span className="mr-1.5">:</span>
                <span>{displayStudent.tahfidzSubject || config.subjectNameDefault || "Tahfidz Al Qur'an"}</span>
              </div>
            )}
            <div className="flex">
              <span className="w-24 font-semibold">Semester</span>
              <span className="mr-1.5">:</span>
              <span>{displayStudent.semester || "-"}</span>
            </div>
            <div className="flex">
              <span className="w-24 font-semibold">Tahun Ajaran</span>
              <span className="mr-1.5">:</span>
              <span>{displayStudent.academicYear || "-"}</span>
            </div>
          </div>
        </div>

        {/* Tabel Nilai */}
        <table className="report-grade-table w-full border-collapse border border-slate-800 text-[11px]">
          <thead>
            <tr className="bg-[#e8e3cf] text-slate-900 font-bold">
              <th className="border border-slate-800 px-2 py-1 w-9 text-center">No</th>
              <th className="border border-slate-800 px-2.5 py-1 text-left">
                {config.itemLabel}
              </th>
              <th className="border border-slate-800 px-2 py-1 w-14 text-center">KKM</th>
              {useWeights && (
                <th className="border border-slate-800 px-2 py-1 w-14 text-center">Bobot</th>
              )}
              <th className="border border-slate-800 px-2 py-1 w-14 text-center">Nilai</th>
              <th className="border border-slate-800 px-2 py-1 w-32 text-center">Predikat</th>
              <th className="border border-slate-800 px-2 py-1 w-24 text-center">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {summary.rows.map((row) => (
              <tr key={row.id} className="bg-white">
                <td className="border border-slate-800 px-2 py-1 text-center">{row.no}</td>
                <td className="border border-slate-800 px-2.5 py-1 font-semibold uppercase">
                  {row.name}
                </td>
                <td className="border border-slate-800 px-2 py-1 text-center">{row.kkm}</td>
                {useWeights && (
                  <td className="border border-slate-800 px-2 py-1 text-center">{row.weight}%</td>
                )}
                <td className="border border-slate-800 px-2 py-1 text-center font-semibold">
                  {row.score}
                </td>
                <td className="border border-slate-800 px-2 py-1 text-center leading-tight">
                  <span>{row.predicate}</span>
                </td>
                <td className="border border-slate-800 px-2 py-1 text-center italic">
                  {row.status}
                </td>
              </tr>
            ))}

            {/* Baris Jumlah Nilai & Rata-rata */}
            <tr className="bg-slate-50 font-bold">
              <td
                colSpan={useWeights ? 4 : 3}
                className="border border-slate-800 px-2.5 py-1 text-center"
              >
                Jumlah Nilai
              </td>
              <td className="border border-slate-800 px-2 py-1 text-center">
                {summary.totalScore}
              </td>
              <td className="border border-slate-800 px-2 py-1 text-center">
                Rata-rata / Akhir
              </td>
              <td className="border border-slate-800 px-2 py-1.5 text-center">
                {summary.averageScore}
              </td>
            </tr>
            <tr className="bg-white font-semibold">
              <td
                colSpan={useWeights ? 5 : 4}
                className="border border-slate-800 px-2.5 py-1 text-center"
              >
                Predikat / Keterangan Nilai Akhir
              </td>
              <td className="border border-slate-800 px-2 py-1 text-center">
                {summary.finalPredicate}
              </td>
              <td className="border border-slate-800 px-2 py-1 text-center italic">
                {summary.finalStatus}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Ranking Badge jika aktif */}
        {schoolInfo.showRankOnRaport && (classRank || schoolRank) && (
          <div className="mt-2 flex items-center justify-between bg-[#f6f4eb] border border-slate-700 px-3 py-1 text-[10.5px]">
            <span className="font-semibold text-slate-800">Peringkat Akademik ({config.shortLabel}):</span>
            <div className="flex items-center gap-4 font-bold text-slate-900">
              {classRank && <span>Ranking Kelas: #{classRank}</span>}
              {schoolRank && <span>Ranking Sekolah: #{schoolRank}</span>}
            </div>
          </div>
        )}

        {/* Bagian Bawah: Kenaikan Kelas / Keterangan Bobot & Catatan */}
        <div className="mt-3 grid grid-cols-12 gap-3 items-start text-[11px]">
          <div className="col-span-6 space-y-2">
            {showPromotionNote && promotionNoteText && (
              <div className="border border-slate-800 p-1.5 bg-white">
                <div className="font-bold text-[10px] mb-0.5">Keterangan Kenaikan Kelas :</div>
                <div className="font-semibold">{promotionNoteText}</div>
              </div>
            )}
            {useWeights && (
              <div className="border border-slate-800 overflow-hidden">
                <div className="bg-[#e8e3cf] font-bold text-center py-1 border-b border-slate-800 text-[10px]">
                  KETERANGAN BOBOT NILAI
                </div>
                <div className="p-1.5 text-[10px] text-center font-medium">
                  {weightNoteText || config.defaultWeightNote}
                </div>
              </div>
            )}
          </div>

          <div className="col-span-6">
            <div className="border border-slate-800 min-h-[64px] p-1.5 bg-white">
              <div className="font-bold text-[10px] mb-1">
                {useWeights ? "Catatan :" : `${config.defaultNoteLabel} :`}
              </div>
              <p className="text-[10.5px] leading-snug text-slate-800">{noteText || "-"}</p>
            </div>
          </div>
        </div>

        {/* Blok Tanda Tangan */}
        {!isTahfidz ? (
          <div
            className={`report-signature-block mt-3 grid ${
              isDiniyah ? "grid-cols-3 gap-4" : "grid-cols-2 gap-6"
            } text-center text-[11px] leading-tight`}
          >
            {isDiniyah && (
              <div className="report-signature-signer px-2">
                <div className="flex min-h-[2.5em] items-end justify-center">
                  <p>{schoolInfo.parentLabel || "Orang Tua / Wali"}</p>
                </div>
                <div className="my-1 h-[84px]" />
                <p className="parent-signature-line">
                  {".".repeat(Math.max(42, String(schoolInfo.parentPlaceholder || "").replace(/[^.]/g, "").length))}
                </p>
              </div>
            )}
            {isDiniyah && (
              <div className="report-signature-signer px-2">
                <div className="flex min-h-[2.5em] flex-col justify-end">
                  <p>{displayDate}</p>
                  <p className="mt-0.5">{schoolInfo.homeroomTitle}</p>
                </div>
                <div className="my-1 flex h-[84px] items-center justify-center">
                  {schoolInfo.homeroomSignature && (
                    <img
                      src={schoolInfo.homeroomSignature}
                      alt="TTD Wali Kelas"
                      className="signature-image h-[100px] w-[220px] max-w-full object-contain mx-auto"
                    />
                  )}
                </div>
                <p className="font-semibold underline">{schoolInfo.homeroomName}</p>
              </div>
            )}
            <div className="report-signature-signer px-2">
              <div className="flex min-h-[2.5em] flex-col justify-end">
                <p className="font-semibold whitespace-pre-line leading-tight">
                  {schoolInfo.principalTitle}
                </p>
              </div>
              <div className="my-1 flex h-[84px] items-center justify-center">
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
            {!isDiniyah && (
              <div className="report-signature-signer px-2">
                <div className="flex min-h-[2.5em] flex-col justify-end">
                  <p>{displayDate}</p>
                  <p className="mt-0.5">{schoolInfo.homeroomTitle}</p>
                </div>
                <div className="my-1 flex h-[84px] items-center justify-center">
                  {schoolInfo.homeroomSignature && (
                    <img
                      src={schoolInfo.homeroomSignature}
                      alt="TTD Wali Kelas"
                      className="signature-image h-[100px] w-[220px] max-w-full object-contain mx-auto"
                    />
                  )}
                </div>
                <p className="font-semibold underline">{schoolInfo.homeroomName}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="report-signature-block mt-3 flex justify-end text-[11px] leading-tight">
            <div className="report-signature-signer w-60 px-2 text-center">
              <p>{displayDate}</p>
              <p className="font-medium mt-0.5">{schoolInfo.coordinatorTitle}</p>
              <div className="my-1 flex min-h-[84px] items-center justify-center">
                {schoolInfo.coordinatorSignature && (
                  <img
                    src={schoolInfo.coordinatorSignature}
                    alt="TTD Koordinator Tahfidz"
                    className="signature-image h-[100px] w-[220px] max-w-full object-contain mx-auto"
                  />
                )}
              </div>
              <p className="font-semibold underline">{schoolInfo.coordinatorName}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
