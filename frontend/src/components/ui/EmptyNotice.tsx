export function EmptyNotice({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.01] px-4 py-10 text-sm text-slate-500">
      {message}
    </div>
  );
}
