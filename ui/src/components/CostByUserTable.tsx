import type { CostByUserReport } from "@paperclipai/shared";
import { CostAmount } from "./CostAmount";
import { Identity } from "./Identity";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { formatTokens } from "../lib/utils";
import { useUiText } from "../i18n/ui-text";

export function CostByUserTable({ report }: { report: CostByUserReport }) {
  const tx = useUiText();
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="gap-0 px-5">
        <CardTitle className="text-base">{tx("By user")}</CardTitle>
      </CardHeader>
      <CardContent className="px-5">
        <div className="overflow-x-auto">
          <table aria-label={tx("Costs by user")} className="w-full text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="py-2 pr-4 text-left font-medium">{tx("User")}</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">{tx("Runs")}</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">{tx("Input")}</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">{tx("Output")}</th>
                <th scope="col" className="py-2 pl-4 text-right font-medium">{tx("Cost")}</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.length === 0 && (
                <tr><td colSpan={5} className="py-3 text-muted-foreground">{tx("No user-attributed costs yet.")}</td></tr>
              )}
              {report.rows.map(row => (
                <tr key={row.userId ?? "unattributed"} className="border-b border-border last:border-0">
                  <th scope="row" className="py-3 pr-4 text-left font-normal">
                    {row.userId ? <Identity name={row.userName ?? tx("Unknown user")} avatarUrl={row.userImage} /> : tx("Unattributed")}
                  </th>
                  <td className="px-4 py-3 text-right tabular-nums">{row.runCount.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatTokens(row.inputTokens + row.cachedInputTokens)}
                    {row.cachedInputTokens > 0 && <div className="whitespace-nowrap text-xs text-muted-foreground">{tx("{{cachedInputTokens}} cached", { cachedInputTokens: formatTokens(row.cachedInputTokens) })}</div>}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatTokens(row.outputTokens)}</td>
                  <td className="py-3 pl-4 text-right tabular-nums">
                    <CostAmount costCents={row.costCents} eventCount={row.eventCount} estimatedEventCount={row.estimatedEventCount} unpricedEventCount={row.unpricedEventCount} />
                    {row.unpricedEventCount > 0 && <div className="whitespace-nowrap text-xs text-muted-foreground">{(row.unpricedEventCount === 1) ? tx("{{unpricedEventCount}} unpriced charge", { unpricedEventCount: row.unpricedEventCount }) : tx("{{unpricedEventCount}} unpriced charges", { unpricedEventCount: row.unpricedEventCount })}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {report.rows.some(row => row.userId === null) && (
          <p className="mt-3 text-xs text-muted-foreground">{tx("Unattributed costs have no recorded user in this organization.")}</p>
        )}
      </CardContent>
    </Card>
  );
}
