import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/install
 * Returns a self-contained bash installer with the API URL pre-embedded.
 * Pipe directly to bash:
 *   curl -fsSL https://your-domain/api/install | MONITOR_DEVICE_SECRET=xxx bash
 */
export async function GET(req: Request) {
  const host = req.headers.get("host") ?? "localhost:3000";
  const proto = host.startsWith("localhost") ? "http" : "https";
  const apiUrl = `${proto}://${host}`;

  const script = generateInstallScript(apiUrl);

  return new NextResponse(script, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function generateInstallScript(apiUrl: string): string {
  return `#!/usr/bin/env bash
# Claude Monitor — one-line device agent installer
# Usage: curl -fsSL ${apiUrl}/api/install | MONITOR_DEVICE_SECRET=your-secret bash
set -euo pipefail

API_URL="${apiUrl}"
SECRET="\${MONITOR_DEVICE_SECRET:-}"
STATE_DIR="\${CLAUDE_MONITOR_STATE_DIR:-\$HOME/.claude-monitor}"

# ── pre-flight checks ──────────────────────────────────────────────────────────
if [[ -z "\$SECRET" ]]; then
  echo "ERROR: MONITOR_DEVICE_SECRET is not set." >&2
  echo "Usage: curl -fsSL \$API_URL/api/install | MONITOR_DEVICE_SECRET=your-secret bash" >&2
  exit 1
fi

command -v node >/dev/null 2>&1 || {
  echo "ERROR: Node.js is required (>= 20). Install from https://nodejs.org" >&2; exit 1
}

NODE_MAJOR=\$(node -e "process.stdout.write(process.versions.node.split('.')[0])")
if (( NODE_MAJOR < 20 )); then
  echo "ERROR: Node.js >= 20 required (found \$(node -v))" >&2; exit 1
fi

# ── download agent ─────────────────────────────────────────────────────────────
mkdir -p "\$STATE_DIR"
echo "→ downloading agent from \$API_URL/agent.js ..."
curl -fsSL "\$API_URL/agent.js" -o "\$STATE_DIR/agent.js"
echo "✓ agent downloaded"

# ── write config ───────────────────────────────────────────────────────────────
cat > "\$STATE_DIR/config.json" <<JSON
{
  "apiUrl": "\$API_URL",
  "deviceSecret": "\$SECRET",
  "intervalMs": 300000,
  "enableTokenFingerprint": true
}
JSON
chmod 600 "\$STATE_DIR/config.json"
echo "✓ config written"

# ── verify agent works ─────────────────────────────────────────────────────────
node "\$STATE_DIR/agent.js" whoami >/dev/null 2>&1 || {
  echo "ERROR: agent self-test failed — check the download." >&2; exit 1
}
echo "✓ agent verified"

# ── register background service ────────────────────────────────────────────────
NODE_BIN="\$(command -v node)"
OS="\$(uname -s)"

if [[ "\$OS" == "Darwin" ]]; then
  PLIST="\$HOME/Library/LaunchAgents/com.claude-monitor.plist"
  mkdir -p "\$HOME/Library/LaunchAgents"
  launchctl unload "\$PLIST" 2>/dev/null || true
  cat > "\$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key>           <string>com.claude-monitor</string>
  <key>ProgramArguments</key>
  <array>
    <string>\$NODE_BIN</string>
    <string>\$STATE_DIR/agent.js</string>
    <string>daemon</string>
  </array>
  <key>RunAtLoad</key>  <true/>
  <key>KeepAlive</key>  <true/>
  <key>StandardOutPath</key>  <string>\$STATE_DIR/agent.log</string>
  <key>StandardErrorPath</key><string>\$STATE_DIR/agent.err.log</string>
</dict></plist>
PLIST
  launchctl load "\$PLIST"
  echo "✓ launchd service installed (auto-starts on login)"

elif [[ "\$OS" == "Linux" ]]; then
  UNIT_DIR="\$HOME/.config/systemd/user"
  mkdir -p "\$UNIT_DIR"
  cat > "\$UNIT_DIR/claude-monitor.service" <<UNIT
[Unit]
Description=Claude Monitor device agent
After=network.target

[Service]
ExecStart=\$NODE_BIN \$STATE_DIR/agent.js daemon
Restart=always
RestartSec=30

[Install]
WantedBy=default.target
UNIT
  systemctl --user daemon-reload
  systemctl --user enable --now claude-monitor.service
  echo "✓ systemd service installed and started"

else
  echo "Note: OS \$OS has no automatic service support."
  echo "      Run manually: node \$STATE_DIR/agent.js daemon"
fi

# ── done ───────────────────────────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo " Claude Monitor installed successfully"
echo "  Reporting to: \$API_URL"
echo "  State dir:    \$STATE_DIR"
echo "  Logs:         \$STATE_DIR/agent.log"
echo ""
echo "  Commands:"
echo "    node \$STATE_DIR/agent.js whoami   # show device info"
echo "    node \$STATE_DIR/agent.js scan     # dry-run, no send"
echo "    node \$STATE_DIR/agent.js once     # send report now"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
`;
}
