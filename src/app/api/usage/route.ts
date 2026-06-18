import { NextResponse } from "next/server";
import { getUsageRows, getDailySeries, getGlobalSummary } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const [usage, daily, summary] = await Promise.all([
    getUsageRows(),
    getDailySeries(30),
    getGlobalSummary(),
  ]);
  return NextResponse.json({ summary, usage, daily });
}
