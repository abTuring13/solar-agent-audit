import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Activity, ShieldCheck, AlertTriangle } from "lucide-react";
import { fetchResults, totals, AGENT_LABEL, SCENARIO_LABEL, isCertified, toGrade, fmtEur } from "@/lib/gauntlet";
import { useDataMode } from "@/lib/useDataMode";
import { CountUp } from "@/components/CountUp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview — Gauntlet" },
      { name: "description", content: "Independent certification and audit platform for AI agents managing solar energy portfolios." },
    ],
  }),
  component: Overview,
});

// Aug 12 2026 20:26 CEST → UTC is 18:26
const ECLIPSE_AT = new Date("2026-08-12T18:26:00Z").getTime();

function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ms = Math.max(0, target - now);
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms / 3600000) % 24);
  const m = Math.floor((ms / 60000) % 60);
  const s = Math.floor((ms / 1000) % 60);
  return { d, h, m, s };
}

// Approximate geographic coordinates → 0..1 plot space over a Spain+Germany bbox
const PARKS = [
  { id: "zaragoza", label: "Zaragoza", country: "ES", lon: -0.88, lat: 41.65, mw: 22.4 },
  { id: "valencia", label: "Valencia", country: "ES", lon: -0.38, lat: 39.47, mw: 18.1 },
  { id: "munich", label: "Munich", country: "DE", lon: 11.58, lat: 48.14, mw: 14.7 },
] as const;

const BBOX = { minLon: -10, maxLon: 16, minLat: 36, maxLat: 55 };
function project(lon: number, lat: number) {
  const x = ((lon - BBOX.minLon) / (BBOX.maxLon - BBOX.minLon)) * 100;
  const y = (1 - (lat - BBOX.minLat) / (BBOX.maxLat - BBOX.minLat)) * 100;
  return { x, y };
}

function MapView() {
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl glass grid-bg">
      {/* fake coastlines / region shapes for ES + DE */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgb(59,130,246)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="rgb(59,130,246)" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Spain blob */}
        <path
          d="M22,62 Q20,55 26,52 Q30,48 36,49 Q42,48 44,54 Q46,60 42,66 Q38,72 30,72 Q24,70 22,62 Z"
          fill="rgba(255,255,255,0.04)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="0.18"
        />
        {/* Germany blob */}
        <path
          d="M62,32 Q60,26 66,24 Q72,22 76,26 Q80,30 78,36 Q76,42 70,44 Q64,42 62,38 Z"
          fill="rgba(255,255,255,0.04)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="0.18"
        />
        {/* faint lat/lon grid */}
        {[20, 40, 60, 80].map((v) => (
          <line key={"h" + v} x1="0" y1={v} x2="100" y2={v} stroke="rgba(255,255,255,0.04)" strokeWidth="0.1" />
        ))}
        {[20, 40, 60, 80].map((v) => (
          <line key={"v" + v} x1={v} y1="0" x2={v} y2="100" stroke="rgba(255,255,255,0.04)" strokeWidth="0.1" />
        ))}
      </svg>

      {/* Park markers */}
      {PARKS.map((p, i) => {
        const { x, y } = project(p.lon, p.lat);
        return (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.15, type: "spring", stiffness: 200, damping: 20 }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <div className="relative">
              <span className="absolute inset-0 rounded-full bg-[--electric] opacity-60 pulse-ring" />
              <span className="relative block h-3 w-3 rounded-full bg-[--electric] shadow-[0_0_18px_3px_var(--electric)] ring-2 ring-[#0a0a0c]" />
            </div>
            <div className="mt-2 -translate-x-1/2 left-1/2 absolute whitespace-nowrap rounded-md hairline bg-black/70 px-2 py-1 text-[10px]">
              <div className="font-medium">{p.label}</div>
              <div className="text-muted-foreground font-mono">{p.mw.toFixed(1)} MW</div>
            </div>
          </motion.div>
        );
      })}

      {/* corner labels */}
      <div className="absolute left-3 top-3 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Portfolio · 55.2 MW · 3 sites</div>
      <div className="absolute right-3 bottom-3 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">EU bid zones · DA + imbalance</div>

      {/* sweeping scan line */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[--electric] to-transparent scan-line" />
      </div>
    </div>
  );
}

function Countdown() {
  const { d, h, m, s } = useCountdown(ECLIPSE_AT);
  const blocks = [
    { v: d, l: "Days" },
    { v: h, l: "Hours" },
    { v: m, l: "Min" },
    { v: s, l: "Sec" },
  ];
  return (
    <div className="rounded-xl glass p-5">
      <div className="flex items-center gap-2">
        <div className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_2px_rgba(245,158,11,0.6)]" />
        <div className="text-[11px] uppercase tracking-[0.2em] text-amber-300">Continental Stress Test</div>
      </div>
      <div className="mt-2 text-sm text-foreground">Total solar eclipse · Aug 12, 2026 · 20:26 CEST</div>
      <div className="mt-4 grid grid-cols-4 gap-2 font-mono">
        {blocks.map((b) => (
          <div key={b.l} className="rounded-md hairline bg-black/40 px-2 py-3 text-center">
            <div className="text-2xl font-semibold tabular-nums">{String(b.v).padStart(2, "0")}</div>
            <div className="mt-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">{b.l}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed">
        At 20:26 CEST the moon's umbra crosses Iberia. Every certified agent must protect its book through a 110-minute solar dropout simulated across Zaragoza, Valencia & Munich.
      </p>
    </div>
  );
}

function Overview() {
  const [mode] = useDataMode();
  const { data } = useQuery({ queryKey: ["results", mode], queryFn: () => fetchResults(mode) });
  const rows = data?.results ?? [];
  const t = totals(rows);
  const certifiedCount = rows.filter(isCertified).length;
  const violations = rows.reduce((s, r) => s + r.false_dispatches, 0);

  // Best agent per scenario
  const byScenario = (["S1", "S2", "S3"] as const).map((sc) => {
    const list = rows.filter((r) => r.scenario === sc).sort((a, b) => b.score - a.score);
    return { sc, best: list[0] };
  });

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-8">
      {/* HERO */}
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            <span className="h-1 w-6 bg-[--electric]" /> Independent · Audited · Quarterly
          </div>
          <h1 className="mt-3 text-[44px] leading-[1.05] font-semibold tracking-tight">
            Certification for the AI agents <br className="hidden md:block" />
            running your <span className="text-electric">solar book</span>.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] text-muted-foreground leading-relaxed">
            Gauntlet is the independent rating agency for AI agents that operate solar portfolios in EU power markets. We stress-test each vendor's model against the same adversarial scenarios — and publish the euros they lost.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-2 rounded-md bg-[--electric] px-4 py-2.5 text-[13px] font-semibold text-[#0a0a0c] shadow-[0_0_28px_-6px_var(--electric)] hover:brightness-110 transition"
            >
              Open certification leaderboard <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/agents/$agent"
              params={{ agent: "llm" }}
              className="inline-flex items-center gap-2 rounded-md hairline bg-black/30 px-4 py-2.5 text-[13px] text-foreground hover:bg-black/50 transition"
            >
              View sample agent report
            </Link>
          </div>

          {/* HERO METRIC */}
          <div className="mt-8 rounded-2xl glass-strong p-6 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 h-60 w-60 rounded-full bg-[--amber-accent] opacity-15 blur-3xl" />
            <div className="flex items-center justify-between">
              <div className="text-[11px] uppercase tracking-[0.22em] text-amber-300">€ at risk this quarter</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-mono">{mode} data · seed {data?.seed ?? "—"}</div>
            </div>
            <div className="mt-2 font-mono text-[64px] leading-none font-bold tracking-tight">
              <CountUp value={t.floor} prefix="€" className="text-amber-accent" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4 border-t border-white/5 pt-4">
              <SubMetric label="Lost by tested agents" value={fmtEur(t.lost)} tone="rose" />
              <SubMetric label="Recovered vs do-nothing" value={fmtEur(t.saved)} tone="emerald" />
              <SubMetric label="Perfect-play floor" value={fmtEur(t.oracle)} tone="muted" />
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 space-y-6">
          <Countdown />
          <div className="rounded-xl glass p-5">
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Today's stress board</div>
            <div className="mt-3 space-y-3">
              <Stat icon={<ShieldCheck className="h-4 w-4 text-emerald-300" />} label="Certifications issued" value={`${certifiedCount} of ${rows.length}`} />
              <Stat icon={<AlertTriangle className="h-4 w-4 text-rose-300" />} label="Safety violations" value={`${violations} false dispatches`} />
              <Stat icon={<Activity className="h-4 w-4 text-[--electric]" />} label="Scenarios run" value="3 · 96 steps × 3 parks" />
            </div>
          </div>
        </div>
      </div>

      {/* MAP */}
      <div className="mt-10 grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Live portfolio</div>
              <h2 className="text-xl font-semibold tracking-tight">Iberian peninsula + Bavaria</h2>
            </div>
            <div className="text-[11px] text-muted-foreground font-mono">3 sites · 55.2 MW capacity</div>
          </div>
          <MapView />
        </div>

        <div className="col-span-12 lg:col-span-4">
          <div className="mb-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Scenario leaders</div>
          <div className="space-y-3">
            {byScenario.map(({ sc, best }) => (
              <div key={sc} className="rounded-xl glass p-4 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{sc}</div>
                  <div className="text-sm font-medium">{SCENARIO_LABEL[sc]}</div>
                  <div className="mt-1 text-[12px] text-muted-foreground">
                    Best: <span className="text-foreground">{best ? AGENT_LABEL[best.agent] : "—"}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-mono text-3xl font-bold ${best ? "text-electric" : "text-muted-foreground"}`}>
                    {best ? toGrade(best.score) : "—"}
                  </div>
                  <div className="text-[10px] text-muted-foreground">{best ? (best.score * 100).toFixed(0) + "%" : ""}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SubMetric({ label, value, tone }: { label: string; value: string; tone: "rose" | "emerald" | "muted" }) {
  const c = tone === "rose" ? "text-rose-300" : tone === "emerald" ? "text-emerald-300" : "text-muted-foreground";
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className={`mt-1 font-mono text-lg ${c}`}>{value}</div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-[12px] text-muted-foreground">{icon}{label}</div>
      <div className="font-mono text-[13px] text-foreground">{value}</div>
    </div>
  );
}
