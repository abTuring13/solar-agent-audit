import { useEffect, useRef } from "react";
import { animate, useMotionValue, useTransform, motion } from "framer-motion";

interface Props {
  value: number;
  duration?: number;
  prefix?: string;
  className?: string;
  decimals?: number;
}

export function CountUp({ value, duration = 1.6, prefix = "", className, decimals = 0 }: Props) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => prefix + Math.round(v * 10 ** decimals) / 10 ** decimals);
  const formatted = useTransform(rounded, (v) => {
    const n = typeof v === "string" ? v.replace(prefix, "") : "";
    const num = Number(n);
    return prefix + (isNaN(num) ? n : num.toLocaleString("en-US", { maximumFractionDigits: decimals }));
  });
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(mv, value, { duration, ease: [0.22, 1, 0.36, 1] });
    return controls.stop;
  }, [value, duration, mv]);

  return <motion.span ref={ref} className={className}>{formatted}</motion.span>;
}
