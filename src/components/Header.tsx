import { Link, useRouterState } from "@tanstack/react-router";
import { Shield } from "lucide-react";
import { useDataMode } from "@/lib/useDataMode";

export function Header() {
  const [mode, setMode] = useDataMode();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const nav = [
    { to: "/", label: "Overview" },
    { to: "/leaderboard", label: "Certification" },
    { to: "/arena", label: "Arena" },
    { to: "/agents/llm", label: "Reports" },
  ];

  return (
    <header className="sticky top-0 z-40 glass-strong">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-3.5">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="relative h-8 w-8 rounded-md bg-gradient-to-br from-[--electric] to-[--amber-accent] grid place-items-center shadow-[0_0_24px_-6px_var(--electric)]">
            <Shield className="h-4 w-4 text-[#0a0a0c]" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <div className="font-semibold tracking-tight text-[15px]">Gauntlet</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Audit & Certification</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 p-1 rounded-lg hairline bg-black/30">
          {nav.map((n) => {
            const active = n.to === "/" ? pathname === "/" : pathname.startsWith(n.to.split("/").slice(0, 2).join("/"));
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`px-3.5 py-1.5 text-[13px] rounded-md transition-colors ${
                  active ? "bg-white/8 text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg hairline bg-black/30 text-[11px] uppercase tracking-wider">
            {(["synthetic", "real"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  mode === m ? "bg-[--electric] text-[#0a0a0c] font-semibold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-md hairline bg-black/30">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 pulse-ring" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Live</span>
          </div>
        </div>
      </div>
    </header>
  );
}
