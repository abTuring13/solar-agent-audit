import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { fetchResults, fmtEur, type ResultRow } from "@/lib/gauntlet";
import { useDataMode } from "@/lib/useDataMode";
import { CountUp } from "@/components/CountUp";
import { PortfolioMap, type MapPark } from "@/components/PortfolioMap";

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

// Eclipse circumstances from SPEC Appendix A: Zaragoza & Valencia sit in the
// path of totality (100% obscured); Munich gets ~88.8% partial. mx/my are
// art-directed plot coordinates for the stylized map (0..100 × 0..75).
const PARKS: Array<MapPark & { country: string; tag: string }> = [
  { id: "zaragoza", label: "Zaragoza", country: "ES", mw: 50, mx: 27, my: 44, status: "totality", obsc: 100, tag: "In totality · 100% obscured" },
  { id: "valencia", label: "Valencia", country: "ES", mw: 40, mx: 33, my: 54, status: "totality", obsc: 100, tag: "In totality · 100% obscured" },
  { id: "munich", label: "Munich", country: "DE", mw: 30, mx: 73, my: 31, status: "partial", obsc: 88, tag: "Partial · 88% obscured" },
];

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
          {/* Map */}
          <div className="lg:col-span-5">
            <PortfolioMap parks={PARKS} />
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
