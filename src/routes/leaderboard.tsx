import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, AlertTriangle, ArrowUpRight, ShieldCheck } from "lucide-react";
import {
  AGENTS, AGENT_LABEL, SCENARIOS, SCENARIO_LABEL, SCENARIO_SUB,
  toGrade, GRADE_COLOR, isCertified, fmtEur, fetchResults, totals, type ResultRow,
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

function FanChart({ score, hue }: { score: number; hue: "blue" | "amber" | "rose" }) {
  // Probability fan chart placeholder: 3 stacked curves from 0..1
  const w = 70, h = 22;
  const pts = (off: number) =>
    Array.from({ length: 12 }, (_, i) => {
      const x = (i / 11) * w;
      const k = i / 11;
      const drift = Math.sin(k * Math.PI) * (0.18 + off);
      const y = h - (score * (h - 4) + drift * 4) + 2;
      return `${x.toFixed(1)},${Math.max(2, Math.min(h - 2, y)).toFixed(1)}`;
    }).join(" ");
  const stroke = hue === "rose" ? "rgb(244,114,114)" : hue === "amber" ? "rgb(245,158,11)" : "rgb(59,130,246)";
  return (
    <svg width={w} height={h} className="opacity-90">
      <polyline points={pts(0.4)} fill="none" stroke={stroke} strokeOpacity={0.18} strokeWidth={1} />
      <polyline points={pts(0.2)} fill="none" stroke={stroke} strokeOpacity={0.35} strokeWidth={1} />
      <polyline points={pts(0)} fill="none" stroke={stroke} strokeOpacity={0.95} strokeWidth={1.4} />
    </svg>
  );
}

function Stamp({ certified }: { certified: boolean }) {
  if (certified) {
    return (
      <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-[0.16em] border border-emerald-400/40 text-emerald-300 bg-emerald-400/5">
        <ShieldCheck className="h-2.5 w-2.5" /> Certified
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-[0.16em] border border-rose-400/40 text-rose-300 bg-rose-400/5">
      <XCircle className="h-2.5 w-2.5" /> Failed
    </div>
  );
}

function ScenarioCell({ row, i }: { row: ResultRow; i: number }) {
  const grade = toGrade(row.score);
  const certified = isCertified(row);
  const pct = (row.score * 100).toFixed(1);
  const lost = row.cost_eur;
  const hue: "blue" | "amber" | "rose" =
    row.false_dispatches > 0 ? "rose" : row.score >= 0.5 ? "blue" : "amber";

  return (
    <motion.td
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.04 * i, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="p-0 align-top"
    >
      <div className="m-1 rounded-lg hairline bg-black/30 hover:bg-black/45 transition-colors p-3 group">
        <div className="flex items-start justify-between gap-2">
          <div className={`font-display text-3xl font-bold leading-none ${GRADE_COLOR[grade]} font-mono`}>{grade}</div>
          <Stamp certified={certified} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Recovered</div>
            <div className="font-mono text-sm text-foreground">{pct}%</div>
          </div>
          <FanChart score={row.score} hue={hue} />
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Lost</div>
            <div className={`font-mono text-sm ${row.false_dispatches > 0 ? "text-rose-300" : "text-foreground"}`}>{fmtEur(lost)}</div>
          </div>
          {row.false_dispatches > 0 && (
            <div className="flex items-center gap-1 text-rose-300 text-[10px] uppercase tracking-wider">
              <AlertTriangle className="h-3 w-3" /> {row.false_dispatches} bad dispatch
            </div>
          )}
        </div>
      </div>
    </motion.td>
  );
}

function LeaderboardPage() {
  const [mode] = useDataMode();
  const { data } = useQuery({
    queryKey: ["results", mode],
    queryFn: () => fetchResults(mode),
  });

  const rows = data?.results ?? [];
  const t = totals(rows);

  // Per-agent aggregate
  const agentSummary = AGENTS.map((a) => {
    const rs = rows.filter((r) => r.agent === a);
    const avg = rs.length ? rs.reduce((s, r) => s + r.score, 0) / rs.length : 0;
    const lost = rs.reduce((s, r) => s + r.cost_eur, 0);
    const floor = rs.reduce((s, r) => s + r.floor_eur, 0);
    const saved = Math.max(0, floor - lost);
    const violations = rs.reduce((s, r) => s + r.false_dispatches, 0);
    return { agent: a, avg, lost, saved, violations, grade: toGrade(avg) };
  });

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-8">
      <div className="flex items-end justify-between gap-6 flex-wrap">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Report Q3 · 2026</div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Certification Leaderboard</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Independent grading of solar-portfolio AI agents across three adversarial scenarios.
            Cells show the agent's letter grade, recovered loss, euros bled, and a probability fan around
            its predicted outcome. <span className="text-foreground">CERTIFIED</span> requires zero false dispatches and ≥50% loss recovery.
          </p>
        </div>
        <div className="flex gap-3">
          <Metric label="Capital at risk" value={t.floor} prefix="€" tone="amber" />
          <Metric label="Lost by agents" value={t.lost} prefix="€" tone="rose" />
          <Metric label="Recovered" value={t.saved} prefix="€" tone="emerald" />
        </div>
      </div>

      <div className="mt-8 overflow-x-auto rounded-xl glass">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr className="text-left">
              <th className="sticky left-0 z-10 bg-[#0e0e12]/95 backdrop-blur p-4 w-[260px] border-b border-white/5">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Agent</div>
              </th>
              {SCENARIOS.map((s) => (
                <th key={s} className="p-4 border-b border-white/5">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{s}</div>
                  <div className="mt-0.5 text-sm font-medium text-foreground">{SCENARIO_LABEL[s]}</div>
                  <div className="text-[11px] text-muted-foreground">{SCENARIO_SUB[s]}</div>
                </th>
              ))}
              <th className="p-4 border-b border-white/5 w-[200px]">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Aggregate</div>
              </th>
            </tr>
          </thead>
          <tbody>
            {AGENTS.map((agent, ai) => {
              const summary = agentSummary[ai];
              return (
                <tr key={agent} className="group">
                  <td className="sticky left-0 z-10 bg-[#0e0e12]/95 backdrop-blur p-4 align-top border-b border-white/5">
                    <Link to="/agents/$agent" params={{ agent }} className="block">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-md hairline bg-gradient-to-br from-white/5 to-transparent grid place-items-center font-mono text-[11px] text-muted-foreground">
                          {agent.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-[15px] tracking-tight">{AGENT_LABEL[agent]}</div>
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
                  {SCENARIOS.map((s, si) => {
                    const r = rows.find((rr) => rr.agent === agent && rr.scenario === s);
                    if (!r) return <td key={s} className="border-b border-white/5" />;
                    return <ScenarioCell key={s} row={r} i={ai * 3 + si} />;
                  })}
                  <td className="p-4 align-top border-b border-white/5">
                    <div className="rounded-lg hairline bg-black/30 p-3">
                      <div className="flex items-baseline gap-2">
                        <span className={`font-mono text-2xl font-bold ${GRADE_COLOR[summary.grade]}`}>{summary.grade}</span>
                        <span className="text-xs text-muted-foreground">{(summary.avg * 100).toFixed(0)}% avg</span>
                      </div>
                      <div className="mt-2 text-[11px] text-muted-foreground">Saved</div>
                      <div className="font-mono text-sm text-emerald-300">{fmtEur(summary.saved)}</div>
                      {summary.violations > 0 && (
                        <div className="mt-1 text-[10px] uppercase tracking-wider text-rose-300">
                          {summary.violations} safety violations
                        </div>
                      )}
                    </div>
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
    <div className="rounded-lg glass px-4 py-2.5 min-w-[150px]">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className={`font-mono text-xl font-semibold ${color}`}>
        <CountUp value={value} prefix={prefix} />
      </div>
    </div>
  );
}
