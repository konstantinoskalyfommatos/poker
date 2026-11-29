import type { ShowdownHand } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { ShowdownTable } from "./ShowdownTable";

export function ShowdownsPanel({ playerId }: { playerId: number }) {
  const { filters } = useUrlQuery();
  const query = useApi<ShowdownHand[]>(`/players/${playerId}/showdowns`, {
    ...toApiFilters(filters),
    limit: 50,
  });
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  return (
    <Card title="Showdowns">
      <ShowdownTable rows={query.data ?? []} />
    </Card>
  );
}
