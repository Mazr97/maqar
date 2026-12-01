/**
 * Single source of truth for adapter display metadata.
 *
 * Built-in adapters have entries in `adapterDisplayMap`. External (plugin)
 * adapters get sensible defaults derived from their type string via
 * `getAdapterDisplay()`.
 */
import type { ComponentType } from "react";
import { agentHarnessType } from "@paperclipai/shared";
import {
  Bot,
  Code,
  Gem,
  Moon,
  MousePointer2,
  Sparkles,
  Terminal,
  Cpu,
} from "lucide-react";
import { OpenCodeLogoIcon } from "@/components/OpenCodeLogoIcon";
import { pendingAgentSetupDisplayAdapter } from "@/lib/agent-setup-choice";
import { uiText } from "../i18n/ui-text";

// ---------------------------------------------------------------------------
// Type suffix parsing
// ---------------------------------------------------------------------------

// Suffixes stripped from type ids when deriving a human-readable label for
// unknown (plugin) adapter types. "_local" is a legacy qualifier from before
// first-class Environments and is never displayed; "_gateway" is re-appended
// as " (gateway)" to disambiguate gateway variants. Known adapters in
// `adapterDisplayMap` have final labels and never get a derived suffix.
const STRIPPED_TYPE_SUFFIXES = ["_local", "_gateway"] as const;

const DISPLAY_SUFFIXES: Record<string, string> = {
  _gateway: "gateway",
};

function getTypeSuffix(type: string): string | null {
  for (const [suffix, mode] of Object.entries(DISPLAY_SUFFIXES)) {
    if (type.endsWith(suffix)) return mode;
  }
  return null;
}

function withSuffix(label: string, suffix: string | null): string {
  return suffix ? `${label} (${suffix})` : label;
}

// ---------------------------------------------------------------------------
// Display metadata per adapter type
// ---------------------------------------------------------------------------

export interface AdapterDisplayInfo {
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  recommended?: boolean;
  comingSoon?: boolean;
  disabledLabel?: string;
  experimental?: boolean;
  hideFromVisualSelection?: boolean;
}

const adapterDisplayMap: Record<string, AdapterDisplayInfo> = {
  antigravity_runtime: { label: uiText("Google Antigravity"), description: uiText("Antigravity through Paperclip Runner"), icon: Gem, hideFromVisualSelection: true },
  copilot_runtime: { label: uiText("GitHub Copilot"), description: uiText("Copilot through Paperclip Runner"), icon: Code, hideFromVisualSelection: true },
  kimi_runtime: { label: uiText("Kimi Code (Runner)"), description: uiText("Kimi Code through Paperclip Runner"), icon: Moon, hideFromVisualSelection: true },
  acpx_local: {
    label: uiText("ACPX (retired)"),
    description: uiText("Retired standalone ACPX adapter"),
    icon: Bot,
    comingSoon: true,
    disabledLabel: uiText("Use Claude Code or Codex with the ACP engine"),
    hideFromVisualSelection: true,
  },
  claude_local: {
    label: uiText("Claude Code"),
    description: uiText("Claude Code CLI harness"),
    icon: Sparkles,
    recommended: true,
  },
  codex_local: {
    label: uiText("Codex"),
    description: uiText("Codex CLI harness"),
    icon: Code,
    recommended: true,
  },
  paperclip_runner: {
    label: uiText("Paperclip Runner"),
    description: uiText("Experimental Rust runner with a Codex provider"),
    icon: Cpu,
    experimental: true,
  },
  gemini_local: {
    label: uiText("Gemini CLI"),
    description: uiText("Gemini CLI harness"),
    icon: Gem,
  },
  grok_local: {
    label: uiText("Grok Build"),
    description: uiText("Grok Build harness"),
    icon: Bot,
  },
  kimi_local: {
    label: uiText("Kimi Code"),
    description: uiText("Kimi Code CLI harness"),
    icon: Moon,
  },
  hermes_gateway: {
    label: uiText("Hermes Gateway"),
    description: uiText("Remote Hermes API server"),
    icon: Bot,
    hideFromVisualSelection: true,
  },
  hermes_local: {
    label: uiText("Hermes"),
    description: uiText("Hermes harness"),
    icon: Bot,
  },
  opencode_local: {
    label: uiText("OpenCode"),
    description: uiText("OpenCode multi-provider harness"),
    icon: OpenCodeLogoIcon,
  },
  pi_local: {
    label: uiText("Pi"),
    description: uiText("Pi harness"),
    icon: Terminal,
  },
  cursor: {
    label: uiText("Cursor"),
    description: uiText("Cursor CLI harness"),
    icon: MousePointer2,
  },
  // Display-only choice: persisted as paperclip_runner with provider openai_dot.
  grok_bot: { label: uiText("Grok Bot"), experimental: true, icon: Bot, description: uiText("An existing external Bot in Grok") },
  openai_dot: {
    label: uiText("OpenAI Dot"),
    description: uiText("Your Dot in ChatGPT"),
    icon: Bot,
    experimental: true,
  },
  muse: {
    label: uiText("Muse — Personal agent"),
    description: uiText("Your personal Muse at muse.ai"),
    icon: Bot,
    experimental: true,
  },
  cursor_cloud: {
    label: uiText("Cursor Cloud"),
    description: uiText("Managed remote Cursor agent"),
    icon: MousePointer2,
  },
  openclaw_gateway: {
    label: uiText("OpenClaw Gateway"),
    description: uiText("External gateway adapter"),
    icon: Bot,
    comingSoon: true,
    disabledLabel: uiText("Invite external agents from the add-agent modal"),
    hideFromVisualSelection: true,
  },
  process: {
    label: uiText("Process"),
    description: uiText("Internal process adapter"),
    icon: Cpu,
    comingSoon: true,
  },
  http: {
    label: uiText("HTTP"),
    description: uiText("Internal HTTP adapter"),
    icon: Cpu,
    comingSoon: true,
  },
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

function humanizeType(type: string): string {
  // Strip known type suffixes so "droid_local" → "Droid", not "Droid Local"
  let base = type;
  for (const suffix of STRIPPED_TYPE_SUFFIXES) {
    if (base.endsWith(suffix)) {
      base = base.slice(0, -suffix.length);
      break;
    }
  }
  return base.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getAdapterLabel(type: string): string {
  // Known labels are final — only unknown (plugin) types get a derived
  // suffix, so labels like "OpenClaw Gateway" don't become
  // "OpenClaw Gateway (gateway)".
  const known = adapterDisplayMap[type];
  if (known) return known.label;
  return withSuffix(humanizeType(type), getTypeSuffix(type));
}

export function getAdapterLabels(): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const [type, info] of Object.entries(adapterDisplayMap)) {
    labels[type] = info.label;
  }
  return labels;
}

export function getAdapterDisplay(type: string): AdapterDisplayInfo {
  const known = adapterDisplayMap[type];
  if (known) return known;

  const suffix = getTypeSuffix(type);
  const label = withSuffix(humanizeType(type), suffix);
  return {
    label,
    description: suffix ? uiText("External {{suffix}} adapter", { suffix }) : "External adapter",
    icon: Cpu,
  };
}

export function agentDisplayAdapterType(agent: { adapterType: string; adapterConfig: Record<string, unknown>; pauseReason?: unknown; metadata?: unknown }): string {
  const pendingSetup = pendingAgentSetupDisplayAdapter(agent);
  if (pendingSetup) return pendingSetup;
  if (agent.adapterType !== "paperclip_runner") return agent.adapterType;
  if (agent.adapterConfig.provider === "openai_dot" || agent.adapterConfig.provider === "grok_bot" || agent.adapterConfig.provider === "muse") {
    return agent.adapterConfig.provider;
  }
  const harness = agentHarnessType(agent.adapterType, agent.adapterConfig);
  return ["codex_local", "claude_local", "opencode_local", "pi_local", "antigravity_runtime"].includes(harness) ? harness : agent.adapterType;
}

export function isKnownAdapterType(type: string): boolean {
  return type in adapterDisplayMap;
}
