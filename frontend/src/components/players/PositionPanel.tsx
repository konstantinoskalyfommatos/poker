import type { PositionStats } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { PositionTable } from "./PositionTable";

export function PositionPanel({ playerId }: { playerId: number }) {
  const { filters } = useUrlQuery();
  const query = useApi<PositionStats[]>(
    `/players/${playerId}/stats/position`,
    toApiFilters(filters),
  );
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  return (
    <Card title="By position">
      <PositionTable rows={query.data ?? []} />
    </Card>
  );
}
