import type { ReactNode } from "react";
import type { ProviderFailure } from "@paperclipai/shared";
import { InlineBanner } from "./InlineBanner";
import { useUiText, uiText } from "../i18n/ui-text";

const labels: Record<ProviderFailure["category"], string> = {
  rate_limit: uiText("Rate limit reached"), quota_exhausted: uiText("Usage allowance exhausted"),
  authentication: uiText("Authentication failed"), permission: uiText("Access denied"),
  model_unavailable: uiText("Model unavailable"), invalid_request: uiText("Request rejected"),
  overloaded: uiText("Provider at capacity"), timeout: uiText("Provider timed out"), unknown: uiText("Provider error"),
};

export function ProviderFailureNotice({ failure, actions, children, className }: {
  failure: ProviderFailure; actions?: ReactNode; children?: ReactNode; className?: string;
}) {
  const tx = useUiText();
  const provider = ({ anthropic: tx("Claude"), openai: tx("OpenAI"), antigravity: tx("Google Antigravity"), google: tx("Google"), sandbox: tx("Sandbox provider") } as Record<string, string>)[failure.provider] ?? failure.provider;
  return (
    <InlineBanner tone="danger" title={`${provider}: ${labels[failure.category]}`} actions={actions} className={className}>
      <div className="flex flex-col gap-2">
        <p className="whitespace-pre-wrap break-words">{failure.message}</p>
        <p className="text-xs text-muted-foreground">
          {/* Provider codes and HTTP statuses stay in the run's diagnostics, not in front of people. */}
          {failure.phase === "startup" ? tx("Failed before work started") : tx("Failed during work")}
        </p>
        {failure.requestId && <p className="font-mono text-xs text-muted-foreground">{tx("Request: {{requestId}}", { requestId: failure.requestId })}</p>}
        {children}
      </div>
    </InlineBanner>
  );
}
