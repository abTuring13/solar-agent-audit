import { useEffect, useState } from "react";
import type { DataMode } from "./gauntlet";

const KEY = "gauntlet:data-mode";

export function useDataMode(): [DataMode, (m: DataMode) => void] {
  const [mode, setMode] = useState<DataMode>("synthetic");
  useEffect(() => {
    const stored = typeof window !== "undefined" ? (localStorage.getItem(KEY) as DataMode | null) : null;
    if (stored === "synthetic" || stored === "real") setMode(stored);
    const onStorage = () => {
      const v = localStorage.getItem(KEY) as DataMode | null;
      if (v === "synthetic" || v === "real") setMode(v);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("gauntlet:mode", onStorage as EventListener);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("gauntlet:mode", onStorage as EventListener);
    };
  }, []);
  const set = (m: DataMode) => {
    localStorage.setItem(KEY, m);
    setMode(m);
    window.dispatchEvent(new Event("gauntlet:mode"));
  };
  return [mode, set];
}
