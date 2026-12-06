import type { AdapterEnvironmentCheck } from "@paperclipai/shared";
import { uiText } from "../i18n/ui-text";

/**
 * Paperclip AR: environment-test checks arrive from the server as finished
 * English sentences. The server has no notion of the UI language, so the
 * known sentences are recognised here by their check code and shape and
 * rebuilt through the UI catalogue. Dynamic parts (account name, provider,
 * user id) pass through untouched; unknown sentences render as received.
 */
const OWNERSHIP = [
  "your personal account",
  "the owner’s account authorized for this agent",
  "company-shared account",
] as const;
const RESPONSIBLE_USER = ["the signed-in user", "unavailable"] as const;
const PROBE_LOCATION = ["the selected environment", "the Paperclip host"] as const;

const AI_CONNECTION_TESTED = new RegExp(
  `^Tested (.+) — (${OWNERSHIP.join("|")})\\. Responsible user: (.+)\\.$`,
);
const HELLO_PROBE_PASSED = new RegExp(
  `^The native (\\S+) runtime verified the selected account and model in (${PROBE_LOCATION.join("|")})\\.$`,
);

const known = (phrase: string, list: readonly string[]) =>
  (list as readonly string[]).includes(phrase) ? uiText(phrase) : phrase;

export function localizeEnvironmentCheckMessage(check: Pick<AdapterEnvironmentCheck, "code" | "message">): string {
  if (check.code === "ai_connection_tested") {
    const m = AI_CONNECTION_TESTED.exec(check.message);
    if (m) {
      return uiText("Tested {{account}} — {{ownership}}. Responsible user: {{user}}.", {
        account: m[1],
        ownership: known(m[2], OWNERSHIP),
        user: known(m[3], RESPONSIBLE_USER),
      });
    }
  }
  if (check.code.endsWith("_hello_probe_passed")) {
    const m = HELLO_PROBE_PASSED.exec(check.message);
    if (m) {
      return uiText("The native {{provider}} runtime verified the selected account and model in {{where}}.", {
        provider: m[1],
        where: known(m[2], PROBE_LOCATION),
      });
    }
  }
  return check.message;
}
