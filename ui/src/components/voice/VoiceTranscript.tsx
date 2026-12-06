import type { VoiceTranscriptEntry } from "@/lib/voice-transcript";
import { ANALYTICS_MASK_CLASS } from "@/lib/analytics/privacy";
import { cn } from "@/lib/utils";
import { useUiText } from "../../i18n/ui-text";

export interface VoiceTranscriptProps {
  entries: readonly VoiceTranscriptEntry[];
  agentName: string;
  unavailable?: boolean;
}

/** Announcements belong to the session controller, once per final segment. */
export function VoiceTranscript({ entries, agentName, unavailable = false }: VoiceTranscriptProps) {
  const tx = useUiText();
  if (unavailable) return <p className="text-sm text-muted-foreground">{tx("The transcript is unavailable. Your task history is still available.")}</p>;
  if (!entries.length) return <p className="text-sm text-muted-foreground">{tx("Your conversation will appear here.")}</p>;
  return (
    <ol aria-label={tx("Conversation transcript")} aria-live="off" className={cn("flex min-w-0 flex-col gap-4", ANALYTICS_MASK_CLASS)}>
      {entries.map((entry) => (
        <li key={entry.id} className="flex min-w-0 flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground break-words">
            {entry.source === "user" ? tx("You") : entry.source === "application" ? tx("Paperclip") : agentName}
            {!entry.final && !entry.interrupted && <span> {tx("· Speaking")}</span>}
            {entry.interrupted && <span> {tx("· Interrupted")}</span>}
          </span>
          <p className="whitespace-pre-wrap break-words text-sm">{entry.text}</p>
        </li>
      ))}
    </ol>
  );
}
