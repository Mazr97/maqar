import { googleWorkspaceToolTitle, type Agent } from "@paperclipai/shared";
import type { CompanyUserProfile } from "./company-members";
import { formatReviewPolicyValue } from "./review-policy";
import { uiText } from "../i18n/ui-text";

type ActivityDetails = Record<string, unknown> | null | undefined;

type ActivityParticipant = {
  type: "agent" | "user";
  agentId?: string | null;
  userId?: string | null;
};

type ActivityIssueReference = {
  id?: string | null;
  identifier?: string | null;
  title?: string | null;
};

interface ActivityFormatOptions {
  agentMap?: Map<string, Agent>;
  userProfileMap?: Map<string, CompanyUserProfile>;
  currentUserId?: string | null;
}

const ACTIVITY_ROW_VERBS: Record<string, string> = {
  "case.created": uiText("created"),
  "case.updated": uiText("updated"),
  "case.fields_changed": uiText("updated details on"),
  "case.status_changed": uiText("changed status on"),
  "case.issue_linked": uiText("linked a task to"),
  "case.issue_unlinked": uiText("unlinked a task from"),
  "case.child_linked": uiText("linked a child to"),
  "case.attachment_added": uiText("attached a file to"),
  "case.label_added": uiText("added a label to"),
  "case.label_removed": uiText("removed a label from"),
  "case.document_revised": uiText("updated a document on"),
  "case.handoff_requested": uiText("requested a handoff for"),
  "case.handoff_applied": uiText("handed off"),
  "case.handoff_delivered": uiText("delivered a handoff for"),
  "case.handoff_retry_requested": uiText("retried a handoff for"),
  "case.handoff_cancelled": uiText("cancelled a handoff for"),
  "case.handoff_completed": uiText("completed"),
  "issue.created": uiText("created"),
  "issue.updated": uiText("updated"),
  "issue.read_marked": uiText("read"),
  "issue.read_unmarked": uiText("marked unread"),
  "issue.checked_out": uiText("checked out"),
  "issue.released": uiText("released"),
  "issue.comment_added": uiText("commented on"),
  "issue.comment_cancelled": uiText("cancelled a queued comment on"),
  "issue.queued_comment_edited": uiText("edited a queued comment on"),
  "issue.queued_comments_reordered": uiText("reordered queued comments on"),
  "issue.queued_comment_discarded": uiText("discarded a queued comment on"),
  "issue.comment_deleted": uiText("deleted a comment on"),
  "issue.attachment_added": uiText("attached file to"),
  "issue.attachment_removed": uiText("removed attachment from"),
  "issue.document_created": uiText("created document for"),
  "issue.document_updated": uiText("updated document on"),
  "issue.document_locked": uiText("locked document on"),
  "issue.document_unlocked": uiText("unlocked document on"),
  "issue.document_deleted": uiText("deleted document from"),
  "issue.monitor_scheduled": uiText("scheduled monitor on"),
  "issue.monitor_triggered": uiText("triggered monitor for"),
  "issue.monitor_cleared": uiText("cleared monitor on"),
  "issue.monitor_skipped": uiText("skipped monitor for"),
  "issue.monitor_exhausted": uiText("exhausted monitor on"),
  "issue.monitor_recovery_wake_queued": uiText("queued monitor recovery for"),
  "issue.monitor_recovery_issue_created": uiText("created monitor recovery for"),
  "issue.monitor_escalated_to_board": uiText("escalated monitor for"),
  "issue.commented": uiText("commented on"),
  "issue.deleted": uiText("deleted"),
  "issue.successful_run_handoff_required": uiText("flagged missing next step on"),
  "issue.successful_run_handoff_resolved": uiText("recorded next step chosen on"),
  "issue.successful_run_handoff_escalated": uiText("escalated missing next step on"),
  "issue.accepted_plan_decomposition_updated": uiText("updated accepted-plan decomposition on"),
  "issue.recovery_action_opened": uiText("opened a recovery action on"),
  "issue.workspace_recovered": uiText("recovered saved work for"),
  "issue.retry_continued_from_saved_work": uiText("continued from saved work on"),
  "issue.workspace_recovery_requested": uiText("requested workspace recovery for"),
  "issue.previous_run_files_waiting": uiText("is still working to save the previous run's files on"),
  "issue.previous_run_files_lost": uiText("continued from the last save on"),
  "issue.recovery_action_resolved": uiText("resolved the recovery action on"),
  "issue.recovery_action_escalated": uiText("escalated the recovery action on"),
  "agent.created": uiText("created"),
  "agent.updated": uiText("updated"),
  "agent.paused": "paused",
  "agent.resumed": uiText("resumed"),
  "agent.error_cleared": uiText("cleared error on"),
  "agent.terminated": uiText("terminated"),
  "agent.key_created": uiText("created API key for"),
  "agent.budget_updated": uiText("updated budget for"),
  "agent.runtime_session_reset": uiText("reset session for"),
  "heartbeat.invoked": uiText("invoked heartbeat for"),
  "heartbeat.cancelled": uiText("cancelled heartbeat for"),
  "heartbeat.output_stale_source_resolved": uiText("system-folded stale run on"),
  "heartbeat.output_stale_recovery_recursion_refused": uiText("refused recovery-on-recovery for"),
  "approval.created": uiText("requested approval"),
  "approval.approved": uiText("approved"),
  "approval.rejected": uiText("rejected"),
  // Interaction outcomes (PAP-16506). An agent may now resolve one — including a
  // review of its own work — so these must read as outcomes in the feed instead
  // of falling through to the raw "issue thread interaction accepted" action id.
  // `details.interactionKind` sharpens the wording; see INTERACTION_OUTCOME_LABELS.
  "issue.thread_interaction_created": uiText("asked for a decision on"),
  "issue.thread_interaction_accepted": uiText("accepted the request on"),
  "issue.thread_interaction_rejected": uiText("rejected the request on"),
  "issue.thread_interaction_answered": uiText("answered the request on"),
  "issue.thread_interaction_withdrawn": uiText("withdrew the request on"),
  "issue.thread_interaction_cancelled": uiText("cancelled the request on"),
  "issue.thread_interaction_skipped": uiText("skipped the request on"),
  "issue.thread_interaction_dismissed": uiText("deferred the request on"),
  "issue.thread_interaction_expired": uiText("expired the request on"),
  "issue.thread_interaction_item_verdicts_submitted": uiText("submitted verdicts on"),
  "issue.stalled_review_decided": uiText("recorded a review verdict on"),
  "project.created": uiText("created"),
  "project.updated": uiText("updated"),
  "project.deleted": uiText("deleted"),
  "goal.created": uiText("created"),
  "goal.updated": uiText("updated"),
  "goal.deleted": uiText("deleted"),
  "cost.reported": uiText("reported cost for"),
  "cost.recorded": uiText("recorded cost for"),
  "company.created": uiText("created organization"),
  "company.updated": uiText("updated organization"),
  "company.archived": uiText("archived"),
  "company.reactivated": uiText("reactivated"),
  "company.budget_updated": uiText("updated budget for"),
  "audit.exported": uiText("exported the agent audit log for"),
  "tool_app.connected": "connected",
  "tool_app.oauth_connected": uiText("connected credentials for"),
  "tool_app.oauth_failed": uiText("failed to connect credentials for"),
  "tool_app.oauth_access_finalized": uiText("finished credential access for"),
  "tool_app.finished": uiText("finished setup for"),
  "tool_app.reconnected": uiText("reconnected"),
  "tool_application.archived": uiText("removed"),
  "tool_connection.created": uiText("created"),
  "tool_connection.updated": uiText("updated"),
  "tool_connection.archived": uiText("removed"),
  "tool_connection.sign_in_cancelled": uiText("cancelled sign-in for"),
  "tool_connection.catalog_refresh": uiText("refreshed actions for"),
  "tool_connection.installs_synced": uiText("changed agent installs for"),
  "tool_connection.install_access_extended": uiText("extended agent access for"),
  "tool_connection.grant_audience_replaced": uiText("changed human access for"),
  "tool_connection.grant_added": uiText("added credentials to"),
  "tool_connection.grant_revoked": uiText("revoked credentials from"),
  "tool_connection.google_access_ended": uiText("confirmed Google access ended for"),
  "tool_connection.google_access_not_ended": uiText("stopped trying to end Google access for"),
  "tool_connection.grant_delegated": uiText("delegated credentials for"),
  "tool_connection.grant_delegation_revoked": uiText("revoked credential delegation for"),
  "tool_connection.content_deletion_requested": uiText("asked to delete stored content from"),
  "tool_connection.content_deletion_started": uiText("started deleting stored content from"),
  "tool_connection.content_deleted": uiText("deleted stored content from"),
  "issue.connection_content_deleted": uiText("deleted connected app content from"),
  "issue.connection_content_deletion_incomplete": uiText("partly deleted connected app content from"),
};

const ISSUE_ACTIVITY_LABELS: Record<string, string> = {
  "issue.created": uiText("created the issue"),
  "issue.updated": uiText("updated the issue"),
  "issue.checked_out": uiText("checked out the issue"),
  "issue.released": uiText("released the issue"),
  "issue.comment_added": uiText("added a comment"),
  "issue.comment_cancelled": uiText("cancelled a queued comment"),
  "issue.queued_comment_edited": uiText("edited a queued comment"),
  "issue.queued_comments_reordered": uiText("reordered queued comments"),
  "issue.queued_comment_discarded": uiText("discarded a queued comment"),
  "issue.comment_deleted": uiText("deleted a comment"),
  "issue.feedback_vote_saved": uiText("saved feedback on an AI output"),
  "issue.attachment_added": uiText("added an attachment"),
  "issue.attachment_removed": uiText("removed an attachment"),
  "issue.document_created": uiText("created a document"),
  "issue.document_updated": uiText("updated a document"),
  "issue.document_locked": uiText("locked a document"),
  "issue.document_unlocked": uiText("unlocked a document"),
  "issue.document_deleted": uiText("deleted a document"),
  "issue.monitor_scheduled": uiText("scheduled a monitor"),
  "issue.monitor_triggered": uiText("triggered a monitor"),
  "issue.monitor_cleared": uiText("cleared a monitor"),
  "issue.monitor_skipped": uiText("skipped a monitor"),
  "issue.monitor_exhausted": uiText("exhausted a monitor"),
  "issue.monitor_recovery_wake_queued": uiText("queued a monitor recovery wake"),
  "issue.monitor_recovery_issue_created": uiText("created a monitor recovery issue"),
  "issue.monitor_escalated_to_board": uiText("escalated a monitor to the board"),
  "issue.deleted": uiText("deleted the issue"),
  "issue.successful_run_handoff_required": uiText("Run finished without a clear next step"),
  "issue.successful_run_handoff_resolved": uiText("Next step chosen"),
  "issue.successful_run_handoff_escalated": uiText("Run finished without a next step - recovery escalated"),
  "issue.cross_issue_influence_cap_rejected": uiText("hit the per-run cross-task write cap"),
  "issue.cross_issue_influence_observed": uiText("made a cross-task write"),
  "issue.attribution_spoof_rejected": uiText("tried to choose its own responsible user"),
  "issue.recovery_action_opened": uiText("Opened a source-scoped recovery action"),
  "issue.workspace_recovered": uiText("Saved work recovered."),
  "issue.retry_continued_from_saved_work": uiText("Retry continued from saved work."),
  "issue.workspace_recovery_requested": uiText("Requested workspace recovery"),
  "issue.previous_run_files_waiting": uiText("Still working to save the previous run's unsaved files. New runs start once they are saved. Paperclip keeps trying on its own."),
  "issue.previous_run_files_lost": uiText("Could not save the previous run's unsaved files because they were already gone. This task continues from its last save."),
  "issue.recovery_action_resolved": uiText("Resolved the recovery action"),
  "issue.recovery_action_escalated": uiText("Escalated the recovery action"),
  "issue.accepted_plan_decomposition_updated": uiText("updated the accepted-plan decomposition"),
  "agent.created": uiText("created an agent"),
  "agent.updated": uiText("updated the agent"),
  "agent.paused": uiText("paused the agent"),
  "agent.resumed": uiText("resumed the agent"),
  "agent.error_cleared": uiText("cleared the agent error"),
  "agent.terminated": uiText("terminated the agent"),
  "heartbeat.invoked": uiText("invoked a heartbeat"),
  "heartbeat.cancelled": uiText("cancelled a heartbeat"),
  "heartbeat.output_stale_source_resolved": uiText("System folded a stale run"),
  "heartbeat.output_stale_recovery_recursion_refused": uiText("Refused recovery-on-recovery escalation"),
  "approval.created": uiText("requested approval"),
  "approval.approved": uiText("approved"),
  "approval.rejected": uiText("rejected"),
  "issue.thread_interaction_created": uiText("asked for a decision"),
  "issue.thread_interaction_accepted": uiText("accepted the request"),
  "issue.thread_interaction_rejected": uiText("rejected the request"),
  "issue.thread_interaction_answered": uiText("answered the request"),
  "issue.thread_interaction_withdrawn": uiText("withdrew the request"),
  "issue.thread_interaction_cancelled": uiText("cancelled the request"),
  "issue.thread_interaction_skipped": uiText("skipped the request"),
  "issue.thread_interaction_dismissed": uiText("deferred the request"),
  "issue.thread_interaction_expired": uiText("expired the request"),
  "issue.thread_interaction_item_verdicts_submitted": uiText("submitted verdicts on the request"),
  "issue.stalled_review_decided": uiText("recorded a review verdict"),
  "issue.connection_content_deleted": uiText("deleted connected app content"),
  "issue.connection_content_deletion_incomplete": uiText("partly deleted connected app content; some is still in use"),
};

const ENTITY_LABELS: Record<string, string> = {
  company: "the organization",
  agent: "an agent",
  goal: "a goal",
  project: "a project",
  routine: "a routine",
  heartbeat_run: "a run",
  approval: "an approval",
  tool_connection: "the connection",
  tool_application: "the app",
};

function readText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function googleProviderAccessResult(details: ActivityDetails): string | null {
  const access = asRecord(details?.providerAccess);
  return access?.provider === "google" ? readText(access.result) : null;
}

function formatToolLabel(details: ActivityDetails): string {
  const name = readText(details?.upstreamToolName)
    ?? readText(details?.tool)?.replace(/^(?:mcp|app)\.[^:]*:|^(?:mcp|app)\.[a-z0-9-]*-[0-9a-f]{8}\./, "").replace(/-[0-9a-f]{16}$/, "");
  const title = readText(details?.toolTitle);
  if (!name) return title ?? "an app action";
  return googleWorkspaceToolTitle(name, title) ?? name.replace(/[._-]+/g, " ");
}

export function formatActivityEntityLabel(entityType: string, details?: Record<string, unknown> | null): string {
  const name = readText(details?.name);
  if (entityType === "tool_application" && name) return name;
  if (entityType === "tool_connection" && googleProviderAccessResult(details)) return "the Google Workspace connection";
  return ENTITY_LABELS[entityType] ?? entityType.replace(/[._]+/g, " ");
}

export function formatActivityOutcome(action: string, details?: Record<string, unknown> | null): string | null {
  if (action === "tool_application.archived" && details?.reason === "last_connection_removed") {
    return "Its last connection was removed.";
  }
  return null;
}

/**
 * `issue.stalled_review_decided` carries the verb the actor chose, so the line
 * names the verdict ("approved the review") rather than the generic action.
 * Mirrors `StalledReviewDecisionAction` in shared.
 */
const STALLED_REVIEW_DECISION_LABELS: Record<string, string> = {
  approve: "approved the review",
  request_changes: "requested changes on the review",
  send_back: "sent the review back to work",
};

/**
 * `issue.thread_interaction_accepted` / `_rejected` fire for *every* interaction
 * kind, not only for a review. A task suggestion or a question is accepted, not
 * approved, so the kind on the event picks the verb. Kinds absent from a map
 * keep the neutral "accepted the request" wording from the tables above, which
 * is also the fallback for an event that carries no kind.
 */
const INTERACTION_ACCEPTED_LABELS: Record<string, string> = {
  request_confirmation: "approved the request",
  request_checkbox_confirmation: "approved the request",
  suggest_tasks: "accepted the task suggestions",
  ask_user_questions: "accepted the answers",
};

const INTERACTION_REJECTED_LABELS: Record<string, string> = {
  request_confirmation: "rejected the request",
  request_checkbox_confirmation: "rejected the request",
  suggest_tasks: "declined the task suggestions",
  ask_user_questions: "declined the questions",
};

/**
 * Kind-aware wording for an interaction outcome, or `null` when the tables
 * above already say it well enough.
 */
function formatInteractionOutcomeLabel(action: string, details: ActivityDetails): string | null {
  const table = action === "issue.thread_interaction_accepted"
    ? INTERACTION_ACCEPTED_LABELS
    : action === "issue.thread_interaction_rejected"
      ? INTERACTION_REJECTED_LABELS
      : null;
  if (!table) return null;
  const kind = typeof details?.interactionKind === "string" ? details.interactionKind : null;
  return kind ? table[kind] ?? null : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function humanizeValue(value: unknown): string {
  if (typeof value !== "string") return String(value ?? "none");
  return value.replace(/_/g, " ");
}

function isActivityParticipant(value: unknown): value is ActivityParticipant {
  const record = asRecord(value);
  if (!record) return false;
  return record.type === "agent" || record.type === "user";
}

function isActivityIssueReference(value: unknown): value is ActivityIssueReference {
  return asRecord(value) !== null;
}

function readParticipants(details: ActivityDetails, key: string): ActivityParticipant[] {
  const value = details?.[key];
  if (!Array.isArray(value)) return [];
  return value.filter(isActivityParticipant);
}

function readIssueReferences(details: ActivityDetails, key: string): ActivityIssueReference[] {
  const value = details?.[key];
  if (!Array.isArray(value)) return [];
  return value.filter(isActivityIssueReference);
}

function formatUserLabel(userId: string | null | undefined, options: ActivityFormatOptions = {}): string {
  if (!userId || userId === "local-board") return uiText("Board");
  if (options.currentUserId && userId === options.currentUserId) return uiText("You");
  const profile = options.userProfileMap?.get(userId);
  if (profile) return profile.label;
  return `user ${userId.slice(0, 5)}`;
}

function formatParticipantLabel(participant: ActivityParticipant, options: ActivityFormatOptions): string {
  if (participant.type === "agent") {
    const agentId = participant.agentId ?? "";
    return options.agentMap?.get(agentId)?.name ?? "agent";
  }
  return formatUserLabel(participant.userId, options);
}

function formatIssueReferenceLabel(reference: ActivityIssueReference): string {
  if (reference.identifier) return reference.identifier;
  if (reference.title) return reference.title;
  if (reference.id) return reference.id.slice(0, 8);
  return "task";
}

function formatChangedEntityLabel(
  singular: string,
  plural: string,
  labels: string[],
): string {
  if (labels.length <= 0) return plural;
  if (labels.length === 1) return `${singular} ${labels[0]}`;
  return `${labels.length} ${plural}`;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return null;
}

function readStringArrayLength(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  return value.filter((entry) => typeof entry === "string" && entry.length > 0).length;
}

function formatAcceptedPlanDecompositionDetail(details: ActivityDetails): string | null {
  if (!details) return null;
  const status = typeof details.status === "string" ? details.status : null;
  const requested = readNumber(details.requestedChildCount);
  const totalChildren = readStringArrayLength(details.childIssueIds);
  const newlyCreated = readStringArrayLength(details.newlyCreatedChildIssueIds);
  const reused = Math.max(0, totalChildren - newlyCreated);
  const parts: string[] = [];
  if (newlyCreated > 0) parts.push(`created ${newlyCreated} new`);
  if (reused > 0) parts.push(`reused ${reused} existing`);
  if (parts.length === 0 && requested !== null) parts.push(`${requested} requested`);
  const summary = parts.length > 0 ? parts.join(", ") : null;
  if (status === "completed" && summary) return `decomposition completed (${summary})`;
  if (status === "completed") return "decomposition completed";
  if (status === "in_flight" && summary) return `decomposition in flight (${summary})`;
  return summary;
}

function formatIssueUpdatedVerb(details: ActivityDetails): string | null {
  if (!details) return null;
  const previous = asRecord(details._previous) ?? {};
  if (details.status !== undefined) {
    const from = previous.status;
    const to = humanizeValue(details.status === "in_review" && details.externalConversationState === "waiting" ? "idle" : details.status);
    return from
      ? `changed status from ${humanizeValue(from)} to ${to} on`
      : `changed status to ${to} on`;
  }
  if (details.priority !== undefined) {
    const from = previous.priority;
    return from
      ? `changed priority from ${humanizeValue(from)} to ${humanizeValue(details.priority)} on`
      : `changed priority to ${humanizeValue(details.priority)} on`;
  }
  return null;
}

function formatAssigneeName(details: ActivityDetails, options: ActivityFormatOptions): string | null {
  if (!details) return null;
  const agentId = details.assigneeAgentId;
  const userId = details.assigneeUserId;
  if (typeof agentId === "string" && agentId) {
    return options.agentMap?.get(agentId)?.name ?? "agent";
  }
  if (typeof userId === "string" && userId) {
    return formatUserLabel(userId, options);
  }
  return null;
}

function formatIssueUpdatedAction(details: ActivityDetails, options: ActivityFormatOptions = {}): string | null {
  if (!details) return null;
  const previous = asRecord(details._previous) ?? {};
  const parts: string[] = [];

  if (details.status !== undefined) {
    const from = previous.status;
    const to = humanizeValue(details.status === "in_review" && details.externalConversationState === "waiting" ? "idle" : details.status);
    parts.push(
      from
        ? `changed the status from ${humanizeValue(from)} to ${to}`
        : `changed the status to ${to}`,
    );
  }
  if (details.priority !== undefined) {
    const from = previous.priority;
    parts.push(
      from
        ? `changed the priority from ${humanizeValue(from)} to ${humanizeValue(details.priority)}`
        : `changed the priority to ${humanizeValue(details.priority)}`,
    );
  }
  if (details.assigneeAgentId !== undefined || details.assigneeUserId !== undefined) {
    const assigneeName = formatAssigneeName(details, options);
    parts.push(assigneeName ? `made ${assigneeName} responsible for the task` : "cleared the responsible");
  }
  if (details.reviewPolicy !== undefined) {
    // `null` is the default ("anyone can approve"), so it must not read as
    // "changed the review policy to none" (PAP-16506).
    parts.push(`changed who can approve to ${formatReviewPolicyValue(details.reviewPolicy)}`);
  }
  if (details.title !== undefined) parts.push("updated the title");
  if (details.description !== undefined) parts.push("updated the description");

  return parts.length > 0 ? parts.join(", ") : null;
}

function formatStructuredIssueChange(input: {
  action: string;
  details: ActivityDetails;
  options: ActivityFormatOptions;
  forIssueDetail: boolean;
}): string | null {
  const details = input.details;
  if (!details) return null;

  if (input.action === "issue.blockers_updated") {
    const added = readIssueReferences(details, "addedBlockedByIssues").map(formatIssueReferenceLabel);
    const removed = readIssueReferences(details, "removedBlockedByIssues").map(formatIssueReferenceLabel);
    if (added.length > 0 && removed.length === 0) {
      const changed = formatChangedEntityLabel("blocker", "blockers", added);
      return input.forIssueDetail ? `added ${changed}` : `added ${changed} to`;
    }
    if (removed.length > 0 && added.length === 0) {
      const changed = formatChangedEntityLabel("blocker", "blockers", removed);
      return input.forIssueDetail ? `removed ${changed}` : `removed ${changed} from`;
    }
    return input.forIssueDetail ? "updated blockers" : "updated blockers on";
  }

  if (input.action === "issue.reviewers_updated" || input.action === "issue.approvers_updated") {
    const added = readParticipants(details, "addedParticipants").map((participant) => formatParticipantLabel(participant, input.options));
    const removed = readParticipants(details, "removedParticipants").map((participant) => formatParticipantLabel(participant, input.options));
    const singular = input.action === "issue.reviewers_updated" ? "reviewer" : "approver";
    const plural = input.action === "issue.reviewers_updated" ? "reviewers" : "approvers";
    if (added.length > 0 && removed.length === 0) {
      const changed = formatChangedEntityLabel(singular, plural, added);
      return input.forIssueDetail ? `added ${changed}` : `added ${changed} to`;
    }
    if (removed.length > 0 && added.length === 0) {
      const changed = formatChangedEntityLabel(singular, plural, removed);
      return input.forIssueDetail ? `removed ${changed}` : `removed ${changed} from`;
    }
    return input.forIssueDetail ? `updated ${plural}` : `updated ${plural} on`;
  }

  return null;
}

export function formatActivityVerb(
  action: string,
  details?: Record<string, unknown> | null,
  options: ActivityFormatOptions = {},
): string {
  if (action.startsWith("tool_gateway.")) {
    const tool = formatToolLabel(details);
    const isTest = details?.source === "test";
    if (action === "tool_gateway.call_completed") return `${isTest ? "tested" : "used"} ${tool} on`;
    if (action === "tool_gateway.call_allowed") return `${isTest ? "started a test of" : "was allowed to use"} ${tool} on`;
    if (action === "tool_gateway.call_denied") return `was blocked from using ${tool} on`;
    if (action === "tool_gateway.approval_requested") return `asked to use ${tool} on`;
    if (action === "tool_gateway.call_failed") return `could not ${isTest ? "test" : "use"} ${tool} on`;
    if (action === "tool_gateway.call_deferred") return `could not finish ${isTest ? "testing" : "using"} ${tool} on`;
    if (action === "tool_gateway.session_created") return "opened an app session for";
    if (action === "tool_gateway.session_rejected") return "was blocked from opening an app session for";
    if (action === "tool_gateway.discovery") return "discovered app actions for";
  }

  if (action === "issue.updated") {
    const issueUpdatedVerb = formatIssueUpdatedVerb(details);
    if (issueUpdatedVerb) return issueUpdatedVerb;
  }

  if (action === "issue.stalled_review_decided") {
    const decision = typeof details?.action === "string" ? details.action : null;
    const label = decision ? STALLED_REVIEW_DECISION_LABELS[decision] : null;
    if (label) return `${label} on`;
  }

  const outcomeLabel = formatInteractionOutcomeLabel(action, details);
  if (outcomeLabel) return `${outcomeLabel} on`;

  const structuredChange = formatStructuredIssueChange({
    action,
    details,
    options,
    forIssueDetail: false,
  });
  if (structuredChange) return structuredChange;

  return ACTIVITY_ROW_VERBS[action] ?? action.replace(/[._]/g, " ");
}

export function formatIssueActivityAction(
  action: string,
  details?: Record<string, unknown> | null,
  options: ActivityFormatOptions = {},
): string {
  if (action === "issue.updated") {
    const issueUpdatedAction = formatIssueUpdatedAction(details, options);
    if (issueUpdatedAction) return issueUpdatedAction;
  }

  const structuredChange = formatStructuredIssueChange({
    action,
    details,
    options,
    forIssueDetail: true,
  });
  if (structuredChange) return structuredChange;

  if (action === "issue.accepted_plan_decomposition_updated") {
    const detail = formatAcceptedPlanDecompositionDetail(details);
    if (detail) return detail;
  }

  if (action === "issue.stalled_review_decided") {
    const decision = typeof details?.action === "string" ? details.action : null;
    const label = decision ? STALLED_REVIEW_DECISION_LABELS[decision] : null;
    if (label) return label;
  }

  const outcomeLabel = formatInteractionOutcomeLabel(action, details);
  if (outcomeLabel) return outcomeLabel;

  if (action.startsWith("issue.monitor_") && details) {
    const serviceName = typeof details.serviceName === "string" && details.serviceName.trim()
      ? details.serviceName.trim()
      : null;
    const base = ISSUE_ACTIVITY_LABELS[action] ?? action.replace(/[._]/g, " ");
    return serviceName ? `${base} for ${serviceName}` : base;
  }

  if (
    (
      action === "issue.document_created" ||
      action === "issue.document_updated" ||
      action === "issue.document_locked" ||
      action === "issue.document_unlocked" ||
      action === "issue.document_deleted"
    ) &&
    details
  ) {
    const key = typeof details.key === "string" ? details.key : "document";
    const title = typeof details.title === "string" && details.title ? ` (${details.title})` : "";
    return `${ISSUE_ACTIVITY_LABELS[action] ?? action} ${key}${title}`;
  }

  return ISSUE_ACTIVITY_LABELS[action] ?? action.replace(/[._]/g, " ");
}
