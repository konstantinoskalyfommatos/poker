import { Fragment } from "react";

import type { PreflopGridCell } from "../../api/types";

const RANKS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];

/** 13x13 order: row = higher rank, column = lower. AA, AKs, AKo, ... */
function getCellName(row: number, column: number): string {
  if (row === column) return RANKS[row] + RANKS[row];
  if (row < column) return RANKS[row] + RANKS[column] + "s";
  return RANKS[column] + RANKS[row] + "o";
}

function getCellTone(cell: PreflopGridCell | undefined): string {
  if (!cell || cell.hands === 0) return "bg-white/[0.03] text-slate-600";
  if (cell.net_bb_per_100 >= 100) return "bg-emerald-700 text-emerald-50";
  if (cell.net_bb_per_100 >= 0) return "bg-emerald-900 text-emerald-200";
  if (cell.net_bb_per_100 >= -100) return "bg-rose-900 text-rose-200";
  return "bg-rose-700 text-rose-50";
}

function getCellTitle(name: string, cell: PreflopGridCell | undefined): string {
  if (!cell) return name;
  return `${name}: ${cell.hands} hands, ${cell.net_bb_per_100} bb/100`;
}

export function PreflopGrid({ cells }: { cells: PreflopGridCell[] }) {
  const byName = new Map(cells.map((cell) => [cell.cell, cell]));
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
                  title={getCellTitle(name, cell)}
                  className={`flex aspect-square items-center justify-center rounded-[5px] text-[10px] transition-transform hover:scale-110 sm:text-[11px] ${getCellTone(cell)}`}
                >
                  {name}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
        <span className="h-3 w-3 rounded-[3px] bg-rose-700" />
        <span>−100</span>
        <span className="h-3 w-3 rounded-[3px] bg-rose-900" />
        <span className="h-3 w-3 rounded-[3px] bg-emerald-900" />
        <span>0</span>
        <span className="h-3 w-3 rounded-[3px] bg-emerald-700" />
        <span>+100 bb/100</span>
      </div>
    </div>
  );
}
