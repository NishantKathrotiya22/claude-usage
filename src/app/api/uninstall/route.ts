import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

/**
 * GET /api/uninstall
 * Returns the uninstall bash script.
 * Pipe directly to bash:
 *   curl -fsSL https://your-domain/api/uninstall | bash
 */
export async function GET() {
  const scriptPath = path.join(process.cwd(), "..", "..", "agent-install", "uninstall.sh");
  let script: string;
  try {
    script = fs.readFileSync(scriptPath, "utf8");
  } catch {
    // fallback: inline the essential removal logic
    script = `#!/usr/bin/env bash
set -euo pipefail
OS="$(uname -s)"
if [[ "$OS" == "Darwin" ]]; then
  P="$HOME/Library/LaunchAgents/com.claude-monitor.plist"
  launchctl unload "$P" 2>/dev/null || true; rm -f "$P"
elif [[ "$OS" == "Linux" ]]; then
  systemctl --user stop claude-monitor.service 2>/dev/null || true
  systemctl --user disable claude-monitor.service 2>/dev/null || true
  rm -f "$HOME/.config/systemd/user/claude-monitor.service"
  systemctl --user daemon-reload 2>/dev/null || true
fi
rm -rf "\${CLAUDE_MONITOR_STATE_DIR:-$HOME/.claude-monitor}"
echo "Claude Monitor removed."
`;
  }

  return new NextResponse(script, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
