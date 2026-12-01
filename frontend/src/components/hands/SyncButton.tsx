export function SyncButton({
  onSync,
  busy,
}: {
  onSync: () => void;
  busy: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSync}
      disabled={busy}
      className="rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-semibold text-emerald-950 shadow-[0_0_24px_-8px_rgba(52,211,153,0.8)] transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? "Syncing…" : "Sync hands"}
    </button>
  );
}
