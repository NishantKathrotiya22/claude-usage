import { getDeviceRows, getGlobalSummary } from "@/lib/queries";
import { compact } from "@/lib/format";
import { StatCard, PageHeader } from "@/components/ui";
import { DevicesTable } from "@/components/DevicesTable";

export const dynamic = "force-dynamic";

export default async function DevicesPage() {
  const [rows, summary] = await Promise.all([
    getDeviceRows(),
    getGlobalSummary(),
  ]);

  return (
    <div>
      <PageHeader
        title="Devices"
        description="Every machine reporting Claude Code usage on the shared account."
      />

      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Devices"
          value={summary.deviceCount}
          sub={`${summary.activeNow} active now`}
        />
        <StatCard
          label="Opus today"
          value={summary.todayOpus.toLocaleString()}
          accent="opus"
          sub="messages (UTC)"
        />
        <StatCard
          label="Sonnet today"
          value={summary.todaySonnet.toLocaleString()}
          accent="sonnet"
          sub="messages (UTC)"
        />
        <StatCard
          label="Total tokens"
          value={compact(summary.totalTokens)}
          sub={`${summary.totalMessages.toLocaleString()} messages all-time`}
        />
      </div>

      <DevicesTable rows={rows} />
    </div>
  );
}
