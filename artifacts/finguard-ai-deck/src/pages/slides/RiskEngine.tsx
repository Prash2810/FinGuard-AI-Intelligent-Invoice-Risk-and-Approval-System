export default function RiskEngine() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-ink">
      <h2 className="absolute left-[6vw] top-[8vh] text-[4vw] font-extrabold tracking-tighter">Transparent Deterministic Risk Scoring</h2>
      <div className="absolute left-[6vw] right-[6vw] top-[26vh] flex flex-col">
        <div className="grid grid-cols-12 items-baseline gap-[2vw] border-t border-ink/15 py-[2.4vh]">
          <div className="col-span-3 text-[2.2vw] font-bold">Duplicate</div>
          <div className="col-span-9 text-[2vw]"><span className="font-mono font-bold text-high">+45</span> · score floor 70 → High Risk</div>
        </div>
        <div className="grid grid-cols-12 items-baseline gap-[2vw] border-t border-ink/15 py-[2.4vh]">
          <div className="col-span-3 text-[2.2vw] font-bold">PO checks</div>
          <div className="col-span-9 text-[2vw]">No PO <span className="font-mono font-bold text-primary">+20</span> · Not found <span className="font-mono font-bold text-primary">+12</span> · Vendor mismatch <span className="font-mono font-bold text-primary">+25</span> · Over 5-15% <span className="font-mono font-bold text-primary">+20</span> · Over 15% <span className="font-mono font-bold text-primary">+30</span></div>
        </div>
        <div className="grid grid-cols-12 items-baseline gap-[2vw] border-t border-ink/15 py-[2.4vh]">
          <div className="col-span-3 text-[2.2vw] font-bold">Vendor</div>
          <div className="col-span-9 text-[2vw]">Verified <span className="font-mono font-bold text-primary">0</span> · New <span className="font-mono font-bold text-primary">+15</span> · Under Review <span className="font-mono font-bold text-primary">+20</span> · Watchlist <span className="font-mono font-bold text-primary">+35</span></div>
        </div>
        <div className="grid grid-cols-12 items-baseline gap-[2vw] border-t border-ink/15 py-[2.4vh]">
          <div className="col-span-3 text-[2.2vw] font-bold">Amount</div>
          <div className="col-span-9 text-[2vw]">$25k <span className="font-mono font-bold text-primary">+8</span> · $50k <span className="font-mono font-bold text-primary">+15</span> · $100k <span className="font-mono font-bold text-primary">+25</span></div>
        </div>
        <div className="grid grid-cols-12 items-baseline gap-[2vw] border-y border-ink/15 py-[2.4vh]">
          <div className="col-span-3 text-[2.2vw] font-bold">Dates</div>
          <div className="col-span-9 text-[2vw]">0-7d window <span className="font-mono font-bold text-primary">+12</span> · Overdue <span className="font-mono font-bold text-primary">+10</span> · Future &gt;3d <span className="font-mono font-bold text-primary">+10</span></div>
        </div>
      </div>
    </div>
  );
}
