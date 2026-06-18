#!/usr/bin/env node
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/config.ts
var import_node_os = __toESM(require("node:os"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_node_fs = __toESM(require("node:fs"), 1);
var HOME = import_node_os.default.homedir();
function fromConfigFile(stateDir) {
  const p = import_node_path.default.join(stateDir, "config.json");
  try {
    return JSON.parse(import_node_fs.default.readFileSync(p, "utf8"));
  } catch {
    return {};
  }
}
function loadConfig() {
  const stateDir = process.env.CLAUDE_MONITOR_STATE_DIR || import_node_path.default.join(HOME, ".claude-monitor");
  const file = fromConfigFile(stateDir);
  const cfg = {
    apiUrl: process.env.MONITOR_API_URL || file.apiUrl || "http://localhost:3000",
    deviceSecret: process.env.MONITOR_DEVICE_SECRET || file.deviceSecret || "",
    projectsDir: process.env.CLAUDE_PROJECTS_DIR || file.projectsDir || import_node_path.default.join(HOME, ".claude", "projects"),
    stateDir,
    intervalMs: Number(process.env.MONITOR_INTERVAL_MS) || file.intervalMs || 5 * 60 * 1e3,
    enableTokenFingerprint: process.env.MONITOR_TOKEN_FINGERPRINT === "false" ? false : file.enableTokenFingerprint ?? true
  };
  return cfg;
}

// src/device.ts
var import_node_os2 = __toESM(require("node:os"), 1);
var import_node_path2 = __toESM(require("node:path"), 1);
var import_node_fs2 = __toESM(require("node:fs"), 1);
var import_node_crypto = require("node:crypto");
var AGENT_VERSION = "1.0.0";
function getDeviceInfo(stateDir) {
  import_node_fs2.default.mkdirSync(stateDir, { recursive: true });
  const file = import_node_path2.default.join(stateDir, "device.json");
  let deviceId;
  try {
    const existing = JSON.parse(import_node_fs2.default.readFileSync(file, "utf8"));
    deviceId = existing.deviceId || (0, import_node_crypto.randomUUID)();
  } catch {
    deviceId = (0, import_node_crypto.randomUUID)();
  }
  const info = {
    deviceId,
    hostname: import_node_os2.default.hostname(),
    username: import_node_os2.default.userInfo().username,
    platform: process.platform,
    arch: import_node_os2.default.arch(),
    osRelease: import_node_os2.default.release(),
    agentVersion: AGENT_VERSION
  };
  import_node_fs2.default.writeFileSync(file, JSON.stringify(info, null, 2));
  return info;
}

// src/checkpoint.ts
var import_node_path3 = __toESM(require("node:path"), 1);
var import_node_fs3 = __toESM(require("node:fs"), 1);
function loadCheckpoints(stateDir) {
  const p = import_node_path3.default.join(stateDir, "checkpoints.json");
  try {
    return JSON.parse(import_node_fs3.default.readFileSync(p, "utf8"));
  } catch {
    return {};
  }
}
function saveCheckpoints(stateDir, store) {
  import_node_fs3.default.mkdirSync(stateDir, { recursive: true });
  const p = import_node_path3.default.join(stateDir, "checkpoints.json");
  const tmp = p + ".tmp";
  import_node_fs3.default.writeFileSync(tmp, JSON.stringify(store));
  import_node_fs3.default.renameSync(tmp, p);
}

// src/parser.ts
var import_node_path4 = __toESM(require("node:path"), 1);
var import_node_fs4 = __toESM(require("node:fs"), 1);

// ../../packages/shared/dist/index.js
function classifyModel(model) {
  if (!model)
    return "other";
  const m = model.toLowerCase();
  if (m.includes("opus"))
    return "opus";
  if (m.includes("sonnet"))
    return "sonnet";
  return "other";
}

// src/parser.ts
function num(v) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}
function scanProjects(projectsDir, checkpoints) {
  const usageByModel = /* @__PURE__ */ new Map();
  const dailyByKey = /* @__PURE__ */ new Map();
  const sessions = /* @__PURE__ */ new Map();
  let filesScanned = 0;
  let newLines = 0;
  let projectDirs = [];
  try {
    projectDirs = import_node_fs4.default.readdirSync(projectsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return emptyResult();
  }
  for (const slug of projectDirs) {
    const dir = import_node_path4.default.join(projectsDir, slug);
    let files;
    try {
      files = import_node_fs4.default.readdirSync(dir).filter((f) => f.endsWith(".jsonl"));
    } catch {
      continue;
    }
    for (const fileName of files) {
      const filePath = import_node_path4.default.join(dir, fileName);
      let size;
      try {
        size = import_node_fs4.default.statSync(filePath).size;
      } catch {
        continue;
      }
      const cp = checkpoints[filePath] ?? { lastByteProcessed: 0, lastSize: 0 };
      let start = cp.lastByteProcessed;
      if (size < cp.lastSize) start = 0;
      if (size === start) continue;
      if (size < start) start = 0;
      const fd = import_node_fs4.default.openSync(filePath, "r");
      try {
        const length = size - start;
        const buf = Buffer.allocUnsafe(length);
        import_node_fs4.default.readSync(fd, buf, 0, length, start);
        const lastNl = buf.lastIndexOf(10);
        if (lastNl === -1) {
          checkpoints[filePath] = { lastByteProcessed: start, lastSize: size };
          continue;
        }
        const complete = buf.subarray(0, lastNl + 1).toString("utf8");
        const consumed = lastNl + 1;
        for (const line of complete.split("\n")) {
          if (!line.trim()) continue;
          newLines++;
          ingestLine(line, slug, usageByModel, dailyByKey, sessions);
        }
        checkpoints[filePath] = {
          lastByteProcessed: start + consumed,
          lastSize: size
        };
        filesScanned++;
      } finally {
        import_node_fs4.default.closeSync(fd);
      }
    }
  }
  const usage = [];
  let messages = 0;
  let opusMessages = 0;
  let sonnetMessages = 0;
  for (const acc of usageByModel.values()) {
    const family = classifyModel(acc.model);
    messages += acc.messageCount;
    if (family === "opus") opusMessages += acc.messageCount;
    if (family === "sonnet") sonnetMessages += acc.messageCount;
    usage.push({
      model: acc.model,
      family,
      messageCount: acc.messageCount,
      inputTokens: acc.inputTokens,
      outputTokens: acc.outputTokens,
      cacheCreationTokens: acc.cacheCreationTokens,
      cacheReadTokens: acc.cacheReadTokens
    });
  }
  const daily = [];
  for (const acc of dailyByKey.values()) {
    daily.push({
      date: acc.date,
      model: acc.model,
      family: classifyModel(acc.model),
      messageCount: acc.messageCount,
      inputTokens: acc.inputTokens,
      outputTokens: acc.outputTokens,
      cacheCreationTokens: acc.cacheCreationTokens,
      cacheReadTokens: acc.cacheReadTokens
    });
  }
  return {
    usage,
    daily,
    sessions: [...sessions.values()],
    totals: { messages, opusMessages, sonnetMessages },
    filesScanned,
    newLines
  };
}
function ingestLine(line, slug, usageByModel, dailyByKey, sessions) {
  let entry;
  try {
    entry = JSON.parse(line);
  } catch {
    return;
  }
  if (entry?.type !== "assistant") return;
  const msg = entry.message ?? {};
  const model = msg.model;
  if (!model || model.startsWith("<")) return;
  const u = msg.usage ?? {};
  let acc = usageByModel.get(model);
  if (!acc) {
    acc = {
      model,
      messageCount: 0,
      inputTokens: 0,
      outputTokens: 0,
      cacheCreationTokens: 0,
      cacheReadTokens: 0
    };
    usageByModel.set(model, acc);
  }
  const inTok = num(u.input_tokens);
  const outTok = num(u.output_tokens);
  const cacheCreate = num(u.cache_creation_input_tokens);
  const cacheRead = num(u.cache_read_input_tokens);
  acc.messageCount++;
  acc.inputTokens += inTok;
  acc.outputTokens += outTok;
  acc.cacheCreationTokens += cacheCreate;
  acc.cacheReadTokens += cacheRead;
  const tsStr = entry.timestamp;
  if (typeof tsStr === "string" && tsStr.length >= 10) {
    const date = tsStr.slice(0, 10);
    const key = `${date}|${model}`;
    let d = dailyByKey.get(key);
    if (!d) {
      d = {
        date,
        model,
        messageCount: 0,
        inputTokens: 0,
        outputTokens: 0,
        cacheCreationTokens: 0,
        cacheReadTokens: 0
      };
      dailyByKey.set(key, d);
    }
    d.messageCount++;
    d.inputTokens += inTok;
    d.outputTokens += outTok;
    d.cacheCreationTokens += cacheCreate;
    d.cacheReadTokens += cacheRead;
  }
  const sessionId = entry.sessionId;
  if (!sessionId) return;
  const cwd = entry.cwd ?? null;
  const ts2 = entry.timestamp ?? null;
  let s = sessions.get(sessionId);
  if (!s) {
    s = {
      sessionId,
      cwd,
      gitBranch: entry.gitBranch ?? null,
      project: cwd ? import_node_path4.default.basename(cwd) : slug,
      firstSeen: ts2,
      lastSeen: ts2,
      messageCount: 0,
      clientVersion: entry.version ?? null
    };
    sessions.set(sessionId, s);
  }
  s.messageCount++;
  if (cwd) s.cwd = cwd;
  if (entry.gitBranch) s.gitBranch = entry.gitBranch;
  if (entry.version) s.clientVersion = entry.version;
  if (ts2) {
    if (!s.firstSeen || ts2 < s.firstSeen) s.firstSeen = ts2;
    if (!s.lastSeen || ts2 > s.lastSeen) s.lastSeen = ts2;
  }
}
function emptyResult() {
  return {
    usage: [],
    daily: [],
    sessions: [],
    totals: { messages: 0, opusMessages: 0, sonnetMessages: 0 },
    filesScanned: 0,
    newLines: 0
  };
}

// src/fingerprint.ts
var import_node_os3 = __toESM(require("node:os"), 1);
var import_node_path5 = __toESM(require("node:path"), 1);
var import_node_fs5 = __toESM(require("node:fs"), 1);
var import_node_crypto2 = require("node:crypto");
var import_node_child_process = require("node:child_process");
function readTokenFingerprint() {
  const raw = readRawCredential();
  if (!raw) return null;
  let material = raw;
  try {
    const parsed = JSON.parse(raw);
    const oauth = parsed.claudeAiOauth ?? parsed;
    material = oauth.subscriptionType && oauth.accessToken ? `${oauth.subscriptionType}:${oauth.accessToken}` : oauth.accessToken ?? oauth.refreshToken ?? raw;
  } catch {
  }
  const digest = (0, import_node_crypto2.createHash)("sha256").update(material).digest("hex");
  return `sha256:${digest.slice(0, 24)}`;
}
function readRawCredential() {
  if (process.platform === "darwin") {
    try {
      const out = (0, import_node_child_process.execFileSync)(
        "security",
        ["find-generic-password", "-s", "Claude Code-credentials", "-w"],
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
      );
      const trimmed = out.trim();
      if (trimmed) return trimmed;
    } catch {
    }
  }
  const file = import_node_path5.default.join(import_node_os3.default.homedir(), ".claude", ".credentials.json");
  try {
    return import_node_fs5.default.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

// src/reporter.ts
async function sendReport(cfg, report) {
  const url = new URL("/api/report", cfg.apiUrl).toString();
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${cfg.deviceSecret}`
    },
    body: JSON.stringify(report)
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`ingest failed: ${res.status} ${res.statusText} ${text}`);
  }
  return await res.json();
}

// src/index.ts
function buildReport(cfg, dryRun) {
  const device = getDeviceInfo(cfg.stateDir);
  const checkpoints = loadCheckpoints(cfg.stateDir);
  const scan = scanProjects(cfg.projectsDir, checkpoints);
  const report = {
    device,
    tokenFingerprint: cfg.enableTokenFingerprint ? readTokenFingerprint() : null,
    collectedAt: (/* @__PURE__ */ new Date()).toISOString(),
    usage: scan.usage,
    daily: scan.daily,
    sessions: scan.sessions,
    totals: scan.totals
  };
  return { report, checkpoints, scan, dryRun };
}
async function runOnce(cfg) {
  const { report, checkpoints, scan } = buildReport(cfg, false);
  if (scan.newLines === 0) {
    console.log(`[${ts()}] no new activity`);
    return;
  }
  if (!cfg.deviceSecret) {
    throw new Error(
      "MONITOR_DEVICE_SECRET is not set \u2014 refusing to send. Use `scan` for a dry run."
    );
  }
  const resp = await sendReport(cfg, report);
  saveCheckpoints(cfg.stateDir, checkpoints);
  console.log(
    `[${ts()}] reported ${scan.newLines} new lines \xB7 ${report.totals.messages} msgs (opus ${report.totals.opusMessages} / sonnet ${report.totals.sonnetMessages}) \xB7 ${report.sessions.length} sessions \xB7 applied ${resp.applied.usageRows} usage rows`
  );
}
function scanDryRun(cfg) {
  const { report, scan } = buildReport(cfg, true);
  console.log(JSON.stringify({ scanSummary: scan, report }, null, 2));
  console.log(
    `
[dry-run] ${scan.newLines} new lines across ${scan.filesScanned} files. Checkpoints NOT advanced.`
  );
}
async function runDaemon(cfg) {
  console.log(
    `[${ts()}] daemon started \xB7 interval ${cfg.intervalMs}ms \xB7 api ${cfg.apiUrl}`
  );
  const tick = async () => {
    try {
      await runOnce(cfg);
    } catch (err) {
      console.error(`[${ts()}] cycle error:`, err.message);
    }
  };
  await tick();
  setInterval(tick, cfg.intervalMs);
}
function ts() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
async function main() {
  const cmd = process.argv[2] ?? "once";
  const cfg = loadConfig();
  switch (cmd) {
    case "whoami": {
      const device = getDeviceInfo(cfg.stateDir);
      const fp = cfg.enableTokenFingerprint ? readTokenFingerprint() : null;
      console.log(JSON.stringify({ device, tokenFingerprint: fp, config: redact(cfg) }, null, 2));
      break;
    }
    case "scan":
      scanDryRun(cfg);
      break;
    case "once":
      await runOnce(cfg);
      break;
    case "daemon":
      await runDaemon(cfg);
      break;
    default:
      console.error(`Unknown command: ${cmd}`);
      console.error("Usage: claude-monitor-agent [whoami|scan|once|daemon]");
      process.exit(1);
  }
}
function redact(cfg) {
  return { ...cfg, deviceSecret: cfg.deviceSecret ? "***set***" : "(empty)" };
}
main().catch((err) => {
  console.error("fatal:", err.message);
  process.exit(1);
});
