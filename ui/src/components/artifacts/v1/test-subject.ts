import type { ArtifactSubject } from "./kinds";
import { uiText } from "../../../i18n/ui-text";

export function testSubject(overrides: Partial<ArtifactSubject> & Pick<ArtifactSubject, "kind">): ArtifactSubject {
  return { title: uiText("An artifact"), updatedAt: "2026-09-28T11:07:00", taskIdentifier: "ACM-3", ...overrides };
}
