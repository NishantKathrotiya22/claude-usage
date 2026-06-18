import { prisma } from "./prisma";
import { toNum } from "./format";

export interface DeviceRow {
  id: string;
  deviceId: string;
  hostname: string;
  username: string;
  platform: string;
  arch: string;
  agentVersion: string;
  tokenFingerprint: string | null;
  lastSeen: string;
  createdAt: string;
  sessionCount: number;
  totalMessages: number;
  opusMessages: number;
  sonnetMessages: number;
  topModel: string | null;
  totalTokens: number;
}

/** All devices with rolled-up usage — backs the Devices page + /api/devices. */
export async function getDeviceRows(): Promise<DeviceRow[]> {
  const devices = await prisma.device.findMany({
    include: {
      usageStats: true,
      _count: { select: { sessions: true } },
    },
    orderBy: { lastSeen: "desc" },
  });

  return devices.map((d) => {
    let total = 0;
    let opus = 0;
    let sonnet = 0;
    let tokens = 0;
    let top: { model: string; count: number } | null = null;

    for (const u of d.usageStats) {
      total += u.messageCount;
      if (u.family === "opus") opus += u.messageCount;
      if (u.family === "sonnet") sonnet += u.messageCount;
      tokens +=
        toNum(u.inputTokens) +
        toNum(u.outputTokens) +
        toNum(u.cacheCreationTokens) +
        toNum(u.cacheReadTokens);
      if (!top || u.messageCount > top.count)
        top = { model: u.model, count: u.messageCount };
    }

    return {
      id: d.id,
      deviceId: d.deviceId,
      hostname: d.hostname,
      username: d.username,
      platform: d.platform,
      arch: d.arch,
      agentVersion: d.agentVersion,
      tokenFingerprint: d.tokenFingerprint,
      lastSeen: d.lastSeen.toISOString(),
      createdAt: d.createdAt.toISOString(),
      sessionCount: d._count.sessions,
      totalMessages: total,
      opusMessages: opus,
      sonnetMessages: sonnet,
      topModel: top?.model ?? null,
      totalTokens: tokens,
    };
  });
}

export interface GlobalSummary {
  deviceCount: number;
  activeNow: number;
  totalMessages: number;
  opusMessages: number;
  sonnetMessages: number;
  todayOpus: number;
  todaySonnet: number;
  totalTokens: number;
}

function todayUtc(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

export async function getGlobalSummary(): Promise<GlobalSummary> {
  const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000);
  const [deviceCount, activeNow, usageAgg, todayRows] = await Promise.all([
    prisma.device.count(),
    prisma.device.count({ where: { lastSeen: { gte: fifteenMinAgo } } }),
    prisma.usageStat.groupBy({
      by: ["family"],
      _sum: {
        messageCount: true,
        inputTokens: true,
        outputTokens: true,
        cacheCreationTokens: true,
        cacheReadTokens: true,
      },
    }),
    prisma.usageDaily.groupBy({
      by: ["family"],
      where: { date: todayUtc() },
      _sum: { messageCount: true },
    }),
  ]);

  let totalMessages = 0;
  let opus = 0;
  let sonnet = 0;
  let tokens = 0;
  for (const row of usageAgg) {
    const m = row._sum.messageCount ?? 0;
    totalMessages += m;
    if (row.family === "opus") opus += m;
    if (row.family === "sonnet") sonnet += m;
    tokens +=
      toNum(row._sum.inputTokens) +
      toNum(row._sum.outputTokens) +
      toNum(row._sum.cacheCreationTokens) +
      toNum(row._sum.cacheReadTokens);
  }

  let todayOpus = 0;
  let todaySonnet = 0;
  for (const row of todayRows) {
    if (row.family === "opus") todayOpus = row._sum.messageCount ?? 0;
    if (row.family === "sonnet") todaySonnet = row._sum.messageCount ?? 0;
  }

  return {
    deviceCount,
    activeNow,
    totalMessages,
    opusMessages: opus,
    sonnetMessages: sonnet,
    todayOpus,
    todaySonnet,
    totalTokens: tokens,
  };
}

export interface UsageRow {
  deviceId: string;
  hostname: string;
  model: string;
  family: string;
  messageCount: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
}

export async function getUsageRows(): Promise<UsageRow[]> {
  const rows = await prisma.usageStat.findMany({
    include: { device: { select: { hostname: true, deviceId: true } } },
    orderBy: { messageCount: "desc" },
  });
  return rows.map((u) => ({
    deviceId: u.device.deviceId,
    hostname: u.device.hostname,
    model: u.model,
    family: u.family,
    messageCount: u.messageCount,
    inputTokens: toNum(u.inputTokens),
    outputTokens: toNum(u.outputTokens),
    cacheReadTokens: toNum(u.cacheReadTokens),
    cacheCreationTokens: toNum(u.cacheCreationTokens),
  }));
}

export interface DailyPoint {
  date: string;
  opus: number;
  sonnet: number;
  other: number;
}

/** Daily message totals by family for the last `days` days (for the trend chart). */
export async function getDailySeries(days = 14): Promise<DailyPoint[]> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await prisma.usageDaily.groupBy({
    by: ["date", "family"],
    where: { date: { gte: since } },
    _sum: { messageCount: true },
    orderBy: { date: "asc" },
  });
  const map = new Map<string, DailyPoint>();
  for (const r of rows) {
    const key = r.date.toISOString().slice(0, 10);
    let pt = map.get(key);
    if (!pt) {
      pt = { date: key, opus: 0, sonnet: 0, other: 0 };
      map.set(key, pt);
    }
    const m = r._sum.messageCount ?? 0;
    if (r.family === "opus") pt.opus += m;
    else if (r.family === "sonnet") pt.sonnet += m;
    else pt.other += m;
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export interface SessionRow {
  sessionId: string;
  hostname: string;
  project: string | null;
  cwd: string | null;
  gitBranch: string | null;
  clientVersion: string | null;
  messageCount: number;
  startedAt: string | null;
  lastSeen: string | null;
}

export async function getSessionRows(limit = 200): Promise<SessionRow[]> {
  const rows = await prisma.session.findMany({
    include: { device: { select: { hostname: true } } },
    orderBy: { lastSeen: "desc" },
    take: limit,
  });
  return rows.map((s) => ({
    sessionId: s.sessionId,
    hostname: s.device.hostname,
    project: s.project,
    cwd: s.cwd,
    gitBranch: s.gitBranch,
    clientVersion: s.clientVersion,
    messageCount: s.messageCount,
    startedAt: s.startedAt?.toISOString() ?? null,
    lastSeen: s.lastSeen?.toISOString() ?? null,
  }));
}

export interface TokenGroup {
  tokenFingerprint: string;
  devices: { hostname: string; username: string; lastSeen: string }[];
}

/** Group devices by OAuth-credential fingerprint (device ↔ token mapping). */
export async function getTokenGroups(): Promise<TokenGroup[]> {
  const devices = await prisma.device.findMany({
    where: { tokenFingerprint: { not: null } },
    orderBy: { lastSeen: "desc" },
  });
  const map = new Map<string, TokenGroup>();
  for (const d of devices) {
    const fp = d.tokenFingerprint!;
    let g = map.get(fp);
    if (!g) {
      g = { tokenFingerprint: fp, devices: [] };
      map.set(fp, g);
    }
    g.devices.push({
      hostname: d.hostname,
      username: d.username,
      lastSeen: d.lastSeen.toISOString(),
    });
  }
  return [...map.values()];
}
