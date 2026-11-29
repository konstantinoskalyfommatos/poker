import type { Health } from "../../api/types";
import { useApi } from "../../api/useApi";
import { formatCount } from "../../lib/format";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";

export function HealthPanel() {
  const { data, error, loading, reload } = useApi<Health>("/health");

  if (loading) return <Spinner />;
  if (error) return <ErrorNotice error={error} onRetry={reload} />;

  return (
    <Card title="Database">
      <div className="font-mono text-5xl font-medium tracking-tight text-slate-50 tabular-nums">
        {formatCount(data?.hands ?? 0)}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-sm text-slate-400">hands imported</span>
        <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-400/80">
          <span className="h-1 w-1 rounded-full bg-emerald-400" />
          live
        </span>
      </div>
    </Card>
  );
}
