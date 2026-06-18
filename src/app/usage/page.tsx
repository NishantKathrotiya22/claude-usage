import { getUsageRows, getDailySeries, getGlobalSummary } from "@/lib/queries";
import { compact, full } from "@/lib/format";
import {
  StatCard,
  PageHeader,
  Card,
  Table,
  Th,
  Td,
  FamilyBadge,
} from "@/components/ui";
import { DailyChart } from "@/components/DailyChart";

export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const [usage, daily, summary] = await Promise.all([
    getUsageRows(),
    getDailySeries(21),
    getGlobalSummary(),
  ]);

  return (
    <div>
      <PageHeader
        title="Usage"
        description="Message counts and real token usage per device and model. Sorted by heaviest usage."
      />

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Opus messages"
          value={full(summary.opusMessages)}
          accent="opus"
        />
        <StatCard
          label="Sonnet messages"
          value={full(summary.sonnetMessages)}
          accent="sonnet"
        />
        <StatCard label="Total messages" value={full(summary.totalMessages)} />
        <StatCard label="Total tokens" value={compact(summary.totalTokens)} />
      </div>

      <div className="mb-8">
        <DailyChart data={daily} />
      </div>

      <Card className="p-0">
        <Table>
          <thead>
            <tr>
              <Th>Device</Th>
              <Th>Model</Th>
              <Th></Th>
              <Th className="text-right">Messages</Th>
              <Th className="text-right">Input tok</Th>
              <Th className="text-right">Output tok</Th>
              <Th className="text-right">Cache read</Th>
            </tr>
          </thead>
          <tbody>
            {usage.map((u) => (
              <tr key={`${u.deviceId}-${u.model}`} className="hover:bg-muted/20">
                <Td className="font-medium">{u.hostname}</Td>
                <Td className="text-muted-foreground">{u.model}</Td>
                <Td>
                  <FamilyBadge family={u.family} />
                </Td>
                <Td className="text-right tabular-nums">
                  {u.messageCount.toLocaleString()}
                </Td>
                <Td className="text-right tabular-nums text-muted-foreground">
                  {compact(u.inputTokens)}
                </Td>
                <Td className="text-right tabular-nums text-muted-foreground">
                  {compact(u.outputTokens)}
                </Td>
                <Td className="text-right tabular-nums text-muted-foreground">
                  {compact(u.cacheReadTokens)}
                </Td>
              </tr>
            ))}
            {usage.length === 0 && (
              <tr>
                <Td className="text-muted-foreground">No usage recorded yet.</Td>
              </tr>
            )}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
