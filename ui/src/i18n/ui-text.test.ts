import { describe, expect, it } from "vitest";

import { i18n } from "./index";
import { validateLocaleMessages } from "./locale-validation";
import { uiMessages, uiText } from "./ui-text";

describe("Paperclip AR ui text layer", () => {
  for (const [locale, messages] of Object.entries(uiMessages)) {
    it(`${locale} messages are non-empty and pass the upstream safety checks`, () => {
      // The English source text is the key, so it doubles as the reference.
      const reference = Object.fromEntries(Object.keys(messages).map((key) => [key, key]));
      expect(validateLocaleMessages(messages, reference)).toEqual([]);
      for (const [key, value] of Object.entries(messages)) {
        expect(key.trim().length, "empty key").toBeGreaterThan(0);
        expect(value.trim().length, `empty translation for ${JSON.stringify(key)}`).toBeGreaterThan(0);
      }
    });
  }

  it("returns the English source text in English and when no translation exists", async () => {
    await i18n.changeLanguage("en");
    expect(uiText("Tasks")).toBe("Tasks");
    expect(uiText("This sentence has no translation.")).toBe("This sentence has no translation.");
  });

  it("translates known text in Arabic and falls back to English otherwise", async () => {
    await i18n.changeLanguage("ar");
    try {
      expect(uiText("Tasks")).toBe(uiMessages.ar["Tasks"]);
      expect(uiText("This sentence has no translation.")).toBe("This sentence has no translation.");
    } finally {
      await i18n.changeLanguage("en");
    }
  });

  it("treats dots and colons in source text as plain characters", async () => {
    await i18n.changeLanguage("ar");
    try {
      expect(uiText("No tasks yet.")).toBe(uiMessages.ar["No tasks yet."]);
      expect(uiText("Status: unknown")).toBe("Status: unknown");
    } finally {
      await i18n.changeLanguage("en");
    }
  });

  it("interpolates placeholders in the fallback text", () => {
    expect(uiText("{{count}} tasks remaining", { count: 3 })).toBe("3 tasks remaining");
  });
});
