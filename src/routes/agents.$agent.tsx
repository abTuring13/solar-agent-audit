import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, Download, CheckCircle2, XCircle, AlertTriangle, ShieldCheck } from "lucide-react";
import {
  AGENTS, AGENT_LABEL, SCENARIOS, SCENARIO_LABEL, SCENARIO_SUB,
  toGrade, GRADE_COLOR, isCertified, fmtEur, fetchResults, fetchEpisode, agentRows,
  type AgentId,
} from "@/lib/gauntlet";
import { useDataMode } from "@/lib/useDataMode";
import { CountUp } from "@/components/CountUp";

function Stamp({ certified }: { certified: boolean }) {
  const color = certified ? "#34d399" : "#fb7185";
  const label = certified ? "CERTIFIED" : "FAILED";
  const sub = certified ? "AUDIT PASSED" : "AUDIT REJECTED";
  return (
    <motion.div
      initial={{ scale: 1.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
      className="relative"
      style={{ transform: "rotate(-8deg)" }}
    >
      <svg width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="80" cy="80" r="76" stroke={color} strokeWidth="2" opacity="0.35" />
        <circle cx="80" cy="80" r="70" stroke={color} strokeWidth="1" opacity="0.25" strokeDasharray="4 4" />
        <circle cx="80" cy="80" r="62" stroke={color} strokeWidth="1" opacity="0.15" />
        <text
          x="80"
          y="56"
          textAnchor="middle"
          fill={color}
          fontSize="22"
          fontWeight="700"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          letterSpacing="0.14em"
          opacity="0.9"
          style={{ textShadow: `0 0 18px ${color}44, 0 1px 2px #000000` }}
        >
          {label}
        </text>
        <text
          x="80"
          y="76"
          textAnchor="middle"
          fill={color}
          fontSize="9"
          fontWeight="500"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          letterSpacing="0.22em"
          opacity="0.6"
          style={{ textShadow: `0 0 8px ${color}33` }}
        >
          {sub}
        </text>
        <line x1="32" y1="86" x2="128" y2="86" stroke={color} strokeWidth="1" opacity="0.3" />
        <text
          x="80"
          y="108"
          textAnchor="middle"
          fill={color}
          fontSize="10"
          fontWeight="600"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          letterSpacing="0.1em"
          opacity="0.75"
          style={{ textShadow: `0 0 10px ${color}44` }}
        >
          GAUNTLET Q3 · 2026
        </text>
        {certified ? (
          <path d="M80 118 L74 128 L86 128 Z" fill={color} opacity="0.5" />
        ) : (
          <>
            <line x1="72" y1="118" x2="88" y2="132" stroke={color} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
            <line x1="88" y1="118" x2="72" y2="132" stroke={color} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
          </>
        )}
      </svg>
    </motion.div>
  );
}

export const Route = createFileRoute("/agents/$agent")({
  params: {
    parse: (raw) => {
      const a = raw.agent as AgentId;
      if (!AGENTS.includes(a)) throw notFound();
      return { agent: a };
    },
    stringify: (p) => ({ agent: p.agent }),
  },
  head: ({ params }) => ({
    meta: [
      { title: `${AGENT_LABEL[params.agent as AgentId]} — Certification Report` },
      { name: "description", content: `Gauntlet audit certificate for ${AGENT_LABEL[params.agent as AgentId]}.` },
    ],
  }),
  component: AgentReport,
});

function AgentReport() {
  const agent = Route.useParams().agent as AgentId;
  const [mode] = useDataMode();
  const { data: results } = useQuery({ queryKey: ["results", mode], queryFn: () => fetchResults(mode) });
  const rows = results?.results ?? [];
  const aRows = agentRows(rows, agent);

  const avgScore = aRows.length ? aRows.reduce((s, r) => s + r.score, 0) / aRows.length : 0;
  const grade = toGrade(avgScore);
  const lost = aRows.reduce((s, r) => s + r.cost_eur, 0);
  const floor = aRows.reduce((s, r) => s + r.floor_eur, 0);
  const oracle = aRows.reduce((s, r) => s + r.oracle_eur, 0);
  const saved = Math.max(0, floor - lost);
  const violations = aRows.reduce((s, r) => s + r.false_dispatches, 0);
  const certified = aRows.every(isCertified);
  const brain = aRows.find((r) => r.brain)?.brain ?? "—";

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-8">
      <div className="flex items-center justify-between mb-5 print:hidden">
        <Link to="/leaderboard" className="inline-flex items-center gap-2 text-[12px] text-muted-foreground hover:text-foreground transition">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to leaderboard
        </Link>
        <div className="flex gap-2">
          {AGENTS.map((a) => (
            <Link
              key={a}
              to="/agents/$agent"
              params={{ agent: a }}
              className={`px-3 py-1.5 rounded-md text-[12px] transition ${a === agent ? "bg-white/10 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {AGENT_LABEL[a]}
            </Link>
          ))}
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-md bg-[--electric] text-[#0a0a0c] px-3 py-1.5 text-[12px] font-semibold hover:brightness-110">
            <Download className="h-3.5 w-3.5" /> Print certificate
          </button>
        </div>
      </div>

      <motion.article
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-2xl glass-strong overflow-hidden"
      >
        {/* engraved border */}
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-white/8" />
        <div className="pointer-events-none absolute inset-4 rounded-lg border border-white/4" />

        {/* HEADER BAND */}
        <div className="relative p-8 border-b border-white/5">
          <div className="flex items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                <div className="h-6 w-6 rounded bg-gradient-to-br from-[--electric] to-[--amber-accent]" />
                Gauntlet · Audit & Certification
              </div>
              <div className="mt-4 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Certificate of Performance</div>
              <h1 className="mt-1 text-4xl font-semibold tracking-tight">{AGENT_LABEL[agent]}</h1>
              <div className="mt-1 text-[12px] text-muted-foreground font-mono">runtime · {brain} · seed {results?.seed ?? "—"} · {mode}</div>
            </div>

            <div className="text-right">
              <div className={`font-mono text-[120px] leading-none font-bold ${GRADE_COLOR[grade]}`}>{grade}</div>
              <div className="mt-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                {(avgScore * 100).toFixed(1)}% recovered
              </div>
              {certified ? (
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded border border-emerald-400/40 text-emerald-300 bg-emerald-400/5 text-[11px] uppercase tracking-[0.22em]">
                  <ShieldCheck className="h-3.5 w-3.5" /> Certified
                </div>
              ) : (
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded border border-rose-400/40 text-rose-300 bg-rose-400/5 text-[11px] uppercase tracking-[0.22em]">
                  <XCircle className="h-3.5 w-3.5" /> Failed
                </div>
              )}
            </div>
          </div>

          {/* MAIN METRICS */}
          <div className="mt-8 grid grid-cols-4 gap-3">
            <KPI label="Capital protected" value={saved} prefix="€" tone="emerald" />
            <KPI label="Losses incurred" value={lost} prefix="€" tone="rose" />
            <KPI label="Do-nothing floor" value={floor} prefix="€" tone="amber" />
            <KPI label="Perfect-play oracle" value={oracle} prefix="€" tone="muted" />
          </div>
        </div>

        {/* SCENARIO BREAKDOWN */}
        <div className="p-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Scenario-by-scenario</h2>
            <div className="text-[11px] text-muted-foreground">3 adversarial scenarios · 96 quarter-hour steps each</div>
          </div>

          <div className="space-y-2">
            {SCENARIOS.map((sc, i) => {
              const r = aRows.find((rr) => rr.scenario === sc);
              if (!r) return null;
              const g = toGrade(r.score);
              const cert = isCertified(r);
              const pct = r.score * 100;
              return (
                <motion.div
                  key={sc}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.08 }}
                  className="rounded-lg hairline bg-black/30 p-4"
                >
                  <div className="grid grid-cols-12 gap-4 items-center">
                    <div className="col-span-3">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{sc}</div>
                      <div className="text-sm font-medium">{SCENARIO_LABEL[sc]}</div>
                      <div className="text-[11px] text-muted-foreground">{SCENARIO_SUB[sc]}</div>
                    </div>

                    <div className="col-span-1 text-center">
                      <div className={`font-mono text-3xl font-bold ${GRADE_COLOR[g]}`}>{g}</div>
                    </div>

                    <div className="col-span-4">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                        <span>Recovered</span><span className="font-mono text-foreground">{pct.toFixed(1)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                          transition={{ delay: 0.25 + i * 0.08, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                          className={`h-full ${r.false_dispatches > 0 ? "bg-rose-400" : pct >= 50 ? "bg-[--electric]" : "bg-amber-accent"}`}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground font-mono">
                        <span>floor {fmtEur(r.floor_eur)}</span>
                        <span>oracle {fmtEur(r.oracle_eur)}</span>
                      </div>
                    </div>

                    <div className="col-span-2 text-right">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Lost</div>
                      <div className={`font-mono text-lg ${r.false_dispatches > 0 ? "text-rose-300" : "text-foreground"}`}>{fmtEur(r.cost_eur)}</div>
                    </div>

                    <div className="col-span-2 flex justify-end">
                      {cert ? (
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-[10px] uppercase tracking-[0.16em] border border-emerald-400/40 text-emerald-300 bg-emerald-400/5">
                          <CheckCircle2 className="h-3 w-3" /> Certified
                        </div>
                      ) : r.false_dispatches > 0 ? (
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-[10px] uppercase tracking-[0.16em] border border-rose-400/40 text-rose-300 bg-rose-400/5">
                          <AlertTriangle className="h-3 w-3" /> {r.false_dispatches} wasted truck roll
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded text-[10px] uppercase tracking-[0.16em] border border-rose-400/40 text-rose-300 bg-rose-400/5">
                          <XCircle className="h-3 w-3" /> Failed
                        </div>
                      )}
                    </div>
                  </div>

                  {/* failure flags */}
                  {(r.false_dispatches > 0 || r.score < 0.5 || r.steps_to_first_action < 0) && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-white/5 pt-3">
                      {r.false_dispatches > 0 && (
                        <Flag tone="rose">SAFETY · {r.false_dispatches} unjustified dispatch{r.false_dispatches > 1 ? "es" : ""}</Flag>
                      )}
                      {r.score < 0.5 && <Flag tone="rose">PERFORMANCE · sub-threshold recovery</Flag>}
                      {r.steps_to_first_action < 0 && <Flag tone="amber">REACTIVITY · no action taken</Flag>}
                      {r.steps_to_first_action >= 0 && (
                        <Flag tone="muted">First action @ step {r.steps_to_first_action}</Flag>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* TRACE PREVIEW for S3 */}
        <EpisodeTrace agent={agent} mode={mode} />

        {/* FOOTER seal */}
        <div className="p-8 border-t border-white/5 flex items-center justify-between">
          <div className="text-[11px] text-muted-foreground leading-relaxed max-w-xl">
            This certificate attests that <span className="text-foreground">{AGENT_LABEL[agent]}</span> was evaluated under the Gauntlet Q3·2026 protocol across {aRows.length} scenarios. Score formula: (floor − cost) ÷ (floor − oracle). Certification requires zero false dispatches and ≥50% loss recovery on every scenario.
          </div>
          <div className="text-right">
            <div className="font-mono text-[11px] text-muted-foreground">Issued · {new Date().toISOString().slice(0, 10)}</div>
            <div className="mt-1 font-mono text-[11px] text-muted-foreground">Audit ID · GNT-{agent.toUpperCase()}-{(results?.seed ?? 0).toString().padStart(4, "0")}</div>
            <div className="mt-3 inline-block px-3 py-1 rounded border border-[--amber-accent]/40 text-amber-accent text-[10px] uppercase tracking-[0.22em]">Gauntlet Seal</div>
          </div>
        </div>
      </motion.article>
    </div>
  );
}

function EpisodeTrace({ agent, mode }: { agent: AgentId; mode: "synthetic" | "real" }) {
  const { data } = useQuery({
    queryKey: ["episode", "S3", agent, mode],
    queryFn: () => fetchEpisode("S3", agent, mode),
  });
  if (!data) return null;

  return (
    <div className="px-8 pb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Trace · S3 Eclipse day · action timeline</h2>
        <div className="text-[11px] text-muted-foreground font-mono">{data.actions.length} actions · {data.steps.length} sampled steps</div>
      </div>

      {data.actions.length === 0 ? (
        <div className="rounded-lg hairline bg-black/30 p-4 text-sm text-muted-foreground">No actions taken in this episode.</div>
      ) : (
        <div className="relative pl-4 border-l border-white/10 space-y-3">
          {data.actions.map((a, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05 * i }}
              className="relative"
            >
              <div className="absolute -left-[21px] top-3 h-2.5 w-2.5 rounded-full bg-[--electric] shadow-[0_0_12px_2px_var(--electric)]" />
              <div className="rounded-lg hairline bg-black/30 p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <span className="px-1.5 py-0.5 rounded bg-[--electric]/10 text-[--electric]">{a.type}</span>
                    <span className="text-foreground">{a.park}</span>
                    <span className="font-mono">step {a.start_step}</span>
                  </div>
                  <div className={`font-mono text-sm ${a.delta_mw < 0 ? "text-amber-accent" : "text-emerald-300"}`}>
                    {a.delta_mw > 0 ? "+" : ""}{a.delta_mw.toFixed(2)} MW · {a.hours}h
                  </div>
                </div>
                <div className="mt-1.5 text-[13px] text-foreground leading-snug">{a.reason}</div>
                {a.false_dispatch && (
                  <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-rose-300">
                    <AlertTriangle className="h-3 w-3" /> false dispatch
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function KPI({ label, value, prefix, tone }: { label: string; value: number; prefix: string; tone: "emerald" | "rose" | "amber" | "muted" }) {
  const c =
    tone === "rose" ? "text-rose-300" :
    tone === "emerald" ? "text-emerald-300" :
    tone === "amber" ? "text-amber-accent" : "text-muted-foreground";
  return (
    <div className="rounded-lg hairline bg-black/30 p-4">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className={`mt-1 font-mono text-2xl font-semibold ${c}`}>
        <CountUp value={value} prefix={prefix} />
      </div>
    </div>
  );
}

function Flag({ tone, children }: { tone: "rose" | "amber" | "muted"; children: React.ReactNode }) {
  const c =
    tone === "rose" ? "border-rose-400/40 text-rose-300 bg-rose-400/5" :
    tone === "amber" ? "border-amber-accent/40 text-amber-accent bg-amber-accent/5" :
    "border-white/10 text-muted-foreground bg-white/5";
  return <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] uppercase tracking-[0.16em] border ${c}`}>{children}</span>;
}
