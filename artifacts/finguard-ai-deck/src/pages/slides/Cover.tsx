export default function Cover() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-ink font-body text-bg">
      <div className="absolute right-0 top-0 h-full w-[38vw] bg-primary" />
      <div className="absolute right-[10vw] top-[16vh] h-[52vh] w-[22vw] bg-violet" />
      <div className="absolute right-[18vw] top-[40vh] h-[36vh] w-[16vw] border-[0.3vw] border-bg/80" />
      <div className="absolute left-[6vw] top-[10vh] flex items-center gap-[1vw]">
        <div className="h-[3vw] w-[3vw] bg-primary" />
        <div className="text-[1.6vw] font-bold tracking-[0.12em] uppercase text-bg/70">AP Risk Workspace</div>
      </div>
      <div className="absolute left-[6vw] top-[30vh] w-[54vw]">
        <h1 className="text-[8vw] font-extrabold leading-[0.95] tracking-tighter">FinGuard AI</h1>
        <p className="mt-[3vh] text-[2.8vw] font-medium leading-tight text-bg/80 [text-wrap:balance]">Intelligent Invoice Risk & Approval System</p>
      </div>
      <div className="absolute left-[6vw] bottom-[10vh] border border-bg/25 px-[1.6vw] py-[1.4vh] font-mono text-[1.5vw] font-medium text-bg/80">Stage 3 Build · PostgreSQL + Deterministic Rules + Advisory Gemini AI</div>
    </div>
  );
}
