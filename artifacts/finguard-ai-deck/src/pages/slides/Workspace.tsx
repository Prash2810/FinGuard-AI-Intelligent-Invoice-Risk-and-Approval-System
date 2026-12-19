export default function Workspace() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-ink">
      <h2 className="absolute left-[6vw] top-[8vh] w-[60vw] text-[4vw] font-extrabold leading-[1.05] tracking-tighter">Four Purpose-Built AP Workspace Views</h2>
      <div className="absolute left-[6vw] right-[6vw] top-[40vh] grid grid-cols-4 gap-[2.4vw]">
        <div className="border-t-[0.4vw] border-primary pt-[3vh]">
          <div className="text-[2.6vw] font-bold leading-tight">Overview</div>
          <p className="mt-[2vh] text-[2vw] leading-snug text-muted">Live KPIs, risk distribution, Recent Invoices inspector</p>
        </div>
        <div className="border-t-[0.4vw] border-primary pt-[3vh]">
          <div className="text-[2.6vw] font-bold leading-tight">Submit Invoice</div>
          <p className="mt-[2vh] text-[2vw] leading-snug text-muted">Validated intake, PO lookup, instant evaluation</p>
        </div>
        <div className="border-t-[0.4vw] border-primary pt-[3vh]">
          <div className="text-[2.6vw] font-bold leading-tight">Invoice Register</div>
          <p className="mt-[2vh] text-[2vw] leading-snug text-muted">Server search, risk/status filters, sortable ledger</p>
        </div>
        <div className="border-t-[0.4vw] border-violet pt-[3vh]">
          <div className="text-[2.6vw] font-bold leading-tight">Admin Dashboard</div>
          <p className="mt-[2vh] text-[2vw] leading-snug text-muted">Read-only active rules plus future governance</p>
        </div>
      </div>
    </div>
  );
}
