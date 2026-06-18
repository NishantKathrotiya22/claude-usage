import { NextResponse } from "next/server";
import type { UsageReport } from "@claude-monitor/shared";
import { prisma } from "@/lib/prisma";
import { isAuthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

function bi(n: number): bigint {
  return BigInt(Math.max(0, Math.round(n || 0)));
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let report: UsageReport;
  try {
    report = (await req.json()) as UsageReport;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }

  const d = report.device;
  if (!d?.deviceId || !d.hostname) {
    return NextResponse.json(
      { ok: false, error: "missing device identity" },
      { status: 400 },
    );
  }

  const lastSeen = report.collectedAt ? new Date(report.collectedAt) : new Date();

  // Upsert device first so we have its internal id for the child rows.
  const device = await prisma.device.upsert({
    where: { deviceId: d.deviceId },
    create: {
      deviceId: d.deviceId,
      hostname: d.hostname,
      username: d.username ?? "",
      platform: d.platform ?? "",
      arch: d.arch ?? "",
      osRelease: d.osRelease ?? "",
      agentVersion: d.agentVersion ?? "",
      tokenFingerprint: report.tokenFingerprint ?? null,
      lastSeen,
    },
    update: {
      hostname: d.hostname,
      username: d.username ?? "",
      platform: d.platform ?? "",
      arch: d.arch ?? "",
      osRelease: d.osRelease ?? "",
      agentVersion: d.agentVersion ?? "",
      tokenFingerprint: report.tokenFingerprint ?? null,
      lastSeen,
    },
  });

  const deviceId = device.id;
  const ops = [];

  // Cumulative usage per model (additive).
  for (const u of report.usage ?? []) {
    ops.push(
      prisma.usageStat.upsert({
        where: { deviceId_model: { deviceId, model: u.model } },
        create: {
          deviceId,
          model: u.model,
          family: u.family,
          messageCount: u.messageCount,
          inputTokens: bi(u.inputTokens),
          outputTokens: bi(u.outputTokens),
          cacheCreationTokens: bi(u.cacheCreationTokens),
          cacheReadTokens: bi(u.cacheReadTokens),
        },
        update: {
          family: u.family,
          messageCount: { increment: u.messageCount },
          inputTokens: { increment: bi(u.inputTokens) },
          outputTokens: { increment: bi(u.outputTokens) },
          cacheCreationTokens: { increment: bi(u.cacheCreationTokens) },
          cacheReadTokens: { increment: bi(u.cacheReadTokens) },
        },
      }),
    );
  }

  // Daily buckets (additive).
  for (const day of report.daily ?? []) {
    const date = new Date(`${day.date}T00:00:00.000Z`);
    ops.push(
      prisma.usageDaily.upsert({
        where: {
          deviceId_date_model: { deviceId, date, model: day.model },
        },
        create: {
          deviceId,
          date,
          model: day.model,
          family: day.family,
          messageCount: day.messageCount,
          inputTokens: bi(day.inputTokens),
          outputTokens: bi(day.outputTokens),
          cacheCreationTokens: bi(day.cacheCreationTokens),
          cacheReadTokens: bi(day.cacheReadTokens),
        },
        update: {
          family: day.family,
          messageCount: { increment: day.messageCount },
          inputTokens: { increment: bi(day.inputTokens) },
          outputTokens: { increment: bi(day.outputTokens) },
          cacheCreationTokens: { increment: bi(day.cacheCreationTokens) },
          cacheReadTokens: { increment: bi(day.cacheReadTokens) },
        },
      }),
    );
  }

  // Sessions (additive message counts; startedAt set once).
  for (const s of report.sessions ?? []) {
    const started = s.firstSeen ? new Date(s.firstSeen) : null;
    const seen = s.lastSeen ? new Date(s.lastSeen) : null;
    ops.push(
      prisma.session.upsert({
        where: { deviceId_sessionId: { deviceId, sessionId: s.sessionId } },
        create: {
          deviceId,
          sessionId: s.sessionId,
          cwd: s.cwd,
          gitBranch: s.gitBranch,
          project: s.project,
          clientVersion: s.clientVersion,
          messageCount: s.messageCount,
          startedAt: started,
          lastSeen: seen,
        },
        update: {
          cwd: s.cwd ?? undefined,
          gitBranch: s.gitBranch ?? undefined,
          project: s.project ?? undefined,
          clientVersion: s.clientVersion ?? undefined,
          messageCount: { increment: s.messageCount },
          lastSeen: seen ?? undefined,
        },
      }),
    );
  }

  await prisma.$transaction(ops);

  return NextResponse.json({
    ok: true,
    deviceId: d.deviceId,
    applied: {
      usageRows: report.usage?.length ?? 0,
      sessions: report.sessions?.length ?? 0,
    },
  });
}
