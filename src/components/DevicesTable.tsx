"use client";

import { useMemo, useState } from "react";
import type { DeviceRow } from "@/lib/queries";
import { compact, timeAgo, isActiveNow } from "@/lib/format";
import { Table, Th, Td, Dot, FamilyBadge } from "./ui";
import { classifyModel } from "@claude-monitor/shared";

type SortKey = "hostname" | "totalMessages" | "opusMessages" | "lastSeen";

export function DevicesTable({ rows }: { rows: DeviceRow[] }) {
  const [query, setQuery] = useState("");
  const [opusOnly, setOpusOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("totalMessages");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let r = rows.filter(
      (d) =>
        !q ||
        d.hostname.toLowerCase().includes(q) ||
        d.username.toLowerCase().includes(q),
    );
    if (opusOnly) r = r.filter((d) => d.opusMessages > 0);
    r = [...r].sort((a, b) => {
      if (sort === "hostname") return a.hostname.localeCompare(b.hostname);
      if (sort === "lastSeen") return b.lastSeen.localeCompare(a.lastSeen);
      if (sort === "opusMessages") return b.opusMessages - a.opusMessages;
      return b.totalMessages - a.totalMessages;
    });
    return r;
  }, [rows, query, opusOnly, sort]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search hostname or user…"
          className="w-64 rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-muted-foreground"
        />
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={opusOnly}
            onChange={(e) => setOpusOnly(e.target.checked)}
            className="accent-opus"
          />
          Active Opus users only
        </label>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Sort</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-lg border border-border bg-card px-2 py-1.5 outline-none"
          >
            <option value="totalMessages">Total messages</option>
            <option value="opusMessages">Opus messages</option>
            <option value="lastSeen">Last seen</option>
            <option value="hostname">Hostname</option>
          </select>
        </div>
      </div>

      <Table>
        <thead>
          <tr>
            <Th></Th>
            <Th>Device</Th>
            <Th>User</Th>
            <Th>Top model</Th>
            <Th className="text-right">Messages</Th>
            <Th className="text-right">Opus / Sonnet</Th>
            <Th className="text-right">Tokens</Th>
            <Th className="text-right">Sessions</Th>
            <Th>Last seen</Th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((d) => (
            <tr key={d.deviceId} className="hover:bg-muted/20">
              <Td>
                <Dot active={isActiveNow(d.lastSeen)} />
              </Td>
              <Td>
                <div className="font-medium">{d.hostname}</div>
                <div className="text-xs text-muted-foreground">
                  {d.platform}/{d.arch} · v{d.agentVersion}
                </div>
              </Td>
              <Td className="text-muted-foreground">{d.username}</Td>
              <Td>
                {d.topModel ? (
                  <div className="flex items-center gap-2">
                    <FamilyBadge family={classifyModel(d.topModel)} />
                    <span className="text-xs text-muted-foreground">
                      {d.topModel}
                    </span>
                  </div>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </Td>
              <Td className="text-right tabular-nums">
                {d.totalMessages.toLocaleString()}
              </Td>
              <Td className="text-right tabular-nums">
                <span className="text-opus">{d.opusMessages.toLocaleString()}</span>
                <span className="text-muted-foreground"> / </span>
                <span className="text-sonnet">
                  {d.sonnetMessages.toLocaleString()}
                </span>
              </Td>
              <Td className="text-right tabular-nums text-muted-foreground">
                {compact(d.totalTokens)}
              </Td>
              <Td className="text-right tabular-nums">{d.sessionCount}</Td>
              <Td className="text-muted-foreground">{timeAgo(d.lastSeen)}</Td>
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr>
              <Td className="text-muted-foreground" >
                <span className="px-0">No devices match.</span>
              </Td>
            </tr>
          )}
        </tbody>
      </Table>
    </div>
  );
}
