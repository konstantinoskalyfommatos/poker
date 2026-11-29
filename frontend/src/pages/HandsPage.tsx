import { HandsPanel } from "../components/hands/HandsPanel";
import { PageHeader } from "../components/ui/PageHeader";

export function HandsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Hands" subtitle="Newest first" />
      <HandsPanel />
    </div>
  );
}
