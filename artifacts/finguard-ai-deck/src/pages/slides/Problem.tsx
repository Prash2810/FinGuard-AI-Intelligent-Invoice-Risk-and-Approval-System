export default function Problem() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-ink">
      <div className="absolute left-[6vw] top-[8vh] w-[52vw]">
        <div className="text-[1.6vw] font-bold uppercase tracking-[0.12em] text-primary">The Problem</div>
        <h2 className="mt-[2vh] text-[5.2vw] font-extrabold leading-[1.02] tracking-tighter [text-wrap:balance]">Manual AP Review Misses High-Risk Anomalies</h2>
        <div className="mt-[6vh] flex flex-col gap-[2.4vh] text-[2.2vw] font-medium">
          <div className="border-t border-ink/15 pt-[1.6vh]">Duplicate invoice numbers</div>
          <div className="border-t border-ink/15 pt-[1.6vh]">PO vendor and amount variances</div>
          <div className="border-t border-ink/15 pt-[1.6vh]">Watchlist vendors slow finance teams</div>
        </div>
      </div>
      <div className="absolute right-0 top-0 flex h-full w-[36vw] flex-col justify-center bg-primary px-[4vw] text-bg">
        <div className="text-[1.6vw] font-bold uppercase tracking-[0.12em] text-bg/70">The Answer</div>
        <p className="mt-[3vh] text-[3vw] font-bold leading-[1.15] tracking-tight [text-wrap:pretty]">Transparent, auditable deterministic scoring</p>
        <p className="mt-[3vh] text-[2.2vw] leading-relaxed text-bg/85">paired with on-demand, plain-English review guidance.</p>
      </div>
    </div>
  );
}
