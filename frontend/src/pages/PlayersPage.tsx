import { PageHeader } from "../components/ui/PageHeader";
import { PlayersPanel } from "../components/players/PlayersPanel";

export function PlayersPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Players"
        subtitle="Everyone in the database, most played first"
      />
      <PlayersPanel />
    </div>
  );
}
