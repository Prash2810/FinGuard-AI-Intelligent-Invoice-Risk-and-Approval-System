export default function GeminiAI() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-ink">
      <div className="absolute left-0 top-0 flex h-full w-[42vw] flex-col justify-center bg-violet px-[6vw] text-bg">
        <h2 className="text-[4.4vw] font-extrabold leading-[1.02] tracking-tighter">Strictly Advisory Gemini Explanations</h2>
        <div className="mt-[5vh] font-mono text-[1.8vw] font-bold">gemini-3.5-flash-lite</div>
        <p className="mt-[1vh] text-[1.8vw] text-bg/80">Configurable via GEMINI_MODEL · server-side only</p>
      </div>
      <div className="absolute left-[48vw] right-[6vw] top-[10vh] flex flex-col gap-[3vh]">
        <div>
          <div className="text-[1.6vw] font-bold uppercase tracking-[0.12em] text-violet">Trigger</div>
          <div className="mt-[1vh] font-mono text-[1.8vw] font-bold">POST /api/invoices/:id/explain</div>
          <p className="mt-[0.8vh] text-[2vw] text-muted">Never during submit or page load</p>
        </div>
        <div className="border-t border-ink/15 pt-[3vh]">
          <div className="text-[1.6vw] font-bold uppercase tracking-[0.12em] text-violet">Safeguards</div>
          <p className="mt-[1.4vh] text-[2vw] leading-snug">Neutral, evidence-based prompt</p>
          <p className="mt-[1vh] text-[2vw] leading-snug">Zod JSON schema: summary + 2-4 steps</p>
          <p className="mt-[1vh] text-[2vw] leading-snug">PostgreSQL ai_* cache</p>
          <p className="mt-[1vh] text-[2vw] leading-snug">Sanitized 429/503/504/auth logging</p>
          <p className="mt-[1vh] text-[2vw] font-bold leading-snug">Zero mutation of deterministic fields</p>
        </div>
      </div>
    </div>
  );
}
