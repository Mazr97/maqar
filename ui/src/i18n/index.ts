import i18n, { type InitOptions, type Resource, type TOptions } from "i18next";
import { initReactI18next, useTranslation as useReactI18nextTranslation } from "react-i18next";

import { DEFAULT_LOCALE, i18nextResources, supportedLocales } from "./locales";
import { DEFAULT_UI_LANGUAGE, applyDocumentLanguage, readStoredLanguage } from "./ui-language";
import { UI_TEXT_NAMESPACE, uiTextResources } from "./ui-messages";

// Paperclip AR: merge the natural-language `ui` namespace into the upstream
// keyed `translation` namespace resources without touching the latter.
function mergeResources(base: Resource, extra: Record<string, Record<string, unknown>>): Resource {
  const merged: Resource = { ...base };
  for (const [locale, namespaces] of Object.entries(extra)) {
    merged[locale] = { ...(merged[locale] ?? {}), ...namespaces } as Resource[string];
  }
  return merged;
}

// Paperclip AR: honour the stored UI language before the first render.
const initialLanguage = readStoredLanguage() ?? DEFAULT_UI_LANGUAGE;

const i18nextOptions: InitOptions = {
  resources: mergeResources(i18nextResources, uiTextResources),
  lng: initialLanguage,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: supportedLocales,
  ns: ["translation", UI_TEXT_NAMESPACE],
  defaultNS: "translation",
  interpolation: { escapeValue: false },
  returnObjects: false,
  initAsync: false,
};

void i18n.use(initReactI18next).init(i18nextOptions).catch((error: unknown) => {
  console.error("Failed to initialize i18next", error);
});

applyDocumentLanguage(initialLanguage);

export function t(key: string, options: TOptions = {}) {
  return i18n.t(key, options);
}

export const useTranslation = useReactI18nextTranslation;
export { i18n };
