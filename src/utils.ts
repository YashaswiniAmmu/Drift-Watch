import { C } from "./constants";

export const genId = () => Math.random().toString(36).slice(2, 10);
export const today = () => new Date().toISOString().slice(0, 10);
export const yesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
};
export const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const fmtTime = (d: string) => new Date(d).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

export function calcDrift(subs: any[], penalty: number = 0) {
  if (!subs || subs.length < 2) return Math.min(0.9, 0.1 + penalty);
  const sc = subs.slice(-6).map(s => s.pct);
  const avg = sc.reduce((a, b) => a + b, 0) / sc.length;
  const recent = sc.slice(-2).reduce((a, b) => a + b, 0) / Math.max(1, sc.slice(-2).length);
  const drop = (avg - recent) / 100; // Normalize to 0-1
  const variance = Math.sqrt(sc.map(s => (s - avg) ** 2).reduce((a, b) => a + b, 0) / sc.length) / 100;
  const score = Math.min(1, Math.max(0, drop * 0.8 + variance * 0.5 + 0.1 + penalty));
  return parseFloat(score.toFixed(1));
}

export function driftInfo(d: number) {
  if (d <= 0.1) return { label: "Normal learning", color: C.green, score: 0.1 };
  if (d <= 0.3) return { label: "Small behavior change", color: C.amber, score: 0.3 };
  if (d <= 0.6) return { label: "Moderate drift", color: C.orange, score: 0.6 };
  if (d <= 0.8) return { label: "High drift", color: C.red, score: 0.8 };
  return { label: "Serious learning problem", color: "#7F1D1D", score: 0.9 };
}
