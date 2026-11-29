import { Link } from "react-router-dom";

import type { SiteSummary } from "../../api/types";
import { formatCount, formatDate } from "../../lib/format";

export function SiteRow({ site }: { site: SiteSummary }) {
  return (
    <tr className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.03]">
      <td className="py-2.5 font-medium text-slate-100">{site.site_name}</td>
      <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">
        {formatCount(site.hands)}
      </td>
      <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">
        {formatCount(site.players)}
      </td>
      <td className="py-2.5 font-mono tabular-nums text-slate-400">
        {formatDate(site.first_hand)}
      </td>
      <td className="py-2.5 font-mono tabular-nums text-slate-400">
        {formatDate(site.last_hand)}
      </td>
      <td className="py-2.5 text-right">
        <Link
          to={`/hero/${site.site_name}`}
          className="text-emerald-300 transition-colors hover:text-emerald-200"
        >
          Open →
        </Link>
      </td>
    </tr>
  );
}
