import type { Results } from "../../api/types";
import { MoneyText } from "../ui/MoneyText";
import { StatsGrid, type StatItem } from "../ui/StatTile";

export function ResultsTiles({ results }: { results: Results }) {
  const items: StatItem[] = [
    { label: "Hands", value: results.hands },
    { label: "Net", value: <MoneyText amount={results.net} unit="chips" /> },
    { label: "Winrate", value: <MoneyText amount={results.net_bb_per_100} unit="bb100" /> },
    {
      label: "95% interval",
      value:
        results.confidence_low === null || results.confidence_high === null
          ? "—"
          : `${results.confidence_low.toFixed(1)} … ${results.confidence_high.toFixed(1)}`,
      hint: "bb/100, needs 2+ hands",
    },
  ];

  return <StatsGrid items={items} />;
}
