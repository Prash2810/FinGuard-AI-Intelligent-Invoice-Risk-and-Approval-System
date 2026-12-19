export default function Verification() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-ink">
      <h2 className="absolute left-[6vw] top-[8vh] text-[4vw] font-extrabold tracking-tighter">Verified Quality and Autoscale Readiness</h2>
      <div className="absolute left-[6vw] top-[28vh] w-[44vw]">
        <div className="text-[13vw] font-extrabold leading-[0.9] tracking-tighter text-primary">44<span className="text-ink/25">/44</span></div>
        <p className="mt-[3vh] text-[2.4vw] font-bold">Automated quota-free tests passing</p>
        <p className="mt-[1vh] font-mono text-[1.6vw] font-medium text-muted">11 suites</p>
      </div>
      <div className="absolute left-[56vw] right-[6vw] top-[30vh] flex flex-col gap-[3vh]">
        <div className="border-t border-ink/15 pt-[2vh]">
          <div className="text-[2.2vw] font-bold">Clean production build</div>
          <div className="mt-[0.8vh] font-mono text-[1.6vw] text-muted">tsc -b && vite build</div>
        </div>
        <div className="border-t border-ink/15 pt-[2vh]">
          <div className="text-[2.2vw] font-bold">Encrypted Replit Secrets</div>
          <div className="mt-[0.8vh] font-mono text-[1.6vw] text-muted">GEMINI_API_KEY · DATABASE_URL</div>
        </div>
        <div className="border-t border-ink/15 pt-[2vh]">
          <div className="text-[2.2vw] font-bold">Autoscale deployment</div>
          <div className="mt-[0.8vh] font-mono text-[1.6vw] text-muted">build + start · zero startup DDL</div>
        </div>
      </div>
    </div>
  );
}
