import type { FinanceByKind } from "@paperclipai/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { financeEventKindDisplayName, formatCents } from "@/lib/utils";
import { useUiText } from "../i18n/ui-text";

interface FinanceKindCardProps {
  rows: FinanceByKind[];
}

export function FinanceKindCard({ rows }: FinanceKindCardProps) {
  const tx = useUiText();
  return (
    <Card>
      <CardHeader className="px-4 pt-4 pb-1">
        <CardTitle className="text-base">{tx("Financial event mix")}</CardTitle>
        <CardDescription>{tx("Account-level charges grouped by event kind.")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 px-4 pb-4 pt-3">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tx("No finance events in this period.")}</p>
        ) : (
          rows.map((row) => (
            <div
              key={`${row.eventKind}:${row.currency}`}
              className="flex items-center justify-between gap-3 border border-border px-3 py-2"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{financeEventKindDisplayName(row.eventKind)}</div>
                <div className="text-xs text-muted-foreground">{(row.eventCount === 1) ? ((row.billerCount === 1) ? tx("{{eventCount}} event · {{billerCount}} biller", { eventCount: row.eventCount, billerCount: row.billerCount }) : tx("{{eventCount}} event · {{billerCount}} billers", { eventCount: row.eventCount, billerCount: row.billerCount })) : ((row.billerCount === 1) ? tx("{{eventCount}} events · {{billerCount}} biller", { eventCount: row.eventCount, billerCount: row.billerCount }) : tx("{{eventCount}} events · {{billerCount}} billers", { eventCount: row.eventCount, billerCount: row.billerCount }))}</div>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-sm font-medium">{formatCents(row.netCents, row.currency)}</div>
                <div className="text-xs text-muted-foreground">{tx("{{debitCents}} debits", { debitCents: formatCents(row.debitCents, row.currency) })}</div>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
