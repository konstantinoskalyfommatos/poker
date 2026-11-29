import { useNavigate, useParams } from "react-router-dom";

import { GraphPanel } from "../components/hero/GraphPanel";
import { LeaksPanel } from "../components/hero/LeaksPanel";
import { ResultsPanel } from "../components/hero/ResultsPanel";
import { SessionsPanel } from "../components/hero/SessionsPanel";
import { SitePicker } from "../components/sites/SitePicker";
import { EmptyNotice } from "../components/ui/EmptyNotice";
import { PageHeader } from "../components/ui/PageHeader";

export function HeroPage() {
  const { site = "" } = useParams();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Hero"
        subtitle={site || "Pick a site to see your results"}
        actions={
          <div className="w-56">
            <SitePicker site={site} onChange={(next) => navigate(`/hero/${next}`)} />
          </div>
        }
      />
      {site === "" ? (
        <EmptyNotice message="Choose a site above." />
      ) : (
        <>
          <ResultsPanel site={site} />
          <GraphPanel site={site} />
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <SessionsPanel site={site} />
            <LeaksPanel site={site} />
          </div>
        </>
      )}
    </div>
  );
}
