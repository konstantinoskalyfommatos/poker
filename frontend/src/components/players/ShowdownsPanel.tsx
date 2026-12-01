import type { ShowdownHand } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { ShowdownTable } from "./ShowdownTable";

export function ShowdownsPanel({ playerPath }: { playerPath: string }) {
  const { filters } = useUrlQuery();
  const query = useApi<ShowdownHand[]>(`${playerPath}/showdowns`, {
    ...toApiFilters(filters),
    limit: 50,
  });
  return (
    <Card title="Showdowns">
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && <ShowdownTable rows={query.data} />}
      </LoadingArea>
    </Card>
  );
}
