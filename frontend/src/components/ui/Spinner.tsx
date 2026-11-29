export function Spinner() {
  return (
    <div className="flex items-center gap-2.5 py-8 text-sm text-slate-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/10 border-t-emerald-400" />
      Loading…
    </div>
  );
}
