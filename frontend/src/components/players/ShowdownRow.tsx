import type { ShowdownHand } from "../../api/types";
import { formatDate } from "../../lib/format";
import { Badge } from "../ui/Badge";
import { MoneyText } from "../ui/MoneyText";

const SUIT_SYMBOLS: Record<string, string> = { s: "♠", h: "♥", d: "♦", c: "♣" };
const RED_SUITS = new Set(["h", "d"]);

/** "7s7c" -> ["7s", "7c"]; a "10" rank keeps both digits. */
function getCards(cards: string): { rank: string; suit: string }[] {
  return [...cards.matchAll(/(10|[2-9TJQKA])([shdc])/g)].map((match) => ({
    rank: match[1],
    suit: match[2],
  }));
}

export function ShowdownRow({ hand }: { hand: ShowdownHand }) {
  const cards = getCards(hand.cards);
  return (
    <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
      <td className="py-2.5 font-medium text-slate-200">{formatDate(hand.start_date_utc)}</td>
      <td className="py-2.5 text-slate-400">{hand.position}</td>
      <td className="py-2.5">
        {cards.length === 0 ? (
          <span className="text-slate-600">—</span>
        ) : (
          <div className="flex items-center gap-1">
            {cards.map((card, index) => (
              <span
                key={index}
                className={`inline-flex h-6 w-5 items-center justify-center rounded border border-white/10 bg-white/[0.05] font-mono text-[11px] ${
                  RED_SUITS.has(card.suit) ? "text-rose-300" : "text-slate-200"
                }`}
              >
                {card.rank}
                {SUIT_SYMBOLS[card.suit]}
              </span>
            ))}
          </div>
        )}
      </td>
      <td className="py-2.5 text-right">
        <MoneyText amount={hand.net_bb} unit="bb" />
      </td>
      <td className="py-2.5 pl-6 text-right">
        <Badge tone={hand.won ? "good" : "bad"}>{hand.won ? "Won" : "Lost"}</Badge>
      </td>
    </tr>
  );
}
