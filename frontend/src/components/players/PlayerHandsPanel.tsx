import type { PlayerHand } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { Pager } from "../ui/Pager";
import { SelectField } from "../ui/SelectField";
import { Spinner } from "../ui/Spinner";
import { PlayerHandTable } from "./PlayerHandTable";

const PAGE_SIZE = 50;
const RESULT_OPTIONS = [
  { value: "", label: "All" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

export function PlayerHandsPanel({ playerId }: { playerId: number }) {
  const { filters, getParam, setParam } = useUrlQuery();
  const result = getParam("result");
  const offset = Number(getParam("offset") || 0);
  const query = useApi<PlayerHand[]>(`/players/${playerId}/hands`, {
    ...toApiFilters(filters),
    result,
    limit: PAGE_SIZE,
    offset,
  });
  if (query.loading) return <Spinner />;
  if (query.error) return <ErrorNotice error={query.error} onRetry={query.reload} />;
  const rows = query.data ?? [];
  return (
    <Card
      title="Hands"
      actions={
        <SelectField
          label="Result"
          value={result}
          options={RESULT_OPTIONS}
          onChange={(value) => setParam("result", value)}
        />
      }
    >
      <PlayerHandTable rows={rows} />
      <Pager
        offset={offset}
        limit={PAGE_SIZE}
        count={rows.length}
        onChange={(next) => setParam("offset", String(next), true)}
      />
    </Card>
  );
}
