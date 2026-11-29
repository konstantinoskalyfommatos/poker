import type { GraphPoint } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { EquityGraph } from "./EquityGraph";

export function GraphPanel({ site }: { site: string }) {
  const { filters } = useUrlQuery();
  const query = useApi<GraphPoint[]>(`/hero/${site}/graph`, {
    ...toApiFilters(filters),
    limit: 5000,
  });

  return (
    <Card title="Profit curve">
      {query.loading && <Spinner />}
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      {query.data && <EquityGraph points={query.data} />}
    </Card>
  );
}
