import { motion } from "framer-motion";

export interface MapPark {
  id: string;
  label: string;
  mw: number;
  mx: number; // plot x in 0..100
  my: number; // plot y in 0..75
  status: "totality" | "partial";
  obsc: number;
}

// Stylized technical map of the portfolio: faint land masses (Iberia, France,
// Germany), a lat/lon graticule, the Aug-12 path-of-totality band sweeping across
// northern Iberia, a portfolio network linking the sites, and glowing labeled
// markers coloured by eclipse severity. Coordinates are art-directed (not a true
// projection) for visual coherence on a 100×75 canvas.
export function PortfolioMap({ parks }: { parks: MapPark[] }) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#08080b]">
      <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="totalGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(245,158,11,0.9)" />
            <stop offset="100%" stopColor="rgba(245,158,11,0)" />
          </radialGradient>
          <radialGradient id="partialGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(91,140,255,0.9)" />
            <stop offset="100%" stopColor="rgba(91,140,255,0)" />
          </radialGradient>
          <linearGradient id="totalityBand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(245,158,11,0)" />
            <stop offset="45%" stopColor="rgba(245,158,11,0.14)" />
            <stop offset="55%" stopColor="rgba(245,158,11,0.14)" />
            <stop offset="100%" stopColor="rgba(245,158,11,0)" />
          </linearGradient>
        </defs>

        {/* graticule */}
        {Array.from({ length: 9 }, (_, i) => (i + 1) * 10).map((v) => (
          <line key={"h" + v} x1="0" y1={v * 0.75} x2="100" y2={v * 0.75} stroke="rgba(255,255,255,0.035)" strokeWidth="0.15" />
        ))}
        {Array.from({ length: 9 }, (_, i) => (i + 1) * 10).map((v) => (
          <line key={"v" + v} x1={v} y1="0" x2={v} y2="75" stroke="rgba(255,255,255,0.035)" strokeWidth="0.15" />
        ))}

        {/* land masses */}
        {/* Iberia */}
        <path
          d="M10,46 Q9,38 16,35 Q24,32 33,34 Q40,35 41,41 Q42,48 38,53 Q33,59 24,59 Q15,58 11,52 Q9,49 10,46 Z"
          fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.14)" strokeWidth="0.3" strokeLinejoin="round"
        />
        {/* France */}
        <path
          d="M40,28 Q47,25 54,27 Q58,30 56,36 Q54,42 47,44 Q42,45 40,41 Q38,34 40,28 Z"
          fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.1)" strokeWidth="0.28" strokeLinejoin="round"
        />
        {/* Germany */}
        <path
          d="M64,18 Q70,15 77,18 Q82,21 81,28 Q80,36 74,40 Q68,42 65,36 Q62,28 64,18 Z"
          fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.14)" strokeWidth="0.3" strokeLinejoin="round"
        />

        {/* path of totality band (sweeps NW→SE across northern Iberia) */}
        <g style={{ mixBlendMode: "screen" }}>
          <polygon points="2,30 16,22 46,62 32,70" fill="url(#totalityBand)" />
          <line x1="9" y1="26" x2="39" y2="66" stroke="rgba(245,158,11,0.35)" strokeWidth="0.25" strokeDasharray="1.5 1.5" />
        </g>

        {/* portfolio network */}
        {parks.map((p, i) => {
          const q = parks[(i + 1) % parks.length];
          return (
            <line key={"net" + p.id} x1={p.mx} y1={p.my} x2={q.mx} y2={q.my}
              stroke="rgba(91,140,255,0.16)" strokeWidth="0.2" strokeDasharray="1 1.2" />
          );
        })}

        {/* markers */}
        {parks.map((p) => {
          const total = p.status === "totality";
          const c = total ? "245,158,11" : "91,140,255";
          return (
            <g key={p.id}>
              <circle cx={p.mx} cy={p.my} r="6" fill={`url(#${total ? "totalGlow" : "partialGlow"})`} opacity="0.5" />
              <circle cx={p.mx} cy={p.my} r="2.4" fill="none" stroke={`rgba(${c},0.5)`} strokeWidth="0.3">
                <animate attributeName="r" values="2.4;5;2.4" dur="2.6s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.6;0;0.6" dur="2.6s" repeatCount="indefinite" />
              </circle>
              <circle cx={p.mx} cy={p.my} r="1.3" fill={`rgb(${c})`} stroke="#0a0a0c" strokeWidth="0.3" />
            </g>
          );
        })}
      </svg>

      {/* HTML marker labels (crisper text than SVG) */}
      {parks.map((p) => {
        const total = p.status === "totality";
        return (
          <motion.div
            key={p.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="absolute -translate-y-1/2"
            style={{ left: `${p.mx}%`, top: `${(p.my / 75) * 100}%`, transform: `translate(8px, -50%)` }}
          >
            <div className="whitespace-nowrap">
              <div className="text-[10px] font-medium leading-tight text-foreground/90">{p.label}</div>
              <div className={`font-mono text-[8.5px] tabular-nums ${total ? "text-amber-300/90" : "text-[--electric]"}`}>
                {p.mw} MW · {p.obsc}%
              </div>
            </div>
          </motion.div>
        );
      })}

      {/* country labels */}
      <div className="pointer-events-none absolute inset-0 text-[8px] uppercase tracking-[0.2em] text-muted-foreground/45">
        <span className="absolute" style={{ left: "16%", top: "70%" }}>España</span>
        <span className="absolute" style={{ left: "62%", top: "12%" }}>Deutschland</span>
      </div>

      <div className="absolute left-3 top-3 flex items-center gap-1.5 text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> Path of totality · Aug 12
      </div>
    </div>
  );
}
