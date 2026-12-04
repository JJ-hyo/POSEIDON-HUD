import { NextResponse, type NextRequest } from "next/server";
import { createRecord, parseInput, recordsEnabled, spreadRecords, topRecords } from "@/lib/server/records";

const DISABLED = { error: "records-disabled" };

/** 순위표: GET /api/records?limit=10 (limit=all이면 전체) · 레이스 상대(전체 순위에 고르게 퍼진 기록): GET /api/records?spread=4 */
export async function GET(request: NextRequest) {
  const spread = Number(request.nextUrl.searchParams.get("spread"));
  if (spread > 0) {
    const picked = await spreadRecords(Math.min(10, Math.floor(spread)));
    if (!picked) return NextResponse.json(DISABLED, { status: 503 });
    return NextResponse.json(picked, { headers: { "Cache-Control": "no-store" } });
  }
  const raw = request.nextUrl.searchParams.get("limit");
  const limit = raw === "all" ? Infinity : Math.min(100, Math.max(1, Number(raw) || 10));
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
