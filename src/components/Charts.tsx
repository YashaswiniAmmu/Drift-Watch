import { AlertTriangle } from "lucide-react";
import { C } from "../constants";
import { fmtDate } from "../utils";

export function DayComparisonChart({ todayScore, yesterdayScore }: { todayScore: number | null, yesterdayScore: number | null }) {
  const max = 100;
  const bars = [
    { label: "Yesterday", val: yesterdayScore ?? 0, color: "#8E8E93" },
    { label: "Today", val: todayScore ?? 0, color: "#007AFF" },
  ];
  
  return (
    <div className="w-full">
      <div className="flex items-end gap-4 h-24 mb-3">
        {bars.map((b, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-2">
            <span className="text-[10px] font-black" style={{ color: b.color }}>{b.val}%</span>
            <div 
              className="w-full rounded-t-lg transition-all duration-1000 ease-out opacity-80" 
              style={{ height: `${(b.val / max) * 100}%`, backgroundColor: b.color }} 
            />
          </div>
        ))}
      </div>
      <div className="flex gap-4">
        {bars.map((b, i) => (
          <div key={i} className="flex-1 text-center text-[10px] font-bold text-[#8E8E93] uppercase tracking-widest">
            {b.label}
          </div>
        ))}
      </div>
      {todayScore !== null && yesterdayScore !== null && (
        <div className={`mt-3 text-[10px] font-black text-center uppercase tracking-tighter ${todayScore >= yesterdayScore ? "text-[#34C759]" : "text-[#FF3B30]"}`}>
          {todayScore >= yesterdayScore 
            ? `↑ +${todayScore - yesterdayScore}% improvement` 
            : `↓ ${yesterdayScore - todayScore}% drop from yesterday`}
        </div>
      )}
    </div>
  );
}

export function ScoreTrend({ data }: { data: any[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-[#8E8E93]">
        <div className="text-3xl mb-2">📉</div>
        <div className="text-xs font-bold uppercase tracking-widest">No quiz history yet</div>
      </div>
    );
  }
  
  const last7 = data.slice(-7);
  const max = 100;
  
  return (
    <div className="flex items-end gap-3 h-32 w-full">
      {last7.map((s, i) => (
        <div key={i} title={`${s.testTitle}: ${s.pct}%`} className="flex-1 flex flex-col items-center gap-2 group">
          <div className="relative w-full flex flex-col items-center">
            <span className="text-[9px] font-black text-[#8E8E93] mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {s.pct}%
            </span>
            <div 
              className={`w-full rounded-t-md transition-all duration-700 ease-out opacity-70 group-hover:opacity-100 ${
                s.pct >= 70 ? "bg-[#34C759]" : s.pct >= 40 ? "bg-[#FF9500]" : "bg-[#FF3B30]"
              }`}
              style={{ height: `${(s.pct / max) * 80}px` }} 
            />
          </div>
          <span className="text-[8px] font-bold text-[#48484A] uppercase tracking-tighter whitespace-nowrap">
            {fmtDate(s.date).split(',')[0]}
          </span>
        </div>
      ))}
    </div>
  );
}

export function WeeklyAnalysis({ data }: { data: any[] }) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const chartData = days.map((day, i) => {
    const daySubs = data.filter(s => new Date(s.date).getDay() === i);
    const avg = daySubs.length ? Math.round(daySubs.reduce((a, b) => a + b.pct, 0) / daySubs.length) : 0;
    return { day, avg };
  });

  return (
    <div className="flex items-end gap-3 h-40 w-full">
      {chartData.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
          <div className="relative w-full flex flex-col items-center">
            <span className="text-[9px] font-black text-[#007AFF] mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {d.avg}%
            </span>
            <div 
              className="w-full bg-[#007AFF] rounded-t-md opacity-40 group-hover:opacity-80 transition-all duration-500" 
              style={{ height: `${(d.avg / 100) * 100}px` }} 
            />
          </div>
          <span className="text-[9px] font-bold text-[#8E8E93] uppercase tracking-widest">{d.day}</span>
        </div>
      ))}
    </div>
  );
}

export function NormalVsDrifting({ data }: { data: any[] }) {
  if (!data || data.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-[#8E8E93]">
        <div className="text-3xl mb-2">🔍</div>
        <div className="text-xs font-bold uppercase tracking-widest">Need more data for analysis</div>
      </div>
    );
  }
  
  const threshold = 70;
  const points = data.slice(-12);
  
  return (
    <div className="relative h-64 w-full border-l border-b border-[#232328] mt-8 px-6">
      {/* Grid lines */}
      {[0, 25, 50, 75, 100].map(v => (
        <div key={v} className="absolute left-0 right-0 border-t border-[#232328] opacity-20" style={{ bottom: `${v}%` }}>
          <span className="absolute -left-8 -top-2 text-[10px] font-bold text-[#8E8E93]">{v}%</span>
        </div>
      ))}

      {/* Threshold line */}
      <div 
        className="absolute left-0 right-0 border-t-2 border-dashed border-[#FF3B30] z-10 opacity-30" 
        style={{ bottom: `${threshold}%` }}
      >
        <div className="absolute right-0 -top-6 flex items-center gap-2 bg-[#141417] px-3 py-1 rounded-full border border-[#FF3B30]20">
          <AlertTriangle size={10} className="text-[#FF3B30]" />
          <span className="text-[9px] font-black text-[#FF3B30] uppercase tracking-widest">
            Drift Threshold
          </span>
        </div>
      </div>
      
      <div className="flex items-end justify-between h-full relative">
        {/* Trend line (SVG) */}
        <svg className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" preserveAspectRatio="none">
          <path
            d={`M ${points.map((s, i) => `${(i / (points.length - 1)) * 100} ${100 - s.pct}`).join(' L ')}`}
            fill="none"
            stroke="url(#lineGradient)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34C759" />
              <stop offset="70%" stopColor="#34C759" />
              <stop offset="71%" stopColor="#FF3B30" />
              <stop offset="100%" stopColor="#FF3B30" />
            </linearGradient>
          </defs>
        </svg>

        {points.map((s, i) => (
          <div key={i} className="relative flex-1 flex justify-center group">
            <div 
              className={`w-4 h-4 rounded-full z-20 transition-all duration-500 cursor-help border-2 border-[#141417] ${
                s.pct >= threshold ? "bg-[#34C759] shadow-[0_0_15px_rgba(52,199,89,0.4)]" : "bg-[#FF3B30] shadow-[0_0_15px_rgba(255,59,48,0.4)]"
              } group-hover:scale-150 group-hover:z-40`}
              style={{ bottom: `${s.pct}%`, position: 'absolute', transform: 'translateY(50%)' }} 
            />
            {/* Tooltip */}
            <div className="absolute bottom-full mb-6 bg-white text-black text-[10px] font-bold px-3 py-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all whitespace-nowrap z-50 pointer-events-none shadow-2xl transform translate-y-2 group-hover:translate-y-0">
              <div className="text-[8px] text-[#8E8E93] uppercase mb-1">{fmtDate(s.date)}</div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${s.pct >= threshold ? "bg-[#34C759]" : "bg-[#FF3B30]"}`} />
                {s.testTitle}: {s.pct}%
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="flex justify-center gap-8 mt-10">
        <div className="flex items-center gap-2 bg-white/5 px-4 py-2 rounded-full border border-white/5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#34C759] shadow-[0_0_8px_rgba(52,199,89,0.4)]" />
          <span className="text-[10px] font-black text-[#8E8E93] uppercase tracking-widest">Normal Learning</span>
        </div>
        <div className="flex items-center gap-2 bg-white/5 px-4 py-2 rounded-full border border-white/5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#FF3B30] shadow-[0_0_8px_rgba(255,59,48,0.4)]" />
          <span className="text-[10px] font-black text-[#8E8E93] uppercase tracking-widest">Pattern Drift</span>
        </div>
      </div>
    </div>
  );
}
