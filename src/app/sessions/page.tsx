import { getSessionRows } from "@/lib/queries";
import { timeAgo } from "@/lib/format";
import { PageHeader, Card, Table, Th, Td } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SessionsPage() {
  const sessions = await getSessionRows(300);

  return (
    <div>
      <PageHeader
        title="Sessions"
        description="Active and historical Claude Code sessions across all devices."
      />
      <Card className="p-0">
        <Table>
          <thead>
            <tr>
              <Th>Session</Th>
              <Th>Device</Th>
              <Th>Project</Th>
              <Th>Branch</Th>
              <Th>Client</Th>
              <Th className="text-right">Messages</Th>
              <Th>Last activity</Th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.sessionId} className="hover:bg-muted/20">
                <Td className="font-mono text-xs text-muted-foreground">
                  {s.sessionId.slice(0, 8)}
                </Td>
                <Td className="font-medium">{s.hostname}</Td>
                <Td>
                  <div>{s.project ?? "—"}</div>
                  {s.cwd ? (
                    <div className="max-w-xs truncate text-xs text-muted-foreground">
                      {s.cwd}
                    </div>
                  ) : null}
                </Td>
                <Td className="text-muted-foreground">{s.gitBranch ?? "—"}</Td>
                <Td className="text-muted-foreground">
                  {s.clientVersion ? `v${s.clientVersion}` : "—"}
                </Td>
                <Td className="text-right tabular-nums">
                  {s.messageCount.toLocaleString()}
                </Td>
                <Td className="text-muted-foreground">{timeAgo(s.lastSeen)}</Td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <Td className="text-muted-foreground">No sessions recorded yet.</Td>
              </tr>
            )}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
