export default function Roadmap() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-ink font-body text-bg">
      <div className="absolute right-0 top-0 h-[2vh] w-[38vw] bg-primary" />
      <div className="absolute right-[38vw] top-0 h-[2vh] w-[22vw] bg-violet" />
      <h2 className="absolute left-[6vw] top-[10vh] w-[70vw] text-[4.6vw] font-extrabold leading-[1.02] tracking-tighter">Implemented Scope and Next-Stage Roadmap</h2>
      <div className="absolute left-[6vw] right-[6vw] top-[40vh] grid grid-cols-2 gap-[4vw]">
        <div className="bg-primary px-[2.4vw] py-[4vh]">
          <div className="text-[1.6vw] font-bold uppercase tracking-[0.12em] text-bg/75">Live Today · Stage 3</div>
          <p className="mt-[2vh] text-[2.2vw] leading-snug">PostgreSQL persistence</p>
          <p className="mt-[1vh] text-[2.2vw] leading-snug">Deterministic risk engine</p>
          <p className="mt-[1vh] text-[2.2vw] leading-snug">Cached Gemini advisory explanations</p>
        </div>
        <div className="border border-bg/25 px-[2.4vw] py-[4vh]">
          <div className="text-[1.6vw] font-bold uppercase tracking-[0.12em] text-bg/60">Planned · Not Yet Enforced</div>
          <p className="mt-[2vh] text-[2.2vw] leading-snug text-bg/85">Auth & RBAC: Analyst, FM, Controller</p>
          <p className="mt-[1vh] text-[2.2vw] leading-snug text-bg/85">Approve/reject with audit trail</p>
          <p className="mt-[1vh] text-[2.2vw] leading-snug text-bg/85">Cumulative multi-invoice PO spend</p>
        </div>
      </div>
    </div>
  );
}
