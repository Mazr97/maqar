import { Loader2 } from "lucide-react";
import { useUiText } from "../i18n/ui-text";

export function InteractionPreparationNotice() {
  const tx = useUiText();
  return (
    <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
      {tx("Preparing approval…")}
    </div>
  );
}
