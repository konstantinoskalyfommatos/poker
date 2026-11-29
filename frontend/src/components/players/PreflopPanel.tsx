import type { PreflopGridCell } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { PreflopGrid } from "./PreflopGrid";

export function PreflopPanel({ playerId }: { playerId: number }) {
  const { filters } = useUrlQuery();
  const query = useApi<PreflopGridCell[]>(
    `/players/${playerId}/preflop-grid`,
    toApiFilters(filters),
  );
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  return (
    <Card title="Starting hands">
      <PreflopGrid cells={query.data ?? []} />
    </Card>
  );
}
