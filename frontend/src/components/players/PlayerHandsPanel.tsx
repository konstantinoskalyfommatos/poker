import type { PlayerHand } from "../../api/types";
import { useApi } from "../../api/useApi";
import { toApiFilters, useUrlQuery } from "../../lib/filters";
import { Card } from "../ui/Card";
import { ErrorNotice } from "../ui/ErrorNotice";
import { LoadingArea } from "../ui/LoadingArea";
import { Pager } from "../ui/Pager";
import { SelectField } from "../ui/SelectField";
import { PlayerHandTable } from "./PlayerHandTable";

const PAGE_SIZE = 50;
const RESULT_OPTIONS = [
  { value: "", label: "All" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

export function PlayerHandsPanel({ playerPath }: { playerPath: string }) {
  const { filters, getParam, setParam } = useUrlQuery();
  const result = getParam("result");
  const offset = Number(getParam("offset") || 0);
  const query = useApi<PlayerHand[]>(`${playerPath}/hands`, {
    ...toApiFilters(filters),
    result,
    limit: PAGE_SIZE,
    offset,
  });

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
      {query.error && <ErrorNotice error={query.error} onRetry={query.reload} />}
      <LoadingArea loading={query.loading}>
        {query.data && (
          <>
            <PlayerHandTable rows={query.data} />
            <Pager
              offset={offset}
              limit={PAGE_SIZE}
              count={query.data.length}
              onChange={(next) => setParam("offset", String(next), true)}
            />
          </>
        )}
      </LoadingArea>
    </Card>
  );
}
