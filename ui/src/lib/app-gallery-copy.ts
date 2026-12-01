import { uiText } from "../i18n/ui-text";
/**
 * Prosumer copy for the Apps surface (PAP-10856).
 *
 * The P1a gallery manifest carries developer-flavoured taglines and credential
 * labels (e.g. "Connect Zapier-hosted MCP actions", "Zapier MCP token"). Those
 * strings would fail the vocabulary gate from PAP-10827 — no "MCP", "server",
 * "profile", "policy", "gateway", or "transport" anywhere on this surface. So
 * the UI never renders the raw manifest copy directly: it looks up plain copy
 * here, and `sanitizeProsumerCopy` is a final backstop for any free-text we do
 * surface (app names, fallback taglines).
 */

/** Words that must never appear in prosumer-facing copy on the Apps surface. */
const BANNED_WORDS = [
  "mcp",
  "server",
  "profile",
  "policy",
  "gateway",
  "transport",
  "stdio",
  "endpoint",
];

const BANNED_RE = new RegExp(`\\b(${BANNED_WORDS.join("|")})s?\\b`, "gi");

/**
 * Strip banned vocabulary from a free-text string as a last-resort backstop.
 * Prefer curated copy below; this only protects against manifest text we can't
 * fully control (e.g. a newly added gallery app with no curated entry yet).
 */
export function sanitizeProsumerCopy(text: string): string {
  return text
    .replace(BANNED_RE, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,])/g, "$1")
    .trim();
}

export interface AppCopy {
  /** Two short lines for the gallery card (M2). */
  tagline: string;
  /** Single line for the connect step header (M3b). */
  short: string;
}

/**
 * Curated prosumer copy keyed by gallery key. Taken from the M-series wires
 * (https://happy-grove-jzyc.here.now/). Apps without an entry fall back to a
 * generic, gate-safe line.
 */
const APP_COPY: Record<string, AppCopy> = {
  zapier: {
    tagline: uiText("Reach 9,000+ apps your team already uses."),
    short: uiText("Reach 9,000+ apps from your agents."),
  },
  github: {
    tagline: uiText("Read code and pull requests, comment on issues."),
    short: uiText("Read code and pull requests, comment on issues."),
  },
  slack: {
    tagline: uiText("Send and read messages in your team's channels."),
    short: uiText("Send and read messages in your channels."),
  },
  notion: {
    tagline: uiText("Read and update pages in your workspace."),
    short: uiText("Read and update pages in your workspace."),
  },
  railway: {
    tagline: uiText("Inspect services, read logs, and manage deployments."),
    short: uiText("Connect Railway for deployments, logs, and container access."),
  },
  posthog: {
    tagline: uiText("Explore product usage, errors, flags, and experiments."),
    short: uiText("Sign in with PostHog. Project pinning and access controls are optional."),
  },
  ditto: {
    tagline: uiText("Reuse approved product copy and follow your style guide."),
    short: uiText("Sign in with Ditto. API keys are optional."),
  },
  circleback: {
    tagline: uiText("Search meeting notes, transcripts, and action items."),
    short: uiText("Sign in with Circleback. Meetings appear as cards in chat."),
  },
  gauge: {
    tagline: uiText("Track your brand in AI answers and run content workflows."),
    short: uiText("Sign in with Gauge and pick an organization. API keys are optional."),
  },
  neon: {
    tagline: uiText("Manage Postgres projects, branches, and queries."),
    short: uiText("Sign in with Neon. Project pinning and read-only mode are optional."),
  },
  superagent: {
    tagline: uiText("Review security findings and run red-team checks."),
    short: uiText("Connect with a Superagent API key. Billable and destructive tools stay under action policies."),
  },
  linear: {
    tagline: uiText("Create, update and read tickets."),
    short: uiText("Create, update and read tickets."),
  },
  "google-sheets": {
    tagline: uiText("Read and update selected spreadsheets."),
    short: uiText("Read spreadsheets or update the files you choose."),
  },
  gmail: {
    tagline: uiText("Read mail and create drafts for your review."),
    short: uiText("Read mail and create drafts for your review."),
  },
  "google-drive": {
    tagline: uiText("Find, read, and create files in Drive."),
    short: uiText("Find, read, and create files in Drive."),
  },
  "google-docs": {
    tagline: uiText("Read and update documents."),
    short: uiText("Read and update documents."),
  },
  "google-slides": {
    tagline: uiText("Read and update presentations."),
    short: uiText("Read and update presentations."),
  },
  "google-calendar": {
    tagline: uiText("Review calendars and manage events."),
    short: uiText("Review calendars and manage events."),
  },
  "google-chat": {
    tagline: uiText("Read conversations and send messages."),
    short: uiText("Read conversations and send messages."),
  },
  "google-people": {
    tagline: uiText("Look up contacts and people in your directory."),
    short: uiText("Look up contacts and people in your directory."),
  },
  "google-workspace-search": {
    tagline: uiText("Search across your Google workspace."),
    short: uiText("Search across your Google workspace."),
  },
  hubspot: {
    tagline: uiText("Look up contacts and update deal stages."),
    short: uiText("Look up contacts and update deal stages."),
  },
  intercom: {
    tagline: uiText("Read and reply to customer conversations."),
    short: uiText("Read and reply to customer conversations."),
  },
  figma: {
    tagline: uiText("Read files and post comments on frames."),
    short: uiText("Read files and post comments on frames."),
  },
  stripe: {
    tagline: uiText("Read customers, invoices, and payouts."),
    short: uiText("Read customers, invoices, and payouts."),
  },
  context7: {
    tagline: uiText("Look up up-to-date docs for your libraries."),
    short: uiText("Look up up-to-date docs for your libraries."),
  },
};

const GENERIC: AppCopy = {
  tagline: uiText("Give your agents access to this app."),
  short: uiText("Give your agents access to this app."),
};

/** Curated, gate-safe copy for a gallery app. */
export function appCopyFor(key: string, fallbackTagline?: string | null): AppCopy {
  const curated = APP_COPY[key];
  if (curated) return curated;
  if (fallbackTagline) {
    const cleaned = sanitizeProsumerCopy(fallbackTagline);
    if (cleaned) return { tagline: cleaned, short: cleaned };
  }
  return GENERIC;
}

/**
 * Label for a single credential field on the key-paste step (M3b). The raw
 * manifest label can contain banned vocab ("Zapier MCP token"), so for the
 * common single-field case we present "Your {App} key" per the wires; multi-
 * field apps fall back to a sanitized version of the manifest label.
 */
export function credentialFieldLabel(
  appName: string,
  rawLabel: string,
  fieldCount: number,
): string {
  if (/^Paste your\b/.test(rawLabel)) return sanitizeProsumerCopy(rawLabel);
  if (fieldCount <= 1) return uiText("Your {{appName}} key", { appName });
  const cleaned = sanitizeProsumerCopy(rawLabel);
  return cleaned || uiText("Your {{appName}} key", { appName });
}
