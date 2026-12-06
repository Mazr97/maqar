import type { CostByAgent } from "@paperclipai/shared";
import { Badge } from "./ui/badge";
import { useUiText } from "../i18n/ui-text";

/** Use this group's ledger counts, never the page-wide estimate count. */
export function CostEstimateLabel({
  eventCount,
  estimatedEventCount,
}: Partial<Pick<CostByAgent, "eventCount" | "estimatedEventCount">>) {
  const tx = useUiText();
  if (!estimatedEventCount) return null;
  const allEstimated = estimatedEventCount === eventCount;
  return (
    <Badge
      variant="outline"
      className="font-normal text-muted-foreground"
      title={estimatedEventCount === 1 ? tx("1 estimated charge. Calculated from token usage and published rates; provider bills may differ.") : tx("{{n}} estimated charges. Calculated from token usage and published rates; provider bills may differ.", { n: estimatedEventCount })}
    >
      {allEstimated ? tx("Estimated") : tx("Partially estimated")}
    </Badge>
  );
}
