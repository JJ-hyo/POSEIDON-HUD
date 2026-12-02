import { NextResponse, type NextRequest } from "next/server";
import { cleanName, renameRecord } from "@/lib/server/records";

/** 닉네임 등록: PATCH /api/records/<id> { name } — 저장 직후 30분 안에만 */
export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/records/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
  const name = cleanName(body?.name);
  if (!name) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const result = await renameRecord(id, name);
  if (result === null) return NextResponse.json({ error: "records-disabled" }, { status: 503 });
  if (result === "missing") return NextResponse.json({ error: "not-found" }, { status: 404 });
  if (result === "expired") return NextResponse.json({ error: "expired" }, { status: 403 });
  return NextResponse.json(result);
}
