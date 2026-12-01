import {
  Fragment,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Direction } from "radix-ui";

import { i18n } from "../i18n";
import {
  DEFAULT_UI_LANGUAGE,
  applyDocumentLanguage,
  isUiLanguage,
  readStoredLanguage,
  uiLanguageDirection,
  writeStoredLanguage,
  type UiLanguage,
} from "../i18n/ui-language";

interface LanguageContextValue {
  language: UiLanguage;
  setLanguage: (language: UiLanguage) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

/**
 * Mirrors `ThemeProvider`: the UI language is applied to the document and
 * persisted only once the user has made an explicit choice. English stays the
 * default so the interface renders exactly as upstream does until the user
 * switches.
 */
export function LanguageProvider({
  children,
  reloadOnChange = true,
}: {
  children: ReactNode;
  /**
   * Persist the choice and reload the page so module-level copy (option
   * lists, status maps, activity verbs) is evaluated in the new language.
   * Tests and embedded previews switch in place instead.
   */
  reloadOnChange?: boolean;
}) {
  const [language, setLanguageState] = useState<UiLanguage>(
    () => readStoredLanguage() ?? DEFAULT_UI_LANGUAGE,
  );
  const [hasExplicitChoice, setHasExplicitChoice] = useState<boolean>(() => readStoredLanguage() !== null);

  const applyChoice = useCallback(
    (next: UiLanguage) => {
      if (reloadOnChange && typeof window !== "undefined" && typeof window.location?.reload === "function") {
        writeStoredLanguage(next);
        applyDocumentLanguage(next);
        window.location.reload();
        return;
      }
      setHasExplicitChoice(true);
      setLanguageState(next);
    },
    [reloadOnChange],
  );

  const setLanguage = useCallback((next: UiLanguage) => applyChoice(next), [applyChoice]);

  const toggleLanguage = useCallback(
    () => applyChoice(language === "ar" ? "en" : "ar"),
    [applyChoice, language],
  );

  useEffect(() => {
    applyDocumentLanguage(language);
    if (i18n.language !== language) {
      void i18n.changeLanguage(language);
    }
    if (hasExplicitChoice) writeStoredLanguage(language);
  }, [language, hasExplicitChoice]);

  const value = useMemo<LanguageContextValue>(
    () => ({ language, setLanguage, toggleLanguage }),
    [language, setLanguage, toggleLanguage],
  );

  // Remount the app subtree when the language changes so memoised labels,
  // cached column definitions and other render-time strings pick up the new
  // language immediately, the same way a page reload would. Radix primitives
  // (menus, tabs, sliders) read their direction from this provider rather than
  // from the document, so keyboard navigation follows the writing direction.
  return (
    <LanguageContext.Provider value={value}>
      <Direction.Provider dir={uiLanguageDirection(language)}>
        <Fragment key={language}>{children}</Fragment>
      </Direction.Provider>
    </LanguageContext.Provider>
  );
}

function applyLanguageDirectly(next: UiLanguage) {
  applyDocumentLanguage(next);
  writeStoredLanguage(next);
  if (typeof window !== "undefined" && typeof window.location?.reload === "function" && !import.meta.env.VITEST) {
    window.location.reload();
    return;
  }
  void i18n.changeLanguage(next);
}

/**
 * Inside the app this reads the provider. Outside it (isolated component
 * renders, previews, upstream tests) it drives i18next directly so consumers
 * such as `LanguageToggle` keep working without a provider.
 */
export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (context) return context;
  const current: UiLanguage = isUiLanguage(i18n.language) ? i18n.language : DEFAULT_UI_LANGUAGE;
  return {
    language: current,
    setLanguage: applyLanguageDirectly,
    toggleLanguage: () => applyLanguageDirectly(current === "ar" ? "en" : "ar"),
  };
}
