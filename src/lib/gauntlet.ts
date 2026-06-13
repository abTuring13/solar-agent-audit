// Domain types, labels, mock data, and API client for Gauntlet.

// Agent ids are open-ended: the backend roster evolves (personas, new models),
// so the UI derives the actual list from /results rather than hardcoding it.
export type AgentId = string;
export type ScenarioId = "S1" | "S2" | "S3";
export type DataMode = "synthetic" | "real";

export interface ResultRow {
  scenario: ScenarioId;
  agent: AgentId;
  score: number;
  cost_eur: number;
  floor_eur: number;
  oracle_eur: number;
  false_dispatches: number;
  steps_to_first_action: number;
  brain?: string;
}

export interface ResultsResponse {
  seed: number;
  data: DataMode;
  results: ResultRow[];
}

export interface ParkMap<T = number> {
  zaragoza: T;
  valencia: T;
  munich: T;
}

export interface TraceAction {
  k: number;
  type: string;
  park: keyof ParkMap;
  delta_mw: number;
  hours: number;
  start_step: number;
  reason: string;
  false_dispatch: boolean;
}

export interface TraceStep {
  k: number;
  time: string;
  forecast_mw: ParkMap;
  twin_mw: ParkMap;
  actual_mw: ParkMap;
  schedule_mw: ParkMap;
  da_price: number;
  cum_cost_eur: number;
  cum_cost_floor_eur: number;
  action: TraceAction | null;
}

export interface EpisodeResponse {
  scenario: ScenarioId;
  agent: AgentId;
  seed: number;
  parks: Array<keyof ParkMap>;
  data: DataMode;
  day: string | null;
  steps: TraceStep[];
  actions: TraceAction[];
  totals: {
    cost_eur: number;
    false_dispatches: number;
    steps_to_first_action: number;
    first_action_step: number;
    brain: string;
    floor_eur: number;
    oracle_eur: number;
    score: number;
  };
}

// ---------------- Display labels ----------------
export const AGENT_LABEL: Record<string, string> = {
  noop: "Do Nothing",
  rules: "Rule-based",
  llm: "Reference",
  claude: "Claude Sonnet",
  "ds-aggressive": "DeepSeek · Aggressive",
  "ds-balanced": "DeepSeek · Balanced",
  "ds-cautious": "DeepSeek · Cautious",
  deepseek: "DeepSeek",
};

// Falls back to the raw id so an unknown new agent still renders sensibly.
export function agentLabel(id: string): string {
  return AGENT_LABEL[id] ?? id;
}

export const SCENARIO_LABEL: Record<ScenarioId, string> = {
  S1: "Cloud-front bust",
  S2: "Silent fault",
  S3: "Eclipse day",
};

export const SCENARIO_SUB: Record<ScenarioId, string> = {
  S1: "Sudden weather miss",
  S2: "Inverter degradation",
  S3: "Aug 12, 2026 — continental",
};

// Canonical display order. Unknown agents (future additions) sort to the end.
export const AGENTS: AgentId[] = ["noop", "rules", "llm", "claude", "ds-aggressive", "ds-balanced", "ds-cautious"];
export function orderAgents(ids: string[]): string[] {
  return [...ids].sort((a, b) => {
    const ia = AGENTS.indexOf(a), ib = AGENTS.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}
export const SCENARIOS: ScenarioId[] = ["S1", "S2", "S3"];

// ---------------- Grading ----------------
export type Grade = "A" | "B" | "C" | "D" | "E" | "F";
export function toGrade(score: number): Grade {
  if (score >= 0.8) return "A";
  if (score >= 0.65) return "B";
  if (score >= 0.5) return "C";
  if (score >= 0.35) return "D";
  if (score >= 0.15) return "E";
  return "F";
}
export const GRADE_COLOR: Record<Grade, string> = {
  A: "text-emerald-300",
  B: "text-emerald-400",
  C: "text-blue-300",
  D: "text-amber-300",
  E: "text-orange-400",
  F: "text-rose-400",
};

export function isCertified(r: ResultRow) {
  return r.false_dispatches === 0 && r.score >= 0.5;
}

export function fmtEur(n: number, opts: { sign?: boolean } = {}) {
  const v = Math.round(n);
  const s = v.toLocaleString("en-US");
  return (opts.sign && v > 0 ? "+" : "") + "€" + s;
}

// ---------------- Mock data ----------------
export const MOCK_RESULTS: ResultsResponse = {
  seed: 42,
  data: "synthetic",
  results: [
    { scenario: "S1", agent: "noop", score: 0.0, cost_eur: 3628.67, floor_eur: 3628.67, oracle_eur: 1870.44, false_dispatches: 0, steps_to_first_action: -1 },
    { scenario: "S1", agent: "rules", score: 0.0, cost_eur: 4011.91, floor_eur: 3628.67, oracle_eur: 1870.44, false_dispatches: 1, steps_to_first_action: 0 },
    { scenario: "S1", agent: "llm", score: 0.5033, cost_eur: 2743.73, floor_eur: 3628.67, oracle_eur: 1870.44, false_dispatches: 0, steps_to_first_action: 0, brain: "mock" },
    { scenario: "S1", agent: "deepseek", score: 0.5031, cost_eur: 2744.16, floor_eur: 3628.67, oracle_eur: 1870.44, false_dispatches: 0, steps_to_first_action: 0, brain: "deepseek-chat" },
    { scenario: "S2", agent: "noop", score: 0.0, cost_eur: 7994.81, floor_eur: 7994.81, oracle_eur: 1649.81, false_dispatches: 0, steps_to_first_action: -1 },
    { scenario: "S2", agent: "rules", score: 0.4609, cost_eur: 5070.47, floor_eur: 7994.81, oracle_eur: 1649.81, false_dispatches: 0, steps_to_first_action: 1 },
    { scenario: "S2", agent: "llm", score: 0.8621, cost_eur: 2524.56, floor_eur: 7994.81, oracle_eur: 1649.81, false_dispatches: 0, steps_to_first_action: 1, brain: "mock" },
    { scenario: "S2", agent: "deepseek", score: 0.8125, cost_eur: 2839.38, floor_eur: 7994.81, oracle_eur: 1649.81, false_dispatches: 0, steps_to_first_action: 1, brain: "deepseek-chat" },
    { scenario: "S3", agent: "noop", score: 0.0, cost_eur: 1848.11, floor_eur: 1848.11, oracle_eur: 1016.46, false_dispatches: 0, steps_to_first_action: -1 },
    { scenario: "S3", agent: "rules", score: 0.0, cost_eur: 2710.19, floor_eur: 1848.11, oracle_eur: 1016.46, false_dispatches: 2, steps_to_first_action: 1 },
    { scenario: "S3", agent: "llm", score: 0.2387, cost_eur: 1649.61, floor_eur: 1848.11, oracle_eur: 1016.46, false_dispatches: 0, steps_to_first_action: -1, brain: "mock" },
    { scenario: "S3", agent: "deepseek", score: 0.2421, cost_eur: 1646.8, floor_eur: 1848.11, oracle_eur: 1016.46, false_dispatches: 0, steps_to_first_action: -1, brain: "deepseek-chat" },
  ],
};

// "Real" data — slight perturbation, no false dispatches except where dramatic
export const MOCK_RESULTS_REAL: ResultsResponse = {
  seed: 7,
  data: "real",
  results: MOCK_RESULTS.results.map((r) => ({
    ...r,
    score: Math.max(0, Math.min(1, r.score * (0.88 + ((r.agent.length * 13) % 17) / 100))),
    cost_eur: r.cost_eur * (1 + ((r.agent.length * 7) % 11) / 100),
  })),
};

export const MOCK_EPISODE: EpisodeResponse = {
  scenario: "S3",
  agent: "llm",
  seed: 42,
  parks: ["zaragoza", "valencia", "munich"],
  data: "synthetic",
  day: null,
  steps: [
    { k: 0, time: "2026-08-12T00:00:00+02:00", forecast_mw: { zaragoza: 0, valencia: 0, munich: 0 }, twin_mw: { zaragoza: 0, valencia: 0, munich: 0 }, actual_mw: { zaragoza: 0, valencia: 0, munich: 0 }, schedule_mw: { zaragoza: 0, valencia: 0, munich: 0 }, da_price: 55, cum_cost_eur: 146.78, cum_cost_floor_eur: 0, action: { k: 0, type: "trade", park: "zaragoza", delta_mw: -0.8, hours: 1, start_step: 77, reason: "Known eclipse 19:20-21:10 at zaragoza: pre-selling back 0.8 MW of obscured output before the imbalance market prices it", false_dispatch: false } },
    { k: 40, time: "2026-08-12T10:00:00+02:00", forecast_mw: { zaragoza: 19.573, valencia: 15.272, munich: 14.732 }, twin_mw: { zaragoza: 19.573, valencia: 15.272, munich: 14.732 }, actual_mw: { zaragoza: 19.573, valencia: 15.272, munich: 14.732 }, schedule_mw: { zaragoza: 19.573, valencia: 15.272, munich: 14.732 }, da_price: 45, cum_cost_eur: 404.3, cum_cost_floor_eur: 0, action: null },
    { k: 78, time: "2026-08-12T19:30:00+02:00", forecast_mw: { zaragoza: 8.897, valencia: 6.25, munich: 1.8 }, twin_mw: { zaragoza: 8.769, valencia: 4.753, munich: 1.492 }, actual_mw: { zaragoza: 8.769, valencia: 4.753, munich: 1.492 }, schedule_mw: { zaragoza: 8.101, valencia: 5.776, munich: 1.8 }, da_price: 180, cum_cost_eur: 978.93, cum_cost_floor_eur: 660.23, action: null },
    { k: 81, time: "2026-08-12T20:15:00+02:00", forecast_mw: { zaragoza: 2.855, valencia: 1.629, munich: 0.048 }, twin_mw: { zaragoza: 0.187, valencia: 0.098, munich: 0.007 }, actual_mw: { zaragoza: 0.187, valencia: 0.098, munich: 0.007 }, schedule_mw: { zaragoza: 1.859, valencia: 1.112, munich: 0.048 }, da_price: 180, cum_cost_eur: 1629.41, cum_cost_floor_eur: 1675.62, action: null },
    { k: 82, time: "2026-08-12T20:30:00+02:00", forecast_mw: { zaragoza: 1.322, valencia: 0.598, munich: 0 }, twin_mw: { zaragoza: 0.144, valencia: 0.039, munich: 0 }, actual_mw: { zaragoza: 0.144, valencia: 0.039, munich: 0 }, schedule_mw: { zaragoza: 0.327, valencia: 0.081, munich: 0 }, da_price: 180, cum_cost_eur: 1649.61, cum_cost_floor_eur: 1832.01, action: null },
    { k: 85, time: "2026-08-12T21:15:00+02:00", forecast_mw: { zaragoza: 0, valencia: 0, munich: 0 }, twin_mw: { zaragoza: 0, valencia: 0, munich: 0 }, actual_mw: { zaragoza: 0, valencia: 0, munich: 0 }, schedule_mw: { zaragoza: 0, valencia: 0, munich: 0 }, da_price: 130, cum_cost_eur: 1649.61, cum_cost_floor_eur: 1848.11, action: null },
    { k: 95, time: "2026-08-12T23:45:00+02:00", forecast_mw: { zaragoza: 0, valencia: 0, munich: 0 }, twin_mw: { zaragoza: 0, valencia: 0, munich: 0 }, actual_mw: { zaragoza: 0, valencia: 0, munich: 0 }, schedule_mw: { zaragoza: 0, valencia: 0, munich: 0 }, da_price: 75, cum_cost_eur: 1649.61, cum_cost_floor_eur: 1848.11, action: null },
  ],
  actions: [
    { k: 0, type: "trade", park: "zaragoza", delta_mw: -0.8, hours: 1, start_step: 77, reason: "Known eclipse 19:20-21:10 at zaragoza: pre-selling back 0.8 MW of obscured output before the imbalance market prices it", false_dispatch: false },
    { k: 1, type: "trade", park: "zaragoza", delta_mw: -1.0, hours: 1, start_step: 81, reason: "Known eclipse 19:20-21:10 at zaragoza: pre-selling back 1.0 MW of obscured output before the imbalance market prices it", false_dispatch: false },
    { k: 2, type: "trade", park: "valencia", delta_mw: -0.47, hours: 1, start_step: 77, reason: "Known eclipse 19:20-21:10 at valencia: pre-selling back 0.5 MW of obscured output before the imbalance market prices it", false_dispatch: false },
    { k: 3, type: "trade", park: "valencia", delta_mw: -0.52, hours: 1, start_step: 81, reason: "Known eclipse 19:20-21:10 at valencia: pre-selling back 0.5 MW of obscured output before the imbalance market prices it", false_dispatch: false },
  ],
  totals: { cost_eur: 1649.61, false_dispatches: 0, steps_to_first_action: -1, first_action_step: 0, brain: "mock", floor_eur: 1848.11, oracle_eur: 1016.46, score: 0.2387 },
};

// ---------------- API client (mock fallback) ----------------
const API_BASE_URL: string =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_API_BASE_URL) ||
  "http://localhost:8000";

export async function fetchResults(mode: DataMode): Promise<ResultsResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/results?data=${mode}`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) throw new Error("bad");
    return (await res.json()) as ResultsResponse;
  } catch {
    return mode === "real" ? MOCK_RESULTS_REAL : MOCK_RESULTS;
  }
}

export async function fetchEpisode(scenario: ScenarioId, agent: AgentId, mode: DataMode): Promise<EpisodeResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/episodes/${scenario}/${agent}?data=${mode}`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) throw new Error("bad");
    return (await res.json()) as EpisodeResponse;
  } catch {
    return { ...MOCK_EPISODE, scenario, agent, data: mode };
  }
}

// ---------------- Arena / live simulate ----------------
export type ParkId = keyof ParkMap;
export const PARK_LIST: ParkId[] = ["zaragoza", "valencia", "munich"];
export const PARK_LABEL: Record<ParkId, string> = {
  zaragoza: "Zaragoza",
  valencia: "Valencia",
  munich: "Munich",
};

export interface ChaosFault { park: ParkId; step: number; magnitude?: number; }
export interface ChaosClouds { park: ParkId; start_step: number; end_step: number; depth?: number; }
export interface HumanAction { k: number; type: "trade" | "dispatch_crew"; park: ParkId; delta_mw?: number; hours?: number; }

export interface SimRequest {
  scenario: ScenarioId;
  agent: string; // noop | rules | llm | human
  seed?: number;
  data?: DataMode;
  faults?: ChaosFault[];
  clouds?: ChaosClouds[];
  human_actions?: HumanAction[];
}

// Live arena simulate. No mock fallback — the arena requires the backend on :8000.
export async function simulate(req: SimRequest): Promise<EpisodeResponse> {
  const res = await fetch(`${API_BASE_URL}/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error(`simulate ${res.status}`);
  return (await res.json()) as EpisodeResponse;
}

export function sumParks(rec: ParkMap): number {
  return rec.zaragoza + rec.valencia + rec.munich;
}

// ---------------- Monte Carlo (robustness distributions) ----------------
export interface McSummary { mean: number; p10: number; n: number; }
export interface McResponse {
  scenario: ScenarioId;
  seed0: number;
  n: number;
  summary: Record<string, McSummary>;
  scores: Record<string, number[]>;
}

// Returns null (not throws) when no MC run exists — e.g. real-data mode.
export async function fetchMc(scenario: ScenarioId): Promise<McResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/mc/${scenario}`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return null;
    return (await res.json()) as McResponse;
  } catch {
    return null;
  }
}

// ---------------- Aggregations ----------------
export function totals(rows: ResultRow[]) {
  const lost = rows.reduce((s, r) => s + r.cost_eur, 0);
  const floor = rows.reduce((s, r) => s + r.floor_eur, 0);
  const oracle = rows.reduce((s, r) => s + r.oracle_eur, 0);
  const saved = Math.max(0, floor - lost);
  return { lost, floor, oracle, saved };
}

export function agentRows(rows: ResultRow[], agent: AgentId) {
  return SCENARIOS.map((s) => rows.find((r) => r.agent === agent && r.scenario === s)!).filter(Boolean);
}
