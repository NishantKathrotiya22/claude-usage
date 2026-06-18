import { getTokenGroups } from "@/lib/queries";
import { timeAgo } from "@/lib/format";
import { PageHeader, Card, Table, Th, Td } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TokensPage() {
  const groups = await getTokenGroups();

  return (
    <div>
      <PageHeader
        title="OAuth Tokens"
        description="Each fingerprint identifies one Claude OAuth credential and the machines using it. Fingerprints are one-way hashes — the raw token is never stored or transmitted."
      />

      <Card className="mb-6 border-amber-500/30 bg-amber-500/5">
        <div className="text-sm">
          <span className="font-medium text-amber-300">Revocation deferred.</span>{" "}
          <span className="text-muted-foreground">
            There is no Anthropic API to revoke a single device&apos;s OAuth token
            on a shared account, so this build maps devices to tokens for
            visibility only. To cut off access today, rotate the shared
            account&apos;s credentials (logs out every device).
          </span>
        </div>
      </Card>

      <div className="space-y-4">
        {groups.map((g) => (
          <Card key={g.tokenFingerprint} className="p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="font-mono text-xs text-muted-foreground">
                {g.tokenFingerprint}
              </div>
              <div className="text-xs text-muted-foreground">
                {g.devices.length} device{g.devices.length === 1 ? "" : "s"}
              </div>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Hostname</Th>
                  <Th>User</Th>
                  <Th>Last seen</Th>
                </tr>
              </thead>
              <tbody>
                {g.devices.map((d, i) => (
                  <tr key={i}>
                    <Td className="font-medium">{d.hostname}</Td>
                    <Td className="text-muted-foreground">{d.username}</Td>
                    <Td className="text-muted-foreground">{timeAgo(d.lastSeen)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        ))}
        {groups.length === 0 && (
          <Card>
            <div className="text-sm text-muted-foreground">
              No token fingerprints reported yet.
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
