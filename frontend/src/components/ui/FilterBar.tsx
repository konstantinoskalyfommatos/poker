import type { ReactNode } from "react";

/** The filter fields plus one submit button: Enter submits, like the button. */
export function FilterBar({
  children,
  submitLabel,
  canSubmit,
  onSubmit,
  onClear,
}: {
  children: ReactNode;
  submitLabel: string;
  canSubmit: boolean;
  onSubmit: () => void;
  onClear: () => void;
}) {
  return (
    <form
      className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) onSubmit();
      }}
    >
      <div className="flex flex-wrap items-end gap-2.5 [&>label]:w-32 [&>label:has(input[type=date])]:w-40">
        {children}
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-400 transition-colors hover:border-rose-400/30 hover:text-rose-300"
          >
            Clear
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-emerald-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
