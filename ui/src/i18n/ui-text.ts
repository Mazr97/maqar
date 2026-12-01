/**
 * Natural-language UI text translation (Paperclip AR).
 *
 * Upstream Paperclip writes its UI copy directly in components and only keeps
 * a tiny keyed catalogue in `./locales`. To translate the interface without
 * rewriting thousands of upstream lines into keyed messages (and without
 * touching the 40 upstream locale files, whose validation requires identical
 * key sets), Paperclip AR uses the English source text itself as the key,
 * gettext style, inside a dedicated i18next namespace:
 *
 *   const tx = useUiText();
 *   <SidebarNavItem label={tx("Tasks")} />
 *
 * `./ui-messages/ar.json` maps English text to Arabic. Any text without an
 * Arabic entry, or any English copy that upstream later rewords, falls back
 * to the English source. Upstream merges therefore never break the UI; they
 * only surface new English text to translate.
 */
import i18next, { type TOptions } from "i18next";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

// Side-effect import: guarantees i18next is initialised (with the `ui`
// namespace) before any text is resolved, including in isolated renders such
// as error boundaries, hooks and tests that never import the app shell.
import "./index";
import { UI_TEXT_NAMESPACE } from "./ui-messages";

export { UI_TEXT_NAMESPACE, uiMessages, uiTextResources, type UiMessages } from "./ui-messages";

const UI_TEXT_OPTIONS = {
  ns: UI_TEXT_NAMESPACE,
  // English source text is the key, so "." and ":" inside it must not be
  // interpreted as key or namespace separators.
  keySeparator: false,
  nsSeparator: false,
} as const;

export type UiTextFn = (text: string, options?: TOptions) => string;

/** English fallback with `{{placeholder}}` interpolation, used before i18next is ready. */
function formatFallback(text: string, options?: TOptions): string {
  if (!options) return text;
  const values = options as Record<string, unknown>;
  return text.replace(/{{\s*([A-Za-z0-9_.-]+)\s*}}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** Non-hook variant for code that runs outside React rendering. */
export function uiText(text: string, options?: TOptions): string {
  if (!i18next.isInitialized) return formatFallback(text, options);
  return String(i18next.t(text, { defaultValue: text, ...UI_TEXT_OPTIONS, ...options }));
}

/** Hook variant: re-renders the caller when the UI language changes. */
export function useUiText(): UiTextFn {
  const { t } = useTranslation(UI_TEXT_NAMESPACE);
  return useCallback<UiTextFn>(
    (text, options) => String(t(text, { defaultValue: text, ...UI_TEXT_OPTIONS, ...options })),
    [t],
  );
}
