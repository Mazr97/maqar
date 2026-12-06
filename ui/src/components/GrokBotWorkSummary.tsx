import { describeError } from "@/api/errors";
import { useQuery } from "@tanstack/react-query";
import { grokBotApi } from "@/api/grokBot";
import { Link } from "@/lib/router";
import { useUiText } from "../i18n/ui-text";
/** Reports observed Paperclip activity; this is not a provider availability indicator. */
export function GrokBotWorkSummary({ companyId, agentId }: { companyId: string; agentId: string }) {
  const tx = useUiText();
  const state = useQuery({ queryKey: ["grok-binding", companyId, agentId], queryFn: ({ signal }) => grokBotApi.connection(companyId, agentId, signal), refetchInterval: 10000 });
  const data = state.data, binding = data?.binding, routine = binding?.routine;
  return <div className="space-y-2 text-sm">
    {state.error && <p role="alert" className="text-destructive">{tx("Connection status could not be refreshed. {{body}}", { body: describeError(state.error).body })}</p>}
    <p>{data?.recoveryNeeded ? tx("Recovery needed") : binding?.assignment?.status === "offered" ? tx("Awaiting acknowledgement") : binding?.assignment ? tx("Working in Grok Bot") : routine?.verified ? tx("No active Paperclip work session") : tx("Connection setup incomplete")}</p>
    {data?.currentTask && <Link className="underline" to={`/issues/${data.currentTask.id}`}>{data.currentTask.identifier}: {data.currentTask.title}</Link>}
    <p className="text-muted-foreground">{tx("Queued tasks: {{queuedTaskCount}}", { queuedTaskCount: data?.queuedTaskCount ?? "Checking…" })}</p>
    <p className="text-muted-foreground">{tx("Last contact:")} {routine?.lastContactAt ? new Date(routine.lastContactAt).toLocaleString() : tx("Not observed")}</p>
    <p className="text-xs text-muted-foreground">{tx("Shows Paperclip-reported activity. Open the Grok Bot desktop app to inspect the Bot’s complete activity.")}</p>
  </div>;
}
