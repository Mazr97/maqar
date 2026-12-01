// @vitest-environment jsdom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { i18n } from "../i18n";
import { LANGUAGE_STORAGE_KEY } from "../i18n/ui-language";
import { LanguageProvider, useLanguage } from "./LanguageContext";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let latest: ReturnType<typeof useLanguage> | null = null;

function Probe() {
  latest = useLanguage();
  return null;
}

function mount() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <LanguageProvider reloadOnChange={false}>
        <Probe />
      </LanguageProvider>,
    );
  });
  return () => {
    act(() => root.unmount());
    container.remove();
  };
}

describe("LanguageProvider", () => {
  let unmount: (() => void) | null = null;

  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = "en";
    document.documentElement.dir = "";
    latest = null;
  });

  afterEach(async () => {
    unmount?.();
    unmount = null;
    await i18n.changeLanguage("en");
  });

  it("defaults to English and does not persist until the user chooses", () => {
    unmount = mount();
    expect(latest?.language).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
  });

  it("toggles to Arabic and switches the document to right-to-left, i18next and storage", async () => {
    unmount = mount();
    await act(async () => {
      latest?.toggleLanguage();
    });
    expect(latest?.language).toBe("ar");
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(i18n.language).toBe("ar");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("ar");
  });

  it("restores the stored language on mount", () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "ar");
    unmount = mount();
    expect(latest?.language).toBe("ar");
    expect(document.documentElement.lang).toBe("ar");
  });

  it("works without a provider by driving i18next directly", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() => {
      root.render(<Probe />);
    });
    expect(latest?.language).toBe("en");
    await act(async () => {
      latest?.toggleLanguage();
    });
    expect(i18n.language).toBe("ar");
    expect(document.documentElement.lang).toBe("ar");
    act(() => root.unmount());
    container.remove();
  });

  it("ignores unknown stored values", () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "fr");
    unmount = mount();
    expect(latest?.language).toBe("en");
  });
});
