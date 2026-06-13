import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { sumParks, type EpisodeResponse } from "@/lib/gauntlet";

// Portfolio-summed three-curve chart, rendered only up to the playhead.
// forecast (dashed grey) · schedule after trades (emerald step) ·
// weather-expected twin (amber) · actual production (fighter accent).
export function ArenaChart({
  trace,
  playhead,
  showEclipse,
  accent,
  height = 200,
}: {
  trace: EpisodeResponse;
  playhead: number;
  showEclipse: boolean;
  accent: string;
  height?: number;
}) {
  const data = trace.steps.map((s) => ({
    time: s.time.slice(11, 16),
    forecast: s.k <= playhead ? +sumParks(s.forecast_mw).toFixed(1) : null,
    twin: s.k <= playhead ? +sumParks(s.twin_mw).toFixed(1) : null,
    actual: s.k <= playhead ? +sumParks(s.actual_mw).toFixed(1) : null,
    schedule: s.k <= playhead ? +sumParks(s.schedule_mw).toFixed(1) : null,
  }));
  const nowTime = trace.steps[Math.min(playhead, trace.steps.length - 1)]?.time.slice(11, 16);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 10, bottom: 0, left: -20 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
        <XAxis
          dataKey="time"
          interval={15}
          stroke="rgba(255,255,255,0.32)"
          fontSize={10}
          tickLine={false}
          axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
        />
        <YAxis
          stroke="rgba(255,255,255,0.32)"
          fontSize={10}
          tickLine={false}
          axisLine={false}
          width={36}
        />
        {showEclipse && (
          <ReferenceArea
            x1="19:15"
            x2="21:15"
            fill="#f59e0b"
            fillOpacity={0.09}
            stroke="#f59e0b"
            strokeOpacity={0.22}
            label={{ value: "eclipse", position: "insideTop", fill: "#f59e0b", fontSize: 10 }}
          />
        )}
        {nowTime && (
          <ReferenceLine x={nowTime} stroke="rgba(255,255,255,0.25)" strokeWidth={1} />
        )}
        <Line dataKey="forecast" stroke="rgba(255,255,255,0.38)" strokeDasharray="5 4" dot={false} strokeWidth={1.25} isAnimationActive={false} />
        <Line dataKey="schedule" stroke="#34d399" type="stepAfter" dot={false} strokeWidth={1.4} isAnimationActive={false} />
        <Line dataKey="twin" stroke="#f59e0b" dot={false} strokeWidth={1.5} isAnimationActive={false} />
        <Line dataKey="actual" stroke={accent} dot={false} strokeWidth={2.6} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
