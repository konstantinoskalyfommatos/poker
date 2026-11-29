import type { StatValue } from "../../api/types";
import { formatPercent } from "../../lib/format";

/** "23.4%" plus a dim sample size. Shows "—" when the API had no chances. */
export function PercentText({
  stat,
  showSample = true,
}: {
  stat: StatValue;
  showSample?: boolean;
}) {
  return (
    <span className="font-mono tabular-nums">
      {formatPercent(stat.value)}
      {showSample && stat.opportunities > 0 && (
        <span className="ml-1 text-[10px] font-normal text-slate-500">
          /{stat.opportunities}
        </span>
      )}
    </span>
  );
}
