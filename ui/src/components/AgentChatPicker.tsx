import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Agent } from "@paperclipai/shared";
import { AgentAvatar } from "@/components/AgentAvatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { useUiText } from "../i18n/ui-text";

export interface AgentChatPickerProps {
  agents: Agent[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (agent: Agent, signal?: AbortSignal) => void | Promise<void>;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  existingChatAgentIds?: readonly string[];
  unreadMessageCounts?: ReadonlyMap<string, number>;
  renderAgentIcon?: (agent: Agent) => ReactNode;
  trigger?: ReactNode;
}

export function AgentChatPicker({ open, onOpenChange, trigger, ...props }: AgentChatPickerProps) {
  const tx = useUiText();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent aria-describedby={undefined} className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="px-4 pt-4 pb-3">
          <DialogTitle>{tx("Chat with an agent")}</DialogTitle>
          {props.existingChatAgentIds && <p className="mt-2 text-sm text-muted-foreground">{tx("One conversation per agent. Pick up where you left off.")}</p>}
        </div>
        {/* The dialog unmounts its content on close, so each search starts empty. */}
        <AgentChatPickerResults key={String(open)} {...props} onComplete={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function AgentChatPickerResults({ agents, onSelect, onComplete, loading, error, onRetry, existingChatAgentIds, unreadMessageCounts, renderAgentIcon }: Omit<AgentChatPickerProps, "open" | "onOpenChange"> & { onComplete: () => void }) {
  const tx = useUiText();
  const existingIds = useMemo(() => new Set(existingChatAgentIds), [existingChatAgentIds]);
  const mounted = useRef(false);
  const selection = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; selection.current?.abort(); };
  }, []);
  const [search, setSearch] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  async function selectAgent(agent: Agent) {
    if (openingId) return;
    setOpeningId(agent.id);
    setSelectionError(null);
    const request = new AbortController();
    selection.current = request;
    try {
      await onSelect(agent, request.signal);
      if (mounted.current) onComplete();
    } catch (error) {
      setSelectionError(error instanceof Error ? error.message : tx("Couldn’t open chat. Try again."));
    } finally {
      setOpeningId(null);
    }
  }
  return (
    <Command>
      <CommandInput
        aria-label={tx("Search agents by name or role")}
        placeholder={tx("Search by name or role…")}
        value={search}
        onValueChange={setSearch}
      />
      {selectionError && <p role="alert" className="px-4 py-3 text-sm text-destructive">{selectionError}</p>}
      {openingId && <p role="status" className="sr-only">{tx("Opening conversation…")}</p>}
      {error ? (
        <div role="alert" className="flex flex-col items-start gap-2 p-4 text-sm">
          <p>{tx("Couldn’t load agents. Try again.")}</p>
          {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>{tx("Retry")}</Button>}
        </div>
      ) : loading ? (
        <p role="status" className="p-4 text-sm text-muted-foreground">{tx("Loading agents…")}</p>
      ) : (
        <CommandList>
          <CommandEmpty>
            <div className="flex flex-col items-center gap-2 px-4">
              <span>{agents.length ? tx("No agents match “{{search}}”", { search }) : tx("No agents yet.")}</span>
              {agents.length ? <>
                <span className="text-xs text-muted-foreground">{tx("Try another name or role.")}</span>
                <Button variant="ghost" size="sm" onClick={() => setSearch("")}>{tx("Clear search")}</Button>
              </> : <span className="text-xs text-muted-foreground">{tx("Create an agent from the Agents page to start chatting.")}</span>}
            </div>
          </CommandEmpty>
          <CommandGroup>
            {agents.map((agent) => {
              const unreadCount = unreadMessageCounts?.get(agent.id) ?? 0;
              return (
                <CommandItem
                  key={agent.id}
                  value={agent.id}
                  keywords={[agent.name, agent.title ?? "", agent.role]}
                  onSelect={() => { void selectAgent(agent); }}
                  disabled={openingId !== null}
                  className="gap-3 px-3 py-3"
                >
                  {renderAgentIcon ? renderAgentIcon(agent) : <AgentAvatar agent={agent} size={32} />}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-medium">{agent.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{agent.title ?? agent.role}</span>
                  </span>
                  {unreadCount > 0 && <Badge variant="ghost" aria-label={(unreadCount === 1) ? tx("{{unreadCount}} unread message from {{name}}", { unreadCount, name: agent.name }) : tx("{{unreadCount}} unread messages from {{name}}", { unreadCount, name: agent.name })} className="shrink-0 bg-primary font-mono tabular-nums text-primary-foreground">{unreadCount}</Badge>}
                  {existingChatAgentIds && <span className="shrink-0 text-xs text-muted-foreground">{existingIds.has(agent.id) ? tx("Open chat") : tx("New chat")}</span>}
                  {agent.status === "paused" && <span className="text-xs text-(--status-agent-paused)">{tx("Paused")}</span>}
                  {agent.status === "terminated" && <span className="text-xs text-muted-foreground">{tx("Terminated")}</span>}
                  {agent.status === "pending_approval" && <span className="text-xs text-muted-foreground">{tx("Awaiting approval")}</span>}
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      )}
    </Command>
  );
}
