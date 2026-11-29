import type { StreetStats } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { StreetTable } from "./StreetTable";

export function StreetPanel({ playerId }: { playerId: number }) {
  const { filters } = useUrlQuery();
  const query = useApi<StreetStats[]>(`/players/${playerId}/stats/street`, toApiFilters(filters));
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  return (
    <Card title="By street">
      <StreetTable rows={query.data ?? []} />
    </Card>
  );
}
