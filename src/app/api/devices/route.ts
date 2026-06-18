import { NextResponse } from "next/server";
import { getDeviceRows, getGlobalSummary } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const [devices, summary] = await Promise.all([
    getDeviceRows(),
    getGlobalSummary(),
  ]);
  return NextResponse.json({ summary, devices });
}
