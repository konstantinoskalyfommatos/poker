/** Previous/Next paging. The API returns no total, so a full page means "maybe more". */
export function Pager({
  offset,
  limit,
  count,
  onChange,
}: {
  offset: number;
  limit: number;
  count: number;
  onChange: (offset: number) => void;
}) {
  const buttonClass =
    "rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-emerald-400/40 hover:text-emerald-300 disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:text-slate-300";
  return (
    <div className="flex items-center justify-between gap-3 pt-4 text-xs text-slate-500">
      <button
        type="button"
        className={buttonClass}
        disabled={offset === 0}
        onClick={() => onChange(Math.max(0, offset - limit))}
      >
        ← Previous
      </button>
      <span className="font-mono tabular-nums">
        {count === 0 ? "Nothing" : `${offset + 1}–${offset + count}`}
      </span>
      <button
        type="button"
        className={buttonClass}
        disabled={count < limit}
        onClick={() => onChange(offset + limit)}
      >
        Next →
      </button>
    </div>
  );
}
