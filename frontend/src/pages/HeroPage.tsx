import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

import type { PlayerSummary } from "../api/types";
import { useApi } from "../api/useApi";
import { SitePicker } from "../components/sites/SitePicker";
import { EmptyNotice } from "../components/ui/EmptyNotice";
import { ErrorNotice } from "../components/ui/ErrorNotice";
import { PageHeader } from "../components/ui/PageHeader";
import { playerPath } from "../lib/playerPath";

/** Resolve the configured hero of a site, then show them on the player page. */
export function HeroPage() {
  const { site = "" } = useParams();
  const navigate = useNavigate();
  const query = useApi<PlayerSummary>(
    site ? `/hero/${encodeURIComponent(site)}` : null,
  );

  useEffect(() => {
    if (query.data) {
      navigate(playerPath(query.data.site_name, query.data.name), { replace: true });
    }
  }, [query.data, navigate]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Hero"
        subtitle={site || "Pick a site to see your results"}
        actions={
          <div className="w-56">
            <SitePicker
              site={site}
              autoSelect
              onChange={(next) => navigate(`/hero/${encodeURIComponent(next)}`)}
            />
          </div>
        }
      />
      {site === "" ? (
        <EmptyNotice message="Choose a site above." />
      ) : (
        query.error && <ErrorNotice error={query.error} onRetry={query.reload} />
      )}
      {site !== "" && !query.error && !query.data && (
        <EmptyNotice message="Opening your player page…" />
      )}
    </div>
  );
}
