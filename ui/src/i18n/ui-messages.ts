/**
 * Arabic UI dictionary for the natural-language `ui` namespace (Paperclip AR).
 * Kept dependency-free so both `./index` (which initialises i18next with these
 * resources) and `./ui-text` (which ensures initialisation) can import it.
 */
import arUiMessages from "./ui-messages/ar.json";

export const UI_TEXT_NAMESPACE = "ui";

export type UiMessages = Record<string, string>;

export const uiMessages: Record<string, UiMessages> = {
  ar: arUiMessages as UiMessages,
};

/** Resources for the `ui` namespace, keyed by locale. */
export const uiTextResources: Record<string, Record<string, UiMessages>> = Object.fromEntries(
  Object.entries(uiMessages).map(([locale, messages]) => [locale, { [UI_TEXT_NAMESPACE]: messages }]),
);
