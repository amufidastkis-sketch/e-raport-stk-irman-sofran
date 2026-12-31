export default function SchoolDocumentHeader({ schoolInfo }) {
  return (
    <header className="flex items-center gap-4 border-b-2 border-slate-900 pb-4">
      <img
        src={schoolInfo.logoUrl || "./logo-kop-default.png"}
        alt="Logo STK Irman Sofran"
        className="school-kop-logo"
      />
      <div className="min-w-0 flex-1 text-center">
        <h1 className="text-base font-bold uppercase tracking-wide">
          {schoolInfo.schoolName}
        </h1>
        {schoolInfo.schoolSubName && (
          <p className="text-sm font-bold uppercase">{schoolInfo.schoolSubName}</p>
        )}
        <p className="mt-1 text-[10px] leading-snug">{schoolInfo.address}</p>
      </div>
    </header>
  );
}
