import type { AgentInstructionsFileSummary } from "@paperclipai/shared";
import { formatDate } from "@/lib/utils";
import { uiText } from "../../i18n/ui-text";

/** Missing historical metadata must never become an invented creation date. */
export function instructionFileDateLabel(file?: Pick<AgentInstructionsFileSummary, "createdAt" | "updatedAt"> | null) {
  if (file?.updatedAt && Number.isFinite(Date.parse(file.updatedAt))) return uiText("Last updated {{updatedAt}}", { updatedAt: formatDate(file.updatedAt) });
  if (file?.createdAt && Number.isFinite(Date.parse(file.createdAt))) return uiText("Date created {{createdAt}}", { createdAt: formatDate(file.createdAt) });
  return uiText("Date unavailable");
}
