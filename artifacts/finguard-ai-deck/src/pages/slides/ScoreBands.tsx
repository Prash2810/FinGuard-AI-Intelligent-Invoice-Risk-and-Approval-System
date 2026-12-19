export default function ScoreBands() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-ink">
      <h2 className="absolute left-[6vw] top-[8vh] w-[70vw] text-[4vw] font-extrabold leading-[1.05] tracking-tighter">Clamped 0-100 Score Bands Drive Advisory Routing</h2>
      <div className="absolute left-[6vw] right-[6vw] top-[34vh] grid grid-cols-3 gap-[2vw]">
        <div className="bg-low px-[2vw] py-[3vh] text-ink">
          <div className="font-mono text-[4.5vw] font-bold leading-none">0-34</div>
          <div className="mt-[2vh] text-[2.4vw] font-bold">Low Risk</div>
          <p className="mt-[1vh] text-[2vw]">Standard Approval</p>
          <p className="mt-[1vh] font-mono text-[1.5vw] font-medium">Pending Approval</p>
        </div>
        <div className="bg-med px-[2vw] py-[3vh] text-ink">
          <div className="font-mono text-[4.5vw] font-bold leading-none">35-69</div>
          <div className="mt-[2vh] text-[2.4vw] font-bold">Medium Risk</div>
          <p className="mt-[1vh] text-[2vw]">Manager Review</p>
          <p className="mt-[1vh] font-mono text-[1.5vw] font-medium">Pending Approval</p>
        </div>
        <div className="bg-high px-[2vw] py-[3vh] text-bg">
          <div className="font-mono text-[4.5vw] font-bold leading-none">70-100</div>
          <div className="mt-[2vh] text-[2.4vw] font-bold">High Risk</div>
          <p className="mt-[1vh] text-[2vw]">Escalate & Hold</p>
          <p className="mt-[1vh] font-mono text-[1.5vw] font-medium">Flagged</p>
        </div>
      </div>
      <p className="absolute left-[6vw] top-[78vh] text-[2.2vw] font-bold">Recommendations never auto-approve or auto-reject invoices.</p>
    </div>
  );
}
