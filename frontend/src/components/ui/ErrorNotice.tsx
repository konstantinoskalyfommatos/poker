export function ErrorNotice({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-4 py-3 text-sm text-rose-200">
      <div className="flex items-center gap-2.5">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
        <span>{error.message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg border border-rose-400/25 px-2.5 py-1 text-xs text-rose-200 transition-colors hover:border-rose-300/50 hover:bg-rose-400/10"
        >
          Retry
        </button>
      )}
    </div>
  );
}
