import { C } from "../constants";
import { driftInfo } from "../utils";
import { Flame, Activity } from "lucide-react";

export function DriftRing({ value, label, color }: { value: number, label: string, color: string }) {
  const r = 40;
  const circ = 2 * Math.PI * r;
  // value is 0.1 to 0.9, normalize to 0-1 for the ring
  const normalizedValue = value * 100;
  const strokeDashoffset = circ - (value) * circ;

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg width="120" height="120" className="transform -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={r}
          stroke="#232328"
          strokeWidth="8"
          fill="transparent"
          className="transition-all duration-1000"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          stroke={color}
          strokeWidth="8"
          fill="transparent"
          strokeDasharray={circ}
          style={{ strokeDashoffset, filter: `drop-shadow(0 0 8px ${color}40)` }}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black tracking-tighter" style={{ color }}>{value}</span>
        <span className="text-[8px] font-bold text-[#8E8E93] uppercase tracking-[0.2em]">{label}</span>
      </div>
      <div className="mt-2 text-[10px] font-bold text-[#48484A] uppercase tracking-widest flex items-center gap-1.5">
        <Activity size={10} />
        Drift Score
      </div>
    </div>
  );
}

export function StreakBadge({ count }: { count: number }) {
  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-[#FF9500] blur-2xl opacity-10 group-hover:opacity-20 transition-opacity"></div>
      <div className="relative w-24 h-24 bg-[#1C1C1E] border border-[#FF9500]30 rounded-3xl flex flex-col items-center justify-center shadow-xl">
        <div className="text-[#FF9500] mb-1">
          <Flame size={32} fill="currentColor" className="animate-pulse" />
        </div>
        <div className="text-xl font-black text-white">{count}</div>
        <div className="text-[8px] font-bold text-[#FF9500] uppercase tracking-widest">Day Streak</div>
      </div>
    </div>
  );
}
