import { NextResponse, type NextRequest } from "next/server";
import { createRecord, parseInput, recordsEnabled, topRecords } from "@/lib/server/records";

const DISABLED = { error: "records-disabled" };

/** 순위표: GET /api/records?limit=10 */
export async function GET(request: NextRequest) {
  const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit")) || 10));
  const top = await topRecords(limit);
  if (!top) return NextResponse.json(DISABLED, { status: 503 });
  return NextResponse.json(top, { headers: { "Cache-Control": "no-store" } });
}

/** 완주 기록 저장: POST /api/records { time, checkpoints, topKmh, distanceKm } */
export async function POST(request: NextRequest) {
  if (!recordsEnabled()) return NextResponse.json(DISABLED, { status: 503 });
  const input = parseInput(await request.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const saved = await createRecord(input);
  return NextResponse.json(saved, { status: 201 });
}
