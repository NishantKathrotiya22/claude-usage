import { NextResponse } from "next/server";
import { getSessionRows } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const sessions = await getSessionRows(500);
  return NextResponse.json({ sessions });
}
