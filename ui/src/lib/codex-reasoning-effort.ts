import {
  codexLocalReasoningEffortsForModel,
  type CodexLocalReasoningEffort,
} from "@paperclipai/adapter-codex-local";
import { uiText } from "../i18n/ui-text";

const CODEX_REASONING_EFFORT_LABELS: Record<CodexLocalReasoningEffort, string> = {
  minimal: uiText("Minimal"),
  low: uiText("Low"),
  medium: uiText("Medium"),
  high: uiText("High"),
  xhigh: uiText("X-High"),
  max: uiText("Max"),
  ultra: uiText("Ultra"),
};

export function codexReasoningEffortOptions(
  model: string | null | undefined,
  defaultLabel = uiText("Default"),
) {
  return [
    { value: "", label: defaultLabel },
    ...codexLocalReasoningEffortsForModel(model).map((value) => ({
      value,
      label: CODEX_REASONING_EFFORT_LABELS[value],
    })),
  ];
}
