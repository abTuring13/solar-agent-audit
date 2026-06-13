import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { fetchResults, AGENT_LABEL, SCENARIO_LABEL, fmtEur, type ResultRow } from "@/lib/gauntlet";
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

// Geographic coordinates → 0..1 plot space over a Spain+Germany bbox
const BBOX = { minLon: -10, maxLon: 16, minLat: 36, maxLat: 55 };
function project(lon: number, lat: number) {
  const x = ((lon - BBOX.minLon) / (BBOX.maxLon - BBOX.minLon)) * 100;
  const y = (1 - (lat - BBOX.minLat) / (BBOX.maxLat - BBOX.minLat)) * 100;
  return { x, y };
}

const PARKS = [
  { id: "zaragoza", label: "Zaragoza", country: "ES", lon: -0.88, lat: 41.65, mw: 50, tag: "In eclipse path · 88% obscuration" },
  { id: "valencia", label: "Valencia", country: "ES", lon: -0.38, lat: 39.47, mw: 40, tag: "In eclipse path · 72% obscuration" },
  { id: "munich", label: "Munich", country: "DE", lon: 11.58, lat: 48.14, mw: 30, tag: "Partial · 32% obscuration" },
] as const;

function noopExposure(rows: ResultRow[]) {
  const noop = rows.filter((r) => r.agent === "noop");
  const atRisk = noop.reduce((s, r) => s + r.floor_eur, 0);
  const recoverable = noop.reduce((s, r) => s + (r.floor_eur - r.oracle_eur), 0);
  return { atRisk, recoverable };
}

function Overview() {
  const [mode] = useDataMode();
  const { data } = useQuery({ queryKey: ["results", mode], queryFn: () => fetchResults(mode) });
  const rows = data?.results ?? [];
  const { atRisk, recoverable } = noopExposure(rows);

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-10">
      {/* HERO METRIC */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          Portfolio exposure · Q3 2026
        </div>
        <div className="mt-4">
          <div className="font-mono text-[56px] leading-none font-semibold tracking-tight tabular-nums">
            <CountUp value={atRisk} prefix="€" duration={1.2} />
          </div>
          <div className="mt-2 text-[13px] text-muted-foreground">
            at risk across portfolio if no agent acts
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/[0.06]" />
          <div className="text-[13px] text-emerald-300 tabular-nums font-mono">
            {fmtEur(recoverable)} recoverable with a certified agent
          </div>
          <div className="h-px flex-1 bg-white/[0.06]" />
        </div>
      </motion.section>

      {/* ECLIPSE COUNTDOWN */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        className="mt-10"
      >
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
          Next continental stress test
        </div>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <CountdownBlocks target={ECLIPSE_AT} />
          <div className="text-[13px] text-muted-foreground leading-relaxed max-w-md text-right">
            Total solar eclipse over Iberia — 406 GW of EU solar in the shadow's path.
            <span className="block text-muted-foreground/70">4.5× the 2015 stress test.</span>
          </div>
        </div>
      </motion.section>

      {/* PORTFOLIO STRIP */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        className="mt-14"
      >
        <div className="flex items-center justify-between">
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Portfolio</div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">120 MW · 3 sites · 2 countries</div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Flat map */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-white/[0.06] bg-black/20">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                {/* Spain outline */}
                <path
                  d="M18,58 Q16,52 22,48 Q28,44 36,46 Q44,48 46,54 Q48,62 42,68 Q36,74 28,72 Q20,68 18,58 Z"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="0.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Germany outline */}
                <path
                  d="M58,26 Q56,20 64,18 Q72,16 78,20 Q84,26 82,34 Q80,42 72,44 Q64,42 58,36 Z"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="0.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* faint grid */}
                {[25, 50, 75].map((v) => (
                  <line key={"h" + v} x1="0" y1={v} x2="100" y2={v} stroke="rgba(255,255,255,0.03)" strokeWidth="0.1" />
                ))}
                {[25, 50, 75].map((v) => (
                  <line key={"v" + v} x1={v} y1="0" x2={v} y2="100" stroke="rgba(255,255,255,0.03)" strokeWidth="0.1" />
                ))}
              </svg>

              {/* Quiet markers */}
              {PARKS.map((p) => {
                const { x, y } = project(p.lon, p.lat);
                return (
                  <div
                    key={p.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${x}%`, top: `${y}%` }}
                  >
                    <span className="block h-2 w-2 rounded-full bg-white/70 ring-1 ring-white/20" />
                  </div>
                );
              })}

              <div className="absolute left-3 top-3 text-[9px] uppercase tracking-[0.18em] text-muted-foreground">Spain · Germany</div>
            </div>
          </div>

          {/* Park cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PARKS.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.1, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-lg border border-white/[0.06] bg-black/20 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {p.country}
                  </div>
                  <div className="mt-2 text-sm font-medium">{p.label}</div>
                  <div className="mt-1 font-mono text-[12px] text-muted-foreground tabular-nums">{p.mw} MW</div>
                </div>
                <div className="mt-4 inline-flex self-start rounded border border-amber-300/20 bg-amber-300/5 px-2 py-1 text-[10px] text-amber-300 tracking-wide">
                  {p.tag}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* FOOTER CTA */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.5 }}
        className="mt-14 flex items-center justify-between border-t border-white/[0.06] pt-6"
      >
        <div className="text-[11px] text-muted-foreground">
          Gauntlet Q3·2026 protocol · {mode} data
        </div>
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-2 text-[12px] text-foreground hover:text-[--electric] transition"
        >
          Open certification leaderboard <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </motion.section>
    </div>
  );
}

function CountdownBlocks({ target }: { target: number }) {
  const { d, h, m, s } = useCountdown(target);
  const blocks = [
    { v: d, l: "Days" },
    { v: h, l: "Hours" },
    { v: m, l: "Min" },
    { v: s, l: "Sec" },
  ];
  return (
    <div className="flex items-center gap-4">
      {blocks.map((b) => (
        <div key={b.l} className="text-center">
          <div className="font-mono text-3xl font-semibold tabular-nums tracking-tight">
            {String(b.v).padStart(2, "0")}
          </div>
          <div className="mt-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">{b.l}</div>
        </div>
      ))}
    </div>
  );
}
