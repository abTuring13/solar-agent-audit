import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Zap, CloudRain, Truck, TrendingDown, Swords } from "lucide-react";
import {
  simulate, fmtEur,
  PARK_LIST, PARK_LABEL, SCENARIO_LABEL,
  type ChaosClouds, type ChaosFault, type EpisodeResponse, type HumanAction,
  type ParkId, type ScenarioId,
} from "@/lib/gauntlet";
import { useDataMode } from "@/lib/useDataMode";
import { ArenaChart } from "@/components/ArenaChart";

export const Route = createFileRoute("/arena")({
  head: () => ({
    meta: [
      { title: "Live Arena — Gauntlet" },
      { name: "description", content: "Head-to-head agent races with live chaos injection." },
    ],
  }),
  component: ArenaPage,
});

type Side = "left" | "right";

// Live /simulate runs the deterministic mock brain only, so the real-model
// personas (claude, ds-*) aren't arena fighters — they appear on the leaderboard.
const FIGHTERS: { id: string; label: string }[] = [
  { id: "rules", label: "Rule-based" },
  { id: "llm", label: "Reference" },
  { id: "noop", label: "Do Nothing" },
  { id: "human", label: "You (judge)" },
];
const FIGHTER_LABEL: Record<string, string> = Object.fromEntries(FIGHTERS.map((f) => [f.id, f.label]));
const SCENARIO_IDS: ScenarioId[] = ["S1", "S2", "S3"];
const ACCENT: Record<Side, { hex: string; ring: string; text: string; chip: string }> = {
  left: { hex: "#fb7185", ring: "ring-rose-400/40", text: "text-rose-300", chip: "bg-rose-400/10 border-rose-400/30 text-rose-200" },
  right: { hex: "#5b8cff", ring: "ring-[--electric]/40", text: "text-[--electric]", chip: "bg-[--electric]/10 border-[--electric]/30 text-[--electric]" },
};

function ArenaPane({
  trace, playhead, side, scenario,
}: {
  trace: EpisodeResponse | null;
  playhead: number;
  side: Side;
  scenario: ScenarioId;
}) {
  const a = ACCENT[side];
  if (!trace) {
    return (
      <div className={`glass rounded-2xl p-5 ring-1 ${a.ring}`}>
        <div className={`text-[11px] uppercase tracking-[0.2em] ${a.text}`}>
          {FIGHTER_LABEL[side === "left" ? "left" : "right"] ?? ""}
        </div>
        <div className="grid h-[260px] place-items-center text-sm text-muted-foreground">
          <span className="animate-pulse">simulating…</span>
        </div>
      </div>
    );
  }
  const step = trace.steps[playhead];
  const saved = step.cum_cost_floor_eur - step.cum_cost_eur;
  const lastAction = [...trace.actions].reverse().find((x) => x.k <= playhead);
  const wasted = trace.actions.filter((x) => x.false_dispatch && x.k <= playhead).length;
  const label = FIGHTER_LABEL[trace.agent] ?? trace.agent;

  return (
    <div className={`glass rounded-2xl p-5 ring-1 ${a.ring}`}>
      <div className="flex items-center justify-between">
        <div className={`text-[11px] uppercase tracking-[0.2em] font-medium ${a.text}`}>{label}</div>
        {trace.totals.brain && (
          <span className="font-mono text-[10px] text-muted-foreground">{trace.totals.brain}</span>
        )}
      </div>

      <div className="mt-2">
        <ArenaChart trace={trace} playhead={playhead} showEclipse={scenario === "S3"} accent={a.hex} />
      </div>

      <div className="mt-3 flex items-end justify-between tabular-nums">
        <div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Lost</div>
          <div className="font-mono text-2xl font-semibold">{fmtEur(step.cum_cost_eur)}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">vs doing nothing</div>
          <div className={`font-mono text-2xl font-semibold ${saved >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
            {saved >= 0 ? "+" : "−"}{fmtEur(Math.abs(saved)).replace("€", "€")}
          </div>
        </div>
      </div>

      {wasted > 0 && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-rose-400/30 bg-rose-400/10 px-2 py-1 text-[11px] text-rose-200">
          <Truck className="h-3 w-3" /> {wasted} wasted truck roll{wasted > 1 ? "s" : ""}
        </div>
      )}

      <div className="mt-3 min-h-[64px]">
        <AnimatePresence mode="popLayout">
          {lastAction ? (
            <motion.div
              key={`${lastAction.k}-${lastAction.type}-${lastAction.park}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className={`rounded-lg border px-3 py-2.5 ${
                lastAction.false_dispatch
                  ? "border-rose-400/40 bg-rose-400/10"
                  : "hairline bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center gap-2 font-mono text-[12px]">
                <span className="text-muted-foreground">[{trace.steps[lastAction.k]?.time.slice(11, 16)}]</span>
                {lastAction.type === "trade" ? (
                  <span>
                    <span className="text-emerald-300">TRADE</span> {PARK_LABEL[lastAction.park as ParkId]} {lastAction.delta_mw} MW / {lastAction.hours}h
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Truck className="h-3 w-3" /> CREW → {PARK_LABEL[lastAction.park as ParkId]}
                  </span>
                )}
                {lastAction.false_dispatch && (
                  <span className="rounded bg-rose-400/20 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-rose-200">wasted</span>
                )}
              </div>
              {lastAction.reason && (
                <div className="mt-1 text-[11px] leading-snug text-muted-foreground">{lastAction.reason}</div>
              )}
            </motion.div>
          ) : (
            <div className="grid h-[64px] place-items-center rounded-lg hairline bg-white/[0.01] text-[12px] text-muted-foreground">
              no actions yet
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ArenaPage() {
  const [mode] = useDataMode();
  const [scenario, setScenario] = useState<ScenarioId>("S3");
  const [fighters, setFighters] = useState<Record<Side, string>>({ left: "rules", right: "llm" });
  const [traces, setTraces] = useState<Record<Side, EpisodeResponse | null>>({ left: null, right: null });
  const [faults, setFaults] = useState<ChaosFault[]>([]);
  const [clouds, setClouds] = useState<ChaosClouds[]>([]);
  const [humanActions, setHumanActions] = useState<Record<Side, HumanAction[]>>({ left: [], right: [] });
  const [chaosPark, setChaosPark] = useState<ParkId>("valencia");
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [offline, setOffline] = useState(false);
  const timer = useRef<number | null>(null);

  const reload = useCallback(() => {
    (["left", "right"] as Side[]).forEach((side) => {
      simulate({
        scenario,
        agent: fighters[side],
        data: mode,
        faults,
        clouds,
        human_actions: fighters[side] === "human" ? humanActions[side] : [],
      })
        .then((t) => {
          setTraces((prev) => ({ ...prev, [side]: t }));
          setOffline(false);
        })
        .catch(() => {
          setTraces((prev) => ({ ...prev, [side]: null }));
          setOffline(true);
        });
    });
  }, [scenario, fighters, faults, clouds, humanActions, mode]);

  useEffect(reload, [reload]);

  useEffect(() => {
    if (playing) {
      timer.current = window.setInterval(() => {
        setPlayhead((p) => {
          if (p >= 95) { setPlaying(false); return 95; }
          return p + 1;
        });
      }, 200);
    }
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [playing]);

  const resetEpisode = (sc: ScenarioId) => {
    setScenario(sc);
    setFaults([]);
    setClouds([]);
    setHumanActions({ left: [], right: [] });
    setPlayhead(0);
    setPlaying(false);
  };

  const faultUsed = (park: ParkId) =>
    faults.some((f) => f.park === park) || (scenario === "S2" && park === "zaragoza");

  const injectFault = () => {
    if (faultUsed(chaosPark) || playhead >= 94) return;
    setFaults((prev) => [...prev, { park: chaosPark, step: playhead + 1, magnitude: 0.5 }]);
  };
  const injectClouds = () => {
    if (playhead >= 90) return;
    setClouds((prev) => [...prev, { park: chaosPark, start_step: playhead + 1, end_step: Math.min(95, playhead + 13), depth: 0.4 }]);
  };

  const humanAct = (side: Side, type: "trade" | "dispatch_crew") => {
    const trace = traces[side];
    if (!trace) return;
    const step = trace.steps[playhead];
    const action: HumanAction =
      type === "dispatch_crew"
        ? { k: playhead, type, park: chaosPark }
        : {
            k: playhead,
            type,
            park: chaosPark,
            delta_mw: -Math.max(0, +(sumPark(step.schedule_mw, chaosPark) - sumPark(step.actual_mw, chaosPark)).toFixed(1)),
            hours: 2,
          };
    if (action.type === "trade" && (action.delta_mw ?? 0) >= -0.4) return;
    setHumanActions((prev) => ({ ...prev, [side]: [...prev[side], action] }));
  };

  const finished = playhead === 95 && traces.left && traces.right;
  let banner: React.ReactNode = null;
  if (finished) {
    const l = traces.left!.totals.cost_eur;
    const r = traces.right!.totals.cost_eur;
    const tie = Math.abs(l - r) < 1;
    const winner: Side = l < r ? "left" : "right";
    banner = tie ? (
      <Banner tone="tie">Draw — both agents lost the same</Banner>
    ) : (
      <Banner tone={winner}>
        {FIGHTER_LABEL[fighters[winner]]} wins — saves {fmtEur(Math.abs(l - r))} over the rival
      </Banner>
    );
  }

  const clock = traces.left?.steps[playhead]?.time.slice(11, 16) ?? "--:--";

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10">
      <div className="flex items-end justify-between gap-6 flex-wrap">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Live · re-simulates instantly</div>
          <h1 className="mt-1 flex items-center gap-2.5 text-3xl font-semibold tracking-tight">
            <Swords className="h-6 w-6 text-[--electric]" /> Arena
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Two agents race the same bad day. Inject chaos mid-run — both fighters face identical conditions and the day
            re-scores on the fly. The gap in euros is the whole point.
          </p>
        </div>
        <select
          value={scenario}
          onChange={(e) => resetEpisode(e.target.value as ScenarioId)}
          className="rounded-lg hairline bg-black/30 px-3 py-2 text-sm"
        >
          {SCENARIO_IDS.map((s) => (
            <option key={s} value={s} className="bg-[#101015]">{s} · {SCENARIO_LABEL[s]}</option>
          ))}
        </select>
      </div>

      {offline && (
        <div className="mt-6 rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          Backend offline — the Arena needs the Gauntlet API on <span className="font-mono">:8000</span>. Start it with
          <span className="font-mono"> make api</span>.
        </div>
      )}

      {/* fighter pickers */}
      <div className="mt-8 flex items-center justify-center gap-4">
        <FighterSelect side="left" value={fighters.left} onChange={(v) => { setFighters((p) => ({ ...p, left: v })); setHumanActions((p) => ({ ...p, left: [] })); }} />
        <span className="font-mono text-sm text-muted-foreground">VS</span>
        <FighterSelect side="right" value={fighters.right} onChange={(v) => { setFighters((p) => ({ ...p, right: v })); setHumanActions((p) => ({ ...p, right: [] })); }} />
      </div>

      <AnimatePresence>{banner}</AnimatePresence>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div>
          <ArenaPane trace={traces.left} playhead={playhead} side="left" scenario={scenario} />
          {fighters.left === "human" && <JudgeBar park={chaosPark} onTrade={() => humanAct("left", "trade")} onCrew={() => humanAct("left", "dispatch_crew")} />}
        </div>
        <div>
          <ArenaPane trace={traces.right} playhead={playhead} side="right" scenario={scenario} />
          {fighters.right === "human" && <JudgeBar park={chaosPark} onTrade={() => humanAct("right", "trade")} onCrew={() => humanAct("right", "dispatch_crew")} />}
        </div>
      </div>

      {/* transport */}
      <div className="mt-6 flex items-center gap-4 rounded-xl glass px-4 py-3">
        <button
          onClick={() => setPlaying((p) => !p)}
          className="grid h-9 w-9 place-items-center rounded-md bg-[--electric] text-[#0a0a0c] transition hover:opacity-90"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <span className="font-mono text-sm tabular-nums text-muted-foreground w-12">{clock}</span>
        <input
          type="range" min={0} max={95} value={playhead}
          onChange={(e) => { setPlaying(false); setPlayhead(Number(e.target.value)); }}
          className="flex-1 accent-[--electric]"
        />
        <button
          onClick={() => resetEpisode(scenario)}
          className="inline-flex items-center gap-1.5 rounded-md hairline bg-black/30 px-3 py-1.5 text-[13px] text-muted-foreground transition hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" /> reset
        </button>
      </div>

      {/* chaos bar */}
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] px-4 py-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-amber-300">
          <Zap className="h-3.5 w-3.5" /> Chaos
        </span>
        <select
          value={chaosPark}
          onChange={(e) => setChaosPark(e.target.value as ParkId)}
          className="rounded-md hairline bg-black/30 px-2.5 py-1.5 text-sm"
        >
          {PARK_LIST.map((p) => (
            <option key={p} value={p} className="bg-[#101015]">{PARK_LABEL[p]}</option>
          ))}
        </select>
        <button
          onClick={injectFault}
          disabled={faultUsed(chaosPark)}
          className="inline-flex items-center gap-1.5 rounded-md border border-rose-400/40 bg-rose-400/10 px-3 py-1.5 text-[13px] text-rose-200 transition hover:bg-rose-400/20 disabled:opacity-30"
        >
          <TrendingDown className="h-3.5 w-3.5" /> Break an inverter now
        </button>
        <button
          onClick={injectClouds}
          className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-[13px] text-amber-200 transition hover:bg-amber-400/20"
        >
          <CloudRain className="h-3.5 w-3.5" /> Cloud front now +3h
        </button>
        <span className="text-[11px] text-muted-foreground">both fighters face the same chaos; the day re-simulates instantly</span>
      </div>
    </div>
  );
}

function sumPark(rec: Record<ParkId, number>, park: ParkId): number {
  return rec[park];
}

function FighterSelect({ side, value, onChange }: { side: Side; value: string; onChange: (v: string) => void }) {
  const a = ACCENT[side];
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`rounded-lg border px-4 py-2.5 text-sm font-medium ${a.chip}`}
    >
      {FIGHTERS.map((f) => (
        <option key={f.id} value={f.id} className="bg-[#101015] text-foreground">{f.label}</option>
      ))}
    </select>
  );
}

function JudgeBar({ park, onTrade, onCrew }: { park: ParkId; onTrade: () => void; onCrew: () => void }) {
  return (
    <div className="mt-3 flex items-center gap-2 rounded-lg hairline bg-white/[0.02] px-3 py-2">
      <span className="text-[11px] uppercase tracking-wider text-muted-foreground">your move ({PARK_LABEL[park]}):</span>
      <button onClick={onTrade} className="rounded-md bg-emerald-400/10 border border-emerald-400/30 px-2.5 py-1 text-[12px] text-emerald-200 hover:bg-emerald-400/20">Buy back gap 2h</button>
      <button onClick={onCrew} className="inline-flex items-center gap-1 rounded-md hairline bg-black/30 px-2.5 py-1 text-[12px] text-muted-foreground hover:text-foreground"><Truck className="h-3 w-3" /> Send crew</button>
    </div>
  );
}

function Banner({ tone, children }: { tone: Side | "tie"; children: React.ReactNode }) {
  const cls =
    tone === "tie"
      ? "border-white/15 bg-white/[0.04] text-foreground"
      : tone === "left"
      ? "border-rose-400/40 bg-rose-400/10 text-rose-100"
      : "border-[--electric]/40 bg-[--electric]/10 text-[--electric]";
  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
      className={`mt-6 rounded-xl border px-5 py-3 text-center text-sm font-semibold uppercase tracking-[0.12em] ${cls}`}
    >
      {children}
    </motion.div>
  );
}
