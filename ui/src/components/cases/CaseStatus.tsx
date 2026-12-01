import type { CaseStatus as CaseStatusValue } from "@/api/cases";
import { StatusBadge } from "@/components/StatusBadge";
import { uiText } from "../../i18n/ui-text";

export const CASE_STATUS_LABELS: Record<CaseStatusValue, string> = {
  draft: uiText("Draft"),
  in_progress: uiText("In progress"),
  in_review: uiText("In review"),
  approved: uiText("Approved"),
  done: uiText("Done"),
  cancelled: uiText("Cancelled"),
};

export function CaseStatus({ status, className }: { status: CaseStatusValue; className?: string }) {
  return <StatusBadge status={status} label={CASE_STATUS_LABELS[status]} className={className} />;
}
