import { TabFilters } from "@/components/TabBar";
import { useUiText, uiText } from "../../i18n/ui-text";

export const CATALOG_SOURCES = ["all", "composio", "arcade", "installed"] as const;
export type CatalogSource = typeof CATALOG_SOURCES[number];
export const CATALOG_SOURCE_NAMES = { composio: uiText("Composio"), arcade: uiText("Arcade"), executor: uiText("Executor"), installed: uiText("Installed"), all: "All" };

export function CatalogSourceFilters({ source, onChange }: { source: CatalogSource; onChange: (source: CatalogSource) => void }) {
  const tx = useUiText();
  return <TabFilters label={tx("App filters")} size="standard" items={CATALOG_SOURCES.map(value => ({ value, label: CATALOG_SOURCE_NAMES[value] }))} value={source} onValueChange={onChange} />;
}
