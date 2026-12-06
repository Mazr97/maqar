/**
 * UI language preference (Paperclip AR).
 *
 * Paperclip ships English only; Paperclip AR adds a user-selectable Arabic
 * translation layer on top. The preference is stored like the theme
 * preference (`paperclip.theme`) and applied to `<html lang>`. Text direction
 * is intentionally left untouched for now: the layout stays exactly as
 * upstream renders it, only the copy changes.
 */
export const UI_LANGUAGES = ["en", "ar"] as const;
export type UiLanguage = (typeof UI_LANGUAGES)[number];

export const DEFAULT_UI_LANGUAGE: UiLanguage = "en";
export const LANGUAGE_STORAGE_KEY = "paperclip.language";

export const UI_LANGUAGE_LABELS: Record<UiLanguage, string> = {
  en: "English",
  ar: "العربية",
};

export function isUiLanguage(value: unknown): value is UiLanguage {
  return typeof value === "string" && (UI_LANGUAGES as readonly string[]).includes(value);
}

export function readStoredLanguage(): UiLanguage | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isUiLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function writeStoredLanguage(language: UiLanguage): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore local storage write failures in restricted environments.
  }
}

export type UiDirection = "ltr" | "rtl";

/** Arabic reads right-to-left; everything else the app ships is left-to-right. */
export function uiLanguageDirection(language: UiLanguage): UiDirection {
  return language === "ar" ? "rtl" : "ltr";
}

/** Reflects the language and its writing direction on the document. */
export function applyDocumentLanguage(language: UiLanguage): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = language;
  document.documentElement.dir = uiLanguageDirection(language);
}

/** BCP 47 tag for Intl date formatting. Arabic keeps Latin digits so numbers read the same across the UI. */
export function uiLocale(): string {
  const fromDocument = typeof document !== "undefined" ? document.documentElement.lang : "";
  const language = isUiLanguage(fromDocument) ? fromDocument : readStoredLanguage() ?? DEFAULT_UI_LANGUAGE;
  return language === "ar" ? "ar-u-nu-latn" : "en-US";
}
