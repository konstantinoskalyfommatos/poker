import type { ReactNode } from "react";

const TONES = {
  neutral: "border-white/10 bg-white/[0.04] text-slate-300",
  good: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  bad: "border-rose-400/25 bg-rose-400/10 text-rose-300",
} as const;

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
