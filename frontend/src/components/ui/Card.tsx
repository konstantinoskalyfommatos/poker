import type { ReactNode } from "react";

export function Card({
  title,
  actions,
  children,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset]">
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && (
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                {title}
              </h2>
            </div>
          )}
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}
