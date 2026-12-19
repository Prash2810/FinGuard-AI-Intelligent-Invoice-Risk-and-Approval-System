export default function Architecture() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-ink">
      <h2 className="absolute left-[6vw] top-[8vh] text-[4vw] font-extrabold tracking-tighter">Three-Stage Full-Stack Architecture</h2>
      <div className="absolute left-[6vw] right-[6vw] top-[30vh] flex h-[54vh] items-stretch gap-[1.6vw]">
        <div className="flex flex-1 flex-col bg-bg px-[2vw] py-[3vh] shadow-[0_0.4vw_2vw_rgba(15,23,42,0.08)] ring-1 ring-ink/10">
          <div className="font-mono text-[6vw] font-bold leading-none text-primary/25">1</div>
          <div className="mt-[2vh] text-[2.4vw] font-bold">Workspace</div>
          <p className="mt-[1.6vh] text-[2vw] leading-snug text-muted">React 19, TypeScript, Vite 6, Tailwind CSS 4</p>
        </div>
        <div className="flex items-center text-[3vw] font-bold text-primary">→</div>
        <div className="flex flex-1 flex-col bg-primary px-[2vw] py-[3vh] text-bg">
          <div className="font-mono text-[6vw] font-bold leading-none text-bg/30">2</div>
          <div className="mt-[2vh] text-[2.4vw] font-bold">Rules API</div>
          <p className="mt-[1.6vh] text-[2vw] leading-snug text-bg/85">Express 5, Zod 4, PostgreSQL, pure deterministic risk engine</p>
        </div>
        <div className="flex items-center text-[3vw] font-bold text-violet">→</div>
        <div className="flex flex-1 flex-col bg-violet px-[2vw] py-[3vh] text-bg">
          <div className="font-mono text-[6vw] font-bold leading-none text-bg/30">3</div>
          <div className="mt-[2vh] text-[2.4vw] font-bold">Advisory AI</div>
          <p className="mt-[1.6vh] text-[2vw] leading-snug text-bg/85">Server-side @google/genai explanations, cached in PostgreSQL</p>
        </div>
      </div>
    </div>
  );
}
