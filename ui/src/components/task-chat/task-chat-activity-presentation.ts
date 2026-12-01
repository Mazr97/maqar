import {
  AlertTriangle,
  BookOpen,
  Bot,
  CircleCheck,
  CircleDashed,
  CircleX,
  Box,
  Clock3,
  Database,
  FileCheck2,
  FilePenLine,
  FileText,
  Globe,
  Info,
  ListChecks,
  PackageCheck,
  Search,
  TerminalSquare,
  Users,
} from "lucide-react";
import type {
  TaskChatMaterializedResourceItem,
  TaskChatProtocolItem,
  TaskChatProviderActivityItem,
  TaskChatWorkspaceChangeItem,
  TaskChatWorkspaceFileItem,
} from "./task-chat-model";
import {
  humanizeToolName,
  isGenericToolName,
  retriedLabel,
  sentenceRowLabel,
  SUBJECT_FAMILIES,
  subjectRowLabel,
  toolActivityPresentation,
  type ToolIcon,
} from "./tool-taxonomy";
import { governancePresentation, type GovernanceTone } from "./governance-presentation";
import { uiText } from "../../i18n/ui-text";

export interface TaskChatActivityPresentation {
  icon: ToolIcon;
  runningLabel: string;
  completedLabel: string;
  failedLabel?: string;
  interruptedLabel?: string;
  detail?: string;
  /** Governance rows tint a stopped action and carry its reason as a note. */
  tone?: GovernanceTone;
  note?: string;
}

export function providerNoticeSeverity(item: TaskChatProviderActivityItem): "info" | "warning" | "error" {
  const severity = item.details.find((entry) => entry.label === "Severity")?.value;
  if (item.status === "failed" || severity === "error") return "error";
  return severity === "info" ? "info" : "warning";
}

function providerDetail(item: TaskChatProviderActivityItem, ...labels: string[]): string | undefined {
  return item.details.find((entry) => labels.includes(entry.label))?.value;
}

function meaningfulToolDetail(value: string | undefined): string | undefined {
  if (!value || isGenericToolName(value) || /^tool(?:\s+|_)call\b/i.test(value)) return undefined;
  return value;
}

/** Host and path without scheme or query, for one-line web activity. */
export function compactUrl(href: string): string {
  try {
    const url = new URL(href);
    const path = url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "");
    return `${url.hostname.replace(/^www\./, "")}${path}`;
  } catch {
    return href;
  }
}

/** Whole-second duration such as "30s" or "2m 5s" from a millisecond detail. */
export function durationLabel(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const ms = Number(value);
  if (!Number.isFinite(ms) || ms < 0) return undefined;
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds === 0 ? `${minutes}m` : `${minutes}m ${seconds}s`;
}

function modelRouteDetail(item: TaskChatProviderActivityItem): string | undefined {
  const from = providerDetail(item, "From Model") ?? providerDetail(item, "Requested Model");
  const to = providerDetail(item, "Effective Model");
  if (!to || to === "unknown") return undefined;
  const reason = providerDetail(item, "Reason");
  const route = from && from !== "unknown" && from !== to ? `${from} → ${to}` : to;
  return reason && reason !== "provider reroute" ? `${route} · ${reason}` : route;
}

export function providerActivityPresentation(item: TaskChatProviderActivityItem): TaskChatActivityPresentation {
  const detail = item.summary
    ?? providerDetail(item, "Query", "URL", "Target", "Name", "Reference", "Reason", "Summary");
  switch (item.family) {
    case "research": {
      const action = providerDetail(item, "Action")?.toLowerCase();
      const query = providerDetail(item, "Query");
      const url = providerDetail(item, "Url");
      if (action === "open_page") {
        return { icon: Globe, runningLabel: uiText("Opening a web page"), completedLabel: uiText("Opened a web page"), failedLabel: uiText("Couldn’t open the web page"), interruptedLabel: uiText("Stopped opening the web page"), detail: url ? compactUrl(url) : detail };
      }
      if (action === "find_in_page") {
        const pattern = providerDetail(item, "Pattern");
        return { icon: Search, runningLabel: uiText("Searching the page"), completedLabel: uiText("Searched the page"), failedLabel: uiText("Page search failed"), interruptedLabel: uiText("Page search stopped"), detail: [pattern ? `“${pattern}”` : undefined, url ? compactUrl(url) : undefined].filter(Boolean).join(" in ") || detail };
      }
      return { icon: Search, runningLabel: uiText("Searching the web"), completedLabel: uiText("Searched the web"), failedLabel: uiText("Web search failed"), interruptedLabel: uiText("Web search stopped"), detail: query ? `“${query}”` : detail };
    }
    case "tool_execution": {
      const name = providerDetail(item, "Name");
      const target = providerDetail(item, "Target");
      const progress = providerDetail(item, "Progress");
      const tool = toolActivityPresentation({
        name,
        transport: providerDetail(item, "Transport"),
        namespace: providerDetail(item, "Namespace"),
        operation: providerDetail(item, "Operation"),
        target,
        progress,
      });
      const subject = meaningfulToolDetail(providerDetail(item, "Subject"));
      // The tool's own name repeated as its activity says nothing new.
      const describes = (value: string | undefined) =>
        value && !(name && humanizeToolName(value) === humanizeToolName(name)) ? value : undefined;
      const boundedActivity = describes(subject)
        ?? describes(meaningfulToolDetail(item.summary))
        ?? describes(meaningfulToolDetail(progress))
        ?? describes(meaningfulToolDetail(target));
      // People read what a tool did, never its technical name; another
      // server's tools still say where they came from.
      const source = tool.sourceLabel && tool.sourceLabel !== "Paperclip" ? tool.sourceLabel : undefined;
      // With a concrete subject the row reads like a settled one: uiText("Read u1.txt"),
      // "$ npm test" (TaskChatRunnerActivityGroup's tool rows).
      // Settled rows classify by the name alone (TaskChatRunnerActivityGroup).
      const settled = toolActivityPresentation({ name, target });
      if (settled.sentenceSubject && subject && boundedActivity === subject) {
        return {
          icon: settled.icon,
          runningLabel: sentenceRowLabel(settled.runningLabel),
          completedLabel: sentenceRowLabel(settled.completedLabel),
          failedLabel: sentenceRowLabel(settled.failedLabel),
          interruptedLabel: sentenceRowLabel(settled.interruptedLabel),
          detail: [subject, source].filter(Boolean).join(" · "),
        };
      }
      const concrete = Boolean(boundedActivity && (boundedActivity === subject || boundedActivity === meaningfulToolDetail(target)))
        && SUBJECT_FAMILIES.has(settled.family);
      if (concrete) {
        const terminal = settled.family === "terminal";
        return {
          icon: settled.icon,
          runningLabel: subjectRowLabel(settled.runningLabel, false),
          completedLabel: subjectRowLabel(settled.completedLabel, terminal),
          failedLabel: subjectRowLabel(settled.failedLabel, false),
          interruptedLabel: subjectRowLabel(settled.interruptedLabel, false),
          detail: [terminal ? `$ ${boundedActivity}` : boundedActivity, source].filter(Boolean).join(" · "),
        };
      }
      return {
        icon: tool.icon,
        runningLabel: tool.runningLabel,
        completedLabel: tool.completedLabel,
        failedLabel: tool.failedLabel,
        interruptedLabel: tool.interruptedLabel,
        detail: [boundedActivity, source].filter(Boolean).join(" · ") || undefined,
      };
    }
    case "plan_proposal":
      return { icon: FileText, runningLabel: uiText("Writing a plan"), completedLabel: uiText("Proposed a plan"), failedLabel: uiText("Plan proposal failed"), interruptedLabel: uiText("Plan proposal stopped"), detail };
    case "plan":
      return { icon: ListChecks, runningLabel: uiText("Updating the plan"), completedLabel: uiText("Updated the plan"), failedLabel: uiText("Plan update failed"), interruptedLabel: uiText("Plan update stopped"), detail };
    case "delegation": {
      const action = providerDetail(item, "Action")?.toLowerCase();
      if (action === "message") return { icon: Users, runningLabel: uiText("Messaging a subagent"), completedLabel: uiText("Messaged a subagent"), failedLabel: uiText("Subagent message failed"), interruptedLabel: uiText("Subagent message stopped"), detail };
      if (action === "resume") return { icon: Users, runningLabel: uiText("Resuming a subagent"), completedLabel: uiText("Resumed a subagent"), failedLabel: uiText("Couldn’t resume the subagent"), interruptedLabel: uiText("Subagent resume stopped"), detail };
      if (action === "close") return { icon: Users, runningLabel: uiText("Closing a subagent"), completedLabel: uiText("Closed a subagent"), failedLabel: uiText("Couldn’t close the subagent"), interruptedLabel: uiText("Subagent close stopped"), detail };
      if (action === "wait") return { icon: Users, runningLabel: uiText("Waiting for subagents"), completedLabel: uiText("Finished waiting for subagents"), failedLabel: uiText("Subagent wait failed"), interruptedLabel: uiText("Stopped waiting for subagents"), detail };
      return { icon: Users, runningLabel: uiText("Starting a subagent"), completedLabel: uiText("Started a subagent"), failedLabel: uiText("Subagent start failed"), interruptedLabel: uiText("Subagent start stopped"), detail };
    }
    case "model_identity":
      return item.eventType === "model.route.changed"
        ? { icon: Bot, runningLabel: uiText("Switching models"), completedLabel: uiText("Switched models"), failedLabel: uiText("Model switch failed"), interruptedLabel: uiText("Model switch stopped"), detail: modelRouteDetail(item) ?? detail }
        : { icon: Bot, runningLabel: uiText("Verifying the model"), completedLabel: uiText("Verified the model"), failedLabel: uiText("Model verification failed"), interruptedLabel: uiText("Model verification stopped"), detail };
    case "context":
      return { icon: Database, runningLabel: uiText("Compacting context"), completedLabel: uiText("Compacted context"), failedLabel: uiText("Context compaction failed"), interruptedLabel: uiText("Context compaction stopped"), detail };
    case "artifact": {
      const viewed = item.eventType === "artifact.viewed";
      return viewed
        ? { icon: Box, runningLabel: uiText("Viewing an artifact"), completedLabel: uiText("Viewed an artifact"), failedLabel: uiText("Couldn’t view the artifact"), interruptedLabel: uiText("Artifact view stopped"), detail }
        : { icon: Box, runningLabel: uiText("Generating an artifact"), completedLabel: uiText("Generated an artifact"), failedLabel: uiText("Artifact generation failed"), interruptedLabel: uiText("Artifact generation stopped"), detail };
    }
    case "review": {
      const state = providerDetail(item, "State")?.toLowerCase();
      return state === "exited"
        ? { icon: FileCheck2, runningLabel: uiText("Leaving review mode"), completedLabel: uiText("Left review mode"), failedLabel: uiText("Couldn’t leave review mode"), interruptedLabel: uiText("Review-mode change stopped"), detail }
        : { icon: FileCheck2, runningLabel: uiText("Entering review mode"), completedLabel: uiText("Entered review mode"), failedLabel: uiText("Couldn’t enter review mode"), interruptedLabel: uiText("Review-mode change stopped"), detail };
    }
    case "hook":
    case "safety": {
      const governance = governancePresentation(item)!;
      return {
        icon: governance.icon,
        runningLabel: governance.label,
        completedLabel: governance.label,
        failedLabel: governance.label,
        interruptedLabel: governance.label,
        detail: governance.detail,
        tone: governance.tone,
        note: governance.note,
      };
    }
    case "memory":
      return { icon: BookOpen, runningLabel: uiText("Checking memory"), completedLabel: uiText("Referenced memory"), failedLabel: uiText("Memory lookup failed"), interruptedLabel: uiText("Memory lookup stopped"), detail };
    case "terminal":
      return { icon: TerminalSquare, runningLabel: uiText("Sending terminal input"), completedLabel: uiText("Sent terminal input"), failedLabel: uiText("Terminal input failed"), interruptedLabel: uiText("Terminal input stopped"), detail };
    case "wait": {
      const planned = durationLabel(providerDetail(item, "Planned Duration Ms"));
      const elapsed = durationLabel(providerDetail(item, "Elapsed Duration Ms"));
      return {
        icon: Clock3,
        runningLabel: planned ? uiText("Waiting {{planned}}", { planned }) : "Waiting",
        completedLabel: elapsed ?? planned ? uiText("Waited {{elapsed}}", { elapsed: elapsed ?? planned }) : "Finished waiting",
        failedLabel: uiText("Wait failed"),
        interruptedLabel: elapsed ? uiText("Stopped waiting after {{elapsed}}", { elapsed }) : "Wait stopped",
      };
    }
    case "verification": {
      const status = providerDetail(item, "Status");
      return {
        icon: status === "passed" ? CircleCheck : status === "failed" ? CircleX : CircleDashed,
        runningLabel: uiText("Running a check"),
        completedLabel: status === "not_run" ? "Check not run" : uiText("Check passed"),
        failedLabel: uiText("Check failed"),
        interruptedLabel: uiText("Check not run"),
        detail: item.summary,
      };
    }
    case "provider_notice":
      return { icon: providerNoticeSeverity(item) === "info" ? Info : AlertTriangle, runningLabel: uiText("Provider notice"), completedLabel: uiText("Provider notice"), failedLabel: uiText("Provider error"), interruptedLabel: uiText("Provider notice"), detail };
  }
}

function workspaceChangePresentation(item: TaskChatWorkspaceChangeItem): TaskChatActivityPresentation {
  const count = item.totals.files || item.files.length;
  const detail = count > 0 ? `${count} ${count === 1 ? "file" : "files"}` : undefined;
  return { icon: FilePenLine, runningLabel: uiText("Editing files"), completedLabel: uiText("Edited files"), detail };
}

function workspaceFilePresentation(item: TaskChatWorkspaceFileItem): TaskChatActivityPresentation {
  return {
    icon: FileText,
    runningLabel: uiText("Referencing a file"),
    completedLabel: uiText("Referenced a file"),
    detail: item.line == null ? item.path : `${item.path}:${item.line}`,
  };
}

function resourcePresentation(item: TaskChatMaterializedResourceItem): TaskChatActivityPresentation {
  return {
    icon: item.resourceKind === "document" ? FileText : PackageCheck,
    runningLabel: uiText("Saving a resource"),
    completedLabel: item.resourceKind === "document" ? "Added a document" : uiText("Added a deliverable"),
    detail: item.title,
  };
}

export function protocolActivityPresentation(item: TaskChatProtocolItem): TaskChatActivityPresentation | null {
  switch (item.surface) {
    case "provider_activity": return providerActivityPresentation(item);
    case "workspace_change": return workspaceChangePresentation(item);
    case "workspace_file": return workspaceFilePresentation(item);
    case "resource": return resourcePresentation(item);
    case "runtime_request":
    case "run_result":
    case "run_terminal":
      return null;
  }
}

export function protocolActivityIsRunning(item: TaskChatProtocolItem): boolean {
  if (item.surface === "provider_activity") return item.status === "running";
  if (item.surface === "workspace_change") return !item.complete;
  return false;
}

export function protocolActivityLabel(item: TaskChatProtocolItem, presentation: TaskChatActivityPresentation): string {
  if (item.surface !== "provider_activity") {
    return protocolActivityIsRunning(item) ? presentation.runningLabel : presentation.completedLabel;
  }
  if (item.status === "failed") {
    const failed = presentation.failedLabel ?? `${presentation.completedLabel} · failed`;
    return item.retried ? retriedLabel(failed) : failed;
  }
  if (item.status === "interrupted") return presentation.interruptedLabel ?? `${presentation.completedLabel} · interrupted`;
  return item.status === "running" ? presentation.runningLabel : presentation.completedLabel;
}
