import { useEffect } from "react";
import { useBreadcrumbs } from "../context/BreadcrumbContext";
import { NewAgentSetup } from "../components/new-agent/NewAgentSetup";
import { useUiText } from "../i18n/ui-text";

export function NewAgent() {
  const tx = useUiText();
  const { setBreadcrumbs } = useBreadcrumbs();
  useEffect(() => {
    setBreadcrumbs([
      { label: tx("Agents"), href: "/agents" },
      { label: tx("New agent") },
    ]);
  }, [setBreadcrumbs]);
  return <NewAgentSetup />;
}
