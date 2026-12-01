import { Fragment } from "react";

import type { PreflopGridCell } from "../../api/types";
import { formatCount } from "../../lib/format";

const RANKS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];

const EMPTY_TONE = "bg-white/[0.03] text-slate-600";
const SMALL_SAMPLE_TONE = "bg-white/[0.06] text-slate-500";

/** Below this many hands, bb/100 is too noisy to show or colour by. */
const MIN_PROFIT_HANDS = 10;

export type GridMetric = "profit" | "activity";

/** 13x13 order: row = higher rank, column = lower. AA, AKs, AKo, ... */
function getCellName(row: number, column: number): string {
  if (row === column) return RANKS[row] + RANKS[row];
  if (row < column) return RANKS[row] + RANKS[column] + "s";
  return RANKS[column] + RANKS[row] + "o";
}

/** "1 hand" / "12 hands" */
function formatHands(hands: number): string {
  return `${formatCount(hands)} ${hands === 1 ? "hand" : "hands"}`;
}

/** Profit: green when the hand wins chips, red when it loses them. */
function getProfitTone(cell: PreflopGridCell | undefined): string {
  if (!cell || cell.hands === 0) return EMPTY_TONE;
  if (cell.hands < MIN_PROFIT_HANDS) return SMALL_SAMPLE_TONE;
  if (cell.net_bb_per_100 >= 100) return "bg-emerald-700 text-emerald-50";
  if (cell.net_bb_per_100 >= 0) return "bg-emerald-900 text-emerald-200";
  if (cell.net_bb_per_100 >= -100) return "bg-rose-900 text-rose-200";
  return "bg-rose-700 text-rose-50";
}

/** Activity: the more often a hand was dealt, the stronger its shade. */
function getActivityTone(cell: PreflopGridCell | undefined, mostPlayed: number): string {
  if (!cell || cell.hands === 0) return EMPTY_TONE;
  const share = cell.hands / mostPlayed;
  if (share >= 0.75) return "bg-emerald-700 text-emerald-50";
  if (share >= 0.5) return "bg-emerald-800 text-emerald-100";
  if (share >= 0.25) return "bg-emerald-900 text-emerald-200";
  return "bg-emerald-950 text-emerald-300";
}

function getCellTitle(
  name: string,
  cell: PreflopGridCell | undefined,
  metric: GridMetric,
): string {
  if (!cell) return name;
  if (metric === "activity") return `${name}: ${formatHands(cell.hands)}`;
  if (cell.hands < MIN_PROFIT_HANDS) {
    return `${name}: ${formatHands(cell.hands)} (too few to judge)`;
  }
  return `${name}: ${formatHands(cell.hands)}, ${cell.net_bb_per_100} bb/100`;
}

function GridLegend({ metric, mostPlayed }: { metric: GridMetric; mostPlayed: number }) {
  const swatch = "h-3 w-3 rounded-[3px]";
  if (metric === "activity") {
    return (
      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
        <span>Played rarely</span>
        <span className={`${swatch} bg-emerald-950`} />
        <span className={`${swatch} bg-emerald-900`} />
        <span className={`${swatch} bg-emerald-800`} />
        <span className={`${swatch} bg-emerald-700`} />
        <span>often — up to {formatCount(mostPlayed)} hands</span>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
      <span className={`${swatch} bg-rose-700`} />
      <span>−100</span>
      <span className={`${swatch} bg-rose-900`} />
      <span className={`${swatch} bg-emerald-900`} />
      <span>0</span>
      <span className={`${swatch} bg-emerald-700`} />
      <span>+100 bb/100</span>
      <span className={`${swatch} ${SMALL_SAMPLE_TONE}`} />
      <span>too few hands</span>
    </div>
  );
}

export function PreflopGrid({
  cells,
  metric,
}: {
  cells: PreflopGridCell[];
  metric: GridMetric;
}) {
  const byName = new Map(cells.map((cell) => [cell.cell, cell]));
  const mostPlayed = Math.max(1, ...cells.map((cell) => cell.hands));

  /** The colour of a cell, in the metric the user picked. */
  function getTone(cell: PreflopGridCell | undefined): string {
    return metric === "activity" ? getActivityTone(cell, mostPlayed) : getProfitTone(cell);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-0.5">
        <div className="aspect-square" />
        {RANKS.map((rank) => (
          <div
            key={`head-${rank}`}
            className="grid aspect-square place-items-center text-[10px] text-slate-600"
          >
            {rank}
          </div>
        ))}
        {RANKS.map((rowRank, row) => (
          <Fragment key={`row-${rowRank}`}>
            <div className="grid aspect-square place-items-center text-[10px] text-slate-600">
              {rowRank}
            </div>
            {RANKS.map((_, column) => {
              const name = getCellName(row, column);
              const cell = byName.get(name);
              return (
                <div
                  key={name}
                  title={getCellTitle(name, cell, metric)}
                  className={`flex aspect-square items-center justify-center rounded-[5px] text-[10px] sm:text-[11px] ${getTone(cell)}`}
                >
                  {name}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>

      <GridLegend metric={metric} mostPlayed={mostPlayed} />
    </div>
  );
}
