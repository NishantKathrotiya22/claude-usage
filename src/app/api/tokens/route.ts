import { NextResponse } from "next/server";
import { getTokenGroups } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const groups = await getTokenGroups();
  return NextResponse.json({ groups });
}
