import { AlertTriangle } from "lucide-react";
import type { ToolProfileListItem } from "@paperclipai/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUiText } from "../../../i18n/ui-text";

export type ProfileActionDialogKind = "archive" | "delete" | "restore";

export function ProfileActionDialog({
  kind,
  profile,
  pending,
  onClose,
  onArchive,
  onRestore,
  onDelete,
}: {
  kind: ProfileActionDialogKind | null;
  profile: Pick<ToolProfileListItem, "summary"> | null;
  pending: boolean;
  onClose: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  const tx = useUiText();
  if (!kind || !profile) return null;

  const defaultDeleteBlocked = kind === "delete" && profile.summary.isCompanyDefault;
  const copy = {
    archive: {
      title: tx("Archive profile"),
      body: profile.summary.appliesToAgentCount === 1 ? tx("This profile stops applying to 1 agent. You can restore it later.") : tx("This profile stops applying to {{appliesToAgentCount}} agents. You can restore it later.", { appliesToAgentCount: profile.summary.appliesToAgentCount }),
      confirm: tx("Archive"),
      action: onArchive,
    },
    restore: {
      title: tx("Restore profile"),
      body: tx("This profile will be active again and can be assigned to agents."),
      confirm: tx("Restore"),
      action: onRestore,
    },
    delete: {
      title: tx("Delete profile"),
      body: defaultDeleteBlocked
        ? tx("This profile is the organization default. Reassign the organization default to another profile before deleting it.")
        : profile.summary.assignmentCount === 1 ? tx("This permanently deletes the profile and removes 1 assignment.") : tx("This permanently deletes the profile and removes {{assignmentCount}} assignments.", { assignmentCount: profile.summary.assignmentCount }),
      confirm: tx("Delete"),
      action: onDelete,
    },
  }[kind];

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.body}</DialogDescription>
        </DialogHeader>
        {defaultDeleteBlocked ? (
          <div className="flex gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{tx("Choose another access profile and make it the organization default first.")}</span>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{tx("Cancel")}</Button>
          <Button
            variant={kind === "delete" ? "destructive" : "default"}
            disabled={pending || defaultDeleteBlocked}
            onClick={copy.action}
          >
            {copy.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
