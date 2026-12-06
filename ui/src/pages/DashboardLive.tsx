import { useEffect } from "react";
import { ArrowLeft, RadioTower } from "lucide-react";
import { Link } from "@/lib/router";
import { ActiveAgentsPanel } from "../components/ActiveAgentsPanel";
import { EmptyState } from "../components/EmptyState";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { useCompany } from "../context/CompanyContext";
import { useUiText } from "../i18n/ui-text";

const DASHBOARD_LIVE_RUN_LIMIT = 50;

export function DashboardLive() {
  const tx = useUiText();
  const { selectedCompanyId, companies } = useCompany();
  const { setBreadcrumbs } = useBreadcrumbs();

  useEffect(() => {
    setBreadcrumbs([
      { label: tx("Dashboard"), href: "/dashboard" },
      { label: tx("Live runs") },
    ]);
  }, [setBreadcrumbs]);

  if (!selectedCompanyId) {
    return (
      <EmptyState
        icon={RadioTower}
        message={companies.length === 0 ? tx("Create an organization to view live runs.") : tx("Select an organization to view live runs.")}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {tx("Dashboard")}
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-normal text-foreground">{tx("Live agent runs")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tx("Active runs first, followed by the most recent completed runs.")}
          </p>
        </div>
        <div className="text-sm text-muted-foreground">{tx("Showing up to {{DASHBOARD_LIVE_RUN_LIMIT}}", { DASHBOARD_LIVE_RUN_LIMIT })}</div>
      </div>

      <ActiveAgentsPanel
        companyId={selectedCompanyId}
        title={tx("Active / recent")}
        minRunCount={DASHBOARD_LIVE_RUN_LIMIT}
        fetchLimit={DASHBOARD_LIVE_RUN_LIMIT}
        cardLimit={DASHBOARD_LIVE_RUN_LIMIT}
        emptyMessage={tx("No active or recent agent runs.")}
        queryScope="dashboard-live"
        showMoreLink={false}
      />
    </div>
  );
}
