import type { TimeseriesPoint } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { SelectField } from "../ui/SelectField";
import { Spinner } from "../ui/Spinner";
import { TimeseriesTable } from "./TimeseriesTable";

const BUCKETS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export function TimeseriesPanel({ playerId }: { playerId: number }) {
  const { filters, getParam, setParam } = useUrlQuery();
  const bucket = getParam("bucket") || "day";
  const query = useApi<TimeseriesPoint[]>(`/players/${playerId}/stats/timeseries`, {
    ...toApiFilters(filters),
    bucket,
  });
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  return (
    <Card
      title="Over time"
      actions={
        <SelectField
          label="Group by"
          value={bucket}
          options={BUCKETS}
          onChange={(value) => setParam("bucket", value, true)}
        />
      }
    >
      <TimeseriesTable rows={query.data ?? []} />
    </Card>
  );
}
