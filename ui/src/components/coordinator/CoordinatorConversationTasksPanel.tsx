import { useQueryView } from "@/components/QueryView";
import { useMemo, useState } from "react";
import { useCoordinatorChatTaskHandoffs } from "./CoordinatorChatTaskHandoffs";
import { CoordinatorCreatedTaskLink } from "./CoordinatorTaskCommitment";
import { ToolbarSearch } from "@/components/ToolbarSearch";
import { NativeSelect } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useUiText } from "../../i18n/ui-text";

/** The task list is source-conversation scoped, independent of reassignment. */
export function CoordinatorConversationTasksPanel({ conversationIssueId }: { conversationIssueId: string }) {
  const tx = useUiText();
  const tasks = useCoordinatorChatTaskHandoffs(conversationIssueId);
  const tasksView = useQueryView(tasks);
  const waiting = ["loading", "reconnecting"].includes(tasksView.kind);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return tasks.handoffs.filter(task => (!status || task.status === status) && (!needle || `${task.identifier ?? ""} ${task.title}`.toLocaleLowerCase().includes(needle)))
      .sort((a, b) => sort === "title" ? a.title.localeCompare(b.title) : (sort === "oldest" ? 1 : -1) * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
  }, [tasks.handoffs, query, status, sort]);
  return <section className="space-y-4" aria-label={tx("Tasks from this conversation")}>
    <div className="space-y-1"><h2 className="text-lg font-medium">{tx("Tasks")}</h2><p className="text-sm text-muted-foreground">{tx("Created from this conversation.")}</p></div>
    <ToolbarSearch query={query} onQueryChange={setQuery} label={tx("Search conversation tasks")} placeholder={tx("Search tasks or IDs…")} />
    <div className="flex flex-wrap gap-2">
      <NativeSelect value={status} onChange={event => setStatus(event.target.value)} aria-label={tx("Filter conversation tasks by status")} className="w-auto"><option value="">{tx("All statuses")}</option><option value="todo">{tx("Ready to start")}</option><option value="in_progress">{tx("In progress")}</option><option value="in_review">{tx("Needs review")}</option><option value="blocked">{tx("Blocked")}</option><option value="done">{tx("Done")}</option><option value="cancelled">{tx("Cancelled")}</option></NativeSelect>
      <NativeSelect value={sort} onChange={event => setSort(event.target.value)} aria-label={tx("Sort conversation tasks")} className="w-auto"><option value="newest">{tx("Newest first")}</option><option value="oldest">{tx("Oldest first")}</option><option value="title">{tx("Title")}</option></NativeSelect>
    </div>
    {waiting && <p role="status" className="text-sm text-muted-foreground">{tx("Loading tasks…")}</p>}
    {(tasksView.kind === "error") && <div role="alert" className="space-y-2"><p className="text-sm">{tx("Tasks couldn’t load.")}</p><Button variant="outline" onClick={() => void tasks.refetch()}>{tx("Retry")}</Button></div>}
    <div className="space-y-3">{visible.map(task => <div key={task.id} className="overflow-hidden rounded-xl border border-border bg-card"><CoordinatorCreatedTaskLink task={task} /></div>)}</div>
    {!waiting && !(tasksView.kind === "error") && !visible.length && <p className="py-4 text-sm text-muted-foreground">{query || status ? tx("No loaded tasks match these filters.") : tx("Tasks created from this conversation will appear here.")}</p>}
    {tasks.hasNextPage && <Button variant="outline" disabled={tasks.isFetchingNextPage} onClick={() => void tasks.fetchNextPage()}>{tasks.isFetchingNextPage ? tx("Loading…") : tx("Load more tasks")}</Button>}
  </section>;
}
