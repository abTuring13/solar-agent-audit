import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { CheckCircle2, ArrowUpRight, ShieldCheck, AlertTriangle } from "lucide-react";
import {
  agentLabel, orderAgents, SCENARIOS, SCENARIO_LABEL, SCENARIO_SUB,
  toGrade, GRADE_COLOR, isCertified, fmtEur, fetchResults, fetchMc, totals,
  type ResultRow, type McResponse,
} from "@/lib/gauntlet";
import { useDataMode } from "@/lib/useDataMode";
import { CountUp } from "@/components/CountUp";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: "Certification Leaderboard — Gauntlet" },
      { name: "description", content: "Letter-grade certification of AI agents across solar stress scenarios." },
    ],
  }),
  component: LeaderboardPage,
});

export interface McCell { scores: number[]; mean: number; p10: number; }

// --- Real Monte Carlo distribution: recovery % across N seeded bad-day variants ---
function McFan({ row, mc }: { row: ResultRow; mc: McCell }) {
  const w = 100, h = 28;
  const scores = mc.scores;
  const bw = 0.055; // KDE bandwidth
  const kde = (x: number) => scores.reduce((s, v) => s + Math.exp(-((x - v) ** 2) / (2 * bw * bw)), 0);
  const N = 60;
  let maxY = 0;
  const ys: number[] = [];
  for (let i = 0; i <= N; i++) { const y = kde(i / N); ys.push(y); if (y > maxY) maxY = y; }
  const pts: string[] = [];
  for (let i = 0; i <= N; i++) {
    const px = (i / N) * w;
    const py = h - 2 - (ys[i] / (maxY || 1)) * (h - 5);
    pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
  }
  const path = `M 0,${h} L ${pts.join(" L ")} L ${w},${h} Z`;
  const meanX = mc.mean * w;
  const p10X = mc.p10 * w;
  const violation = row.false_dispatches > 0;
  const stroke = violation ? "rgb(244,114,114)" : "rgb(148,184,255)";
  const fill = violation ? "rgba(244,114,114,0.14)" : "rgba(148,184,255,0.12)";

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70 tabular-nums">
        <span>0%</span>
        <span className="text-muted-foreground">{scores.length} sims · recovery</span>
        <span>100%</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="mt-1.5 w-full h-7 block">
        <line x1={0} x2={w} y1={h - 2} y2={h - 2} stroke="rgba(255,255,255,0.08)" strokeWidth={0.4} />
        <motion.path
          d={path} fill={fill} stroke={stroke} strokeWidth={0.5}
          initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* P10 (worst-decile) dashed */}
        <line x1={p10X} x2={p10X} y1={2} y2={h - 2} stroke="rgba(255,255,255,0.4)" strokeWidth={0.5} strokeDasharray="1 1" />
        {/* mean solid */}
        <motion.line
          x1={meanX} x2={meanX} y1={2} y2={h - 2} stroke={stroke} strokeWidth={0.8}
          initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
          style={{ transformOrigin: `${meanX}px ${h / 2}px` }}
          transition={{ duration: 0.25, delay: 0.05 }}
        />
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums">
        <span className="text-muted-foreground">mean {(mc.mean * 100).toFixed(0)}% · P10 {(mc.p10 * 100).toFixed(0)}%</span>
        <span className={violation ? "text-rose-300" : "text-foreground"}>{fmtEur(row.cost_eur)}</span>
      </div>
    </div>
  );
}

// --- Fallback bracket when no MC run exists: best (oracle) / expected (cost) / worst (floor) ---
function FanBand({ row }: { row: ResultRow }) {
  // Domain is [oracle, floor] (best..worst losses). Map cost into [0,1].
  const lo = row.oracle_eur;
  const hi = row.floor_eur;
  const span = Math.max(1, hi - lo);
  const expectedPct = Math.max(0, Math.min(1, (row.cost_eur - lo) / span)) * 100;

  // Density curve: subtle gaussian-ish bell centered on expected.
  const w = 100;
  const h = 28;
  const sigma = 18; // pct
  const gauss = (x: number) => Math.exp(-Math.pow(x - expectedPct, 2) / (2 * sigma * sigma));
  const N = 48;
  const top: string[] = [];
  const bot: string[] = [];
  for (let i = 0; i <= N; i++) {
    const xPct = (i / N) * 100;
    const x = (xPct / 100) * w;
    const a = gauss(xPct);
    const half = (h / 2 - 2) * a;
    top.push(`${x.toFixed(2)},${(h / 2 - half).toFixed(2)}`);
    bot.push(`${x.toFixed(2)},${(h / 2 + half).toFixed(2)}`);
  }
  const path = `M ${top.join(" L ")} L ${bot.reverse().join(" L ")} Z`;
  const markerX = (expectedPct / 100) * w;
  const violation = row.false_dispatches > 0;
  const stroke = violation ? "rgb(244,114,114)" : "rgb(148,184,255)";
  const fill = violation ? "rgba(244,114,114,0.14)" : "rgba(148,184,255,0.12)";

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70 tabular-nums">
        <span>Best {fmtEur(lo)}</span>
        <span className="text-muted-foreground">Expected</span>
        <span>Worst {fmtEur(hi)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="mt-1.5 w-full h-7 block">
        {/* baseline */}
        <line x1={0} x2={w} y1={h / 2} y2={h / 2} stroke="rgba(255,255,255,0.08)" strokeWidth={0.4} />
        {/* fan area */}
        <motion.path
          d={path}
          fill={fill}
          stroke={stroke}
          strokeWidth={0.5}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* expected marker */}
        <motion.line
          x1={markerX} x2={markerX} y1={2} y2={h - 2}
          stroke={stroke} strokeWidth={0.7}
          initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
          style={{ transformOrigin: `${markerX}px ${h / 2}px` }}
          transition={{ duration: 0.25, delay: 0.05 }}
        />
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] tabular-nums">
        <span className="text-muted-foreground">Expected loss</span>
        <span className={violation ? "text-rose-300" : "text-foreground"}>{fmtEur(row.cost_eur)}</span>
      </div>
    </div>
  );
}

function ScenarioCell({ row, hovered, mc }: { row: ResultRow; hovered: boolean; mc?: McCell | null }) {
  const grade = toGrade(row.score);
  const certified = isCertified(row);
  const pct = (row.score * 100).toFixed(1);
  const violation = row.false_dispatches > 0;

  return (
    <td className="p-0 align-top">
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 320, damping: 32, mass: 0.7 }}
        className="px-5 py-4"
      >
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className={`font-mono text-2xl font-semibold leading-none tabular-nums ${GRADE_COLOR[grade]}`}>
              {grade}
            </span>
            <span className="text-[12px] text-muted-foreground tabular-nums">{pct}%</span>
          </div>
          {certified ? (
            <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-emerald-300/90">
              <ShieldCheck className="h-2.5 w-2.5" /> Certified
            </span>
          ) : violation ? (
            <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-rose-300/90">
              <AlertTriangle className="h-2.5 w-2.5" /> {row.false_dispatches} violation{row.false_dispatches > 1 ? "s" : ""}
            </span>
          ) : (
            <span className="text-[9px] uppercase tracking-[0.18em] text-muted-foreground/70">Failed</span>
          )}
        </div>
        <div className="mt-1 text-[11px] text-muted-foreground tabular-nums">
          Loss <span className={violation ? "text-rose-300" : "text-foreground/80"}>{fmtEur(row.cost_eur)}</span>
        </div>

        <AnimatePresence initial={false}>
          {hovered && (
            <motion.div
              key="fan"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 30, mass: 0.6 }}
              style={{ overflow: "hidden" }}
            >
              {mc ? <McFan row={row} mc={mc} /> : <FanBand row={row} />}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </td>
  );
}

function LeaderboardPage() {
  const [mode] = useDataMode();
  const { data } = useQuery({
    queryKey: ["results", mode],
    queryFn: () => fetchResults(mode),
  });
  const { data: mcData } = useQuery({
    queryKey: ["mc", mode],
    queryFn: async () => {
      const out: Record<string, McResponse> = {};
      for (const s of SCENARIOS) {
        const m = await fetchMc(s);
        if (m) out[s] = m;
      }
      return out;
    },
  });
  const mcCell = (scenario: string, agent: string): McCell | null => {
    const run = mcData?.[scenario];
    const summary = run?.summary[agent];
    const scores = run?.scores[agent];
    if (!run || !summary || !scores || scores.length === 0) return null;
    return { scores, mean: summary.mean, p10: summary.p10 };
  };
  const [hoverAgent, setHoverAgent] = useState<string | null>(null);

  const rows = data?.results ?? [];
  const t = totals(rows);

  // Roster is whatever the backend served, in canonical order.
  const agents = orderAgents([...new Set(rows.map((r) => r.agent))]);

  const agentSummary = agents.map((a) => {
    const rs = rows.filter((r) => r.agent === a);
    const avg = rs.length ? rs.reduce((s, r) => s + r.score, 0) / rs.length : 0;
    const lost = rs.reduce((s, r) => s + r.cost_eur, 0);
    const floor = rs.reduce((s, r) => s + r.floor_eur, 0);
    const saved = Math.max(0, floor - lost);
    const violations = rs.reduce((s, r) => s + r.false_dispatches, 0);
    return { agent: a, avg, lost, saved, violations, grade: toGrade(avg) };
  });

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10 tabular-nums">
      <div className="flex items-end justify-between gap-6 flex-wrap">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Report Q3 · 2026</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Certification Leaderboard</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Independent grading of solar-portfolio AI agents across three adversarial scenarios.
            Hover a cell to reveal the recovery distribution across 200 seeded variations of that bad day.
            <span className="text-foreground"> Certified</span> requires zero false dispatches and ≥50% loss recovery.
          </p>
        </div>
        <div className="flex gap-3">
          <Metric label="Capital at risk" value={t.floor} prefix="€" tone="amber" />
          <Metric label="Lost by agents" value={t.lost} prefix="€" tone="rose" />
          <Metric label="Recovered" value={t.saved} prefix="€" tone="emerald" />
        </div>
      </div>

      <div className="mt-10 overflow-x-auto rounded-2xl border border-white/[0.06] bg-[#0c0c10]/60">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-[#0c0c10]/95 backdrop-blur text-left px-6 py-5 w-[260px] border-b border-white/[0.06]">
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/80 font-normal">Agent</div>
              </th>
              {SCENARIOS.map((s) => (
                <th key={s} className="text-left px-5 py-5 border-b border-white/[0.06] border-l border-white/[0.04]">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/80 font-normal">{s}</div>
                  <div className="mt-1 text-sm font-medium text-foreground">{SCENARIO_LABEL[s]}</div>
                  <div className="text-[11px] text-muted-foreground font-normal">{SCENARIO_SUB[s]}</div>
                </th>
              ))}
              <th className="text-left px-5 py-5 border-b border-white/[0.06] border-l border-white/[0.04] w-[200px]">
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/80 font-normal">Aggregate</div>
              </th>
            </tr>
          </thead>
          <tbody>
            {agents.map((agent, ai) => {
              const summary = agentSummary[ai];
              const isHover = hoverAgent === agent;
              const last = ai === agents.length - 1;
              const border = last ? "" : "border-b border-white/[0.04]";
              return (
                <tr
                  key={agent}
                  onMouseEnter={() => setHoverAgent(agent)}
                  onMouseLeave={() => setHoverAgent(null)}
                  className={`group transition-colors ${isHover ? "bg-white/[0.015]" : ""}`}
                >
                  <td className={`sticky left-0 z-10 bg-[#0c0c10]/95 backdrop-blur px-6 py-5 align-top ${border}`}>
                    <Link to="/agents/$agent" params={{ agent }} className="block">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-md border border-white/[0.08] bg-gradient-to-br from-white/[0.04] to-transparent grid place-items-center font-mono text-[11px] text-muted-foreground">
                          {agent.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-[15px] tracking-tight">{agentLabel(agent)}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {rows.find((r) => r.agent === agent)?.brain ?? "—"}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 inline-flex items-center gap-1 text-[11px] text-muted-foreground group-hover:text-foreground transition-colors">
                        View certificate <ArrowUpRight className="h-3 w-3" />
                      </div>
                    </Link>
                  </td>
                  {SCENARIOS.map((s) => {
                    const r = rows.find((rr) => rr.agent === agent && rr.scenario === s);
                    if (!r) return <td key={s} className={`${border} border-l border-white/[0.04]`} />;
                    return (
                      <td key={s} className={`p-0 align-top ${border} border-l border-white/[0.04]`}>
                        <ScenarioCell row={r} hovered={isHover} mc={mcCell(s, agent)} />
                      </td>
                    );
                  })}
                  <td className={`px-5 py-5 align-top ${border} border-l border-white/[0.04]`}>
                    <div className="flex items-baseline gap-2">
                      <span className={`font-mono text-2xl font-semibold tabular-nums ${GRADE_COLOR[summary.grade]}`}>{summary.grade}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{(summary.avg * 100).toFixed(0)}% avg</span>
                    </div>
                    <div className="mt-2 text-[11px] text-muted-foreground">Saved</div>
                    <div className="font-mono text-sm text-emerald-300 tabular-nums">{fmtEur(summary.saved)}</div>
                    {summary.violations > 0 && (
                      <div className="mt-1 text-[10px] uppercase tracking-wider text-rose-300">
                        {summary.violations} safety violations
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex items-center gap-3 text-[11px] text-muted-foreground">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
        Methodology: each scenario simulates 96 quarter-hour steps across Zaragoza, Valencia & Munich. Score = (floor − cost) / (floor − oracle).
      </div>
    </div>
  );
}

function Metric({ label, value, prefix, tone }: { label: string; value: number; prefix: string; tone: "amber" | "rose" | "emerald" }) {
  const color = tone === "rose" ? "text-rose-300" : tone === "emerald" ? "text-emerald-300" : "text-amber-300";
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-4 py-2.5 min-w-[150px]">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className={`font-mono text-xl font-semibold tabular-nums ${color}`}>
        <CountUp value={value} prefix={prefix} />
      </div>
    </div>
  );
}
