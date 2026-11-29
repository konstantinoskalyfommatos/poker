import type { Results } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Spinner } from "../ui/Spinner";
import { ResultsTiles } from "./ResultsTiles";

export function ResultsPanel({ site }: { site: string }) {
  const { filters } = useUrlQuery();
  const query = useApi<Results>(`/hero/${site}/results`, { ...toApiFilters(filters) });

  return (
    <Card title="Results">
      {query.loading && <Spinner />}
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      {query.data && <ResultsTiles results={query.data} />}
    </Card>
  );
}
