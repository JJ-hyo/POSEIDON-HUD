import "server-only";
import { Redis } from "@upstash/redis";
import type { RaceRecord, RecordInput, SavedRecord } from "@/types/record";

/**
 * 체험 기록 저장소 (Upstash Redis).
 *
 *   poseidon:seq         INCR로 매기는 파일럿 번호
 *   poseidon:rec:<id>    기록 해시 (name, time, checkpoints, topKmh, distanceKm, createdAt)
 *   poseidon:board       순위표 sorted set (score = 완주 시간, 작을수록 위)
 *
 * Vercel Storage의 Upstash 연동은 KV_REST_API_URL/TOKEN을, Upstash 콘솔 직접 생성은
 * UPSTASH_REDIS_REST_URL/TOKEN을 넣어 주므로 둘 다 받는다.
 * 환경 변수가 없으면 개발 모드에서만 메모리 저장소를 쓰고(서버 재시작 시 사라짐), 배포 환경에서는 저장을 끈다.
 */
const KEY_SEQ = "poseidon:seq";
const KEY_BOARD = "poseidon:board";
const recKey = (id: string) => `poseidon:rec:${id}`;

/** 닉네임은 만든 직후에만 바꿀 수 있다 */
const NAME_EDIT_WINDOW_MS = 30 * 60 * 1000;
export const NAME_MAX = 12;

interface Store {
  incr(key: string): Promise<number>;
  hset(key: string, value: Record<string, string | number>): Promise<unknown>;
  hgetall(key: string): Promise<Record<string, unknown> | null>;
  zadd(key: string, score: number, member: string): Promise<unknown>;
  zrank(key: string, member: string): Promise<number | null>;
  zcard(key: string): Promise<number>;
  zrange(key: string, start: number, stop: number): Promise<string[]>;
}

function redisStore(): Store | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  // 순위표 전체를 읽을 때 기록 수만큼 HGETALL을 보내므로, 한 요청으로 묶어 보낸다
  const redis = new Redis({ url, token, enableAutoPipelining: true });
  return {
    incr: (k) => redis.incr(k),
    hset: (k, v) => redis.hset(k, v),
    hgetall: (k) => redis.hgetall<Record<string, unknown>>(k),
    zadd: (k, score, member) => redis.zadd(k, { score, member }),
    zrank: (k, m) => redis.zrank(k, m),
    zcard: (k) => redis.zcard(k),
    zrange: (k, a, b) => redis.zrange<string[]>(k, a, b),
  };
}

/** 개발용 메모리 저장소 */
function memoryStore(): Store {
  const g = globalThis as unknown as { __poseidonMem?: { kv: Map<string, unknown>; board: Map<string, number> } };
  const mem = (g.__poseidonMem ??= { kv: new Map(), board: new Map() });
  const sorted = () => [...mem.board.entries()].sort((a, b) => a[1] - b[1]).map(([m]) => m);
  return {
    incr: async (k) => {
      const n = ((mem.kv.get(k) as number) ?? 0) + 1;
      mem.kv.set(k, n);
      return n;
    },
    hset: async (k, v) => mem.kv.set(k, { ...((mem.kv.get(k) as object) ?? {}), ...v }),
    hgetall: async (k) => (mem.kv.get(k) as Record<string, unknown>) ?? null,
    zadd: async (_k, score, member) => mem.board.set(member, score),
    zrank: async (_k, m) => {
      const i = sorted().indexOf(m);
      return i < 0 ? null : i;
    },
    zcard: async () => mem.board.size,
    zrange: async (_k, a, b) => sorted().slice(a, b + 1),
  };
}

let cached: Store | null | undefined;
function store(): Store | null {
  if (cached === undefined) {
    cached = redisStore() ?? (process.env.NODE_ENV === "production" ? null : memoryStore());
  }
  return cached;
}

export const recordsEnabled = () => store() !== null;

const pilotName = (n: number) => `PILOT #${String(n).padStart(3, "0")}`;

/** 입력값 검증: 시연용이므로 범위 확인 정도만 한다 */
export function parseInput(body: unknown): RecordInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const num = (v: unknown, min: number, max: number) =>
    typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;
  const time = num(b.time, 5, 3600);
  const checkpoints = num(b.checkpoints, 0, 20);
  const topKmh = num(b.topKmh, 0, 200);
  const distanceKm = num(b.distanceKm, 0, 100);
  if (time === null || checkpoints === null || topKmh === null || distanceKm === null) return null;
  return {
    time: Math.round(time * 100) / 100,
    checkpoints: Math.round(checkpoints),
    topKmh: Math.round(topKmh * 10) / 10,
    distanceKm: Math.round(distanceKm * 10) / 10,
  };
}

/** 닉네임 정리: 제어 문자 제거, 공백 정리, 최대 길이 */
export function cleanName(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const name = v.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (!name) return null;
  return [...name].slice(0, NAME_MAX).join("");
}

async function rankOf(s: Store, id: string) {
  const [r, total] = await Promise.all([s.zrank(KEY_BOARD, id), s.zcard(KEY_BOARD)]);
  return { rank: r === null ? 0 : r + 1, total };
}

export async function createRecord(input: RecordInput): Promise<SavedRecord | null> {
  const s = store();
  if (!s) return null;
  const id = crypto.randomUUID();
  const pilotNo = await s.incr(KEY_SEQ);
  const name = pilotName(pilotNo);
  const rec: RaceRecord = { name, ...input, createdAt: new Date().toISOString() };
  await s.hset(recKey(id), { ...rec, pilotNo });
  await s.zadd(KEY_BOARD, input.time, id);
  return { id, pilotNo, name, ...(await rankOf(s, id)) };
}

/** 'missing' = 기록 없음, 'expired' = 수정 가능 시간이 지남 */
export async function renameRecord(id: string, name: string): Promise<SavedRecord | "missing" | "expired" | null> {
  const s = store();
  if (!s) return null;
  const rec = await s.hgetall(recKey(id));
  if (!rec) return "missing";
  if (Date.now() - Date.parse(String(rec.createdAt)) > NAME_EDIT_WINDOW_MS) return "expired";
  await s.hset(recKey(id), { name });
  return { id, pilotNo: Number(rec.pilotNo), name, ...(await rankOf(s, id)) };
}

type RankedRecord = RaceRecord & { rank: number };

function toRecord(r: Record<string, unknown>, rank: number): RankedRecord {
  return {
    rank,
    name: String(r.name),
    time: Number(r.time),
    checkpoints: Number(r.checkpoints),
    topKmh: Number(r.topKmh),
    distanceKm: Number(r.distanceKm),
    createdAt: String(r.createdAt),
  };
}

async function recordsAt(s: Store, ranks: number[]): Promise<RankedRecord[]> {
  const ids = await Promise.all(ranks.map((r) => s.zrange(KEY_BOARD, r - 1, r - 1).then((x) => x[0])));
  const recs = await Promise.all(ids.map((id) => (id ? s.hgetall(recKey(id)) : null)));
  return recs.flatMap((r, i) => (r ? [toRecord(r, ranks[i])] : []));
}

/** 순위표 상위 n개 (limit = Infinity면 전체). id는 내보내지 않는다 */
export async function topRecords(limit: number): Promise<{ total: number; records: RankedRecord[] } | null> {
  const s = store();
  if (!s) return null;
  const total = await s.zcard(KEY_BOARD);
  const n = Math.min(limit, total);
  if (n <= 0) return { total, records: [] };
  // 순위 범위를 한 번에 읽고, 기록 해시를 가져온다
  const ids = await s.zrange(KEY_BOARD, 0, n - 1);
  const recs = await Promise.all(ids.map((id) => s.hgetall(recKey(id))));
  return { total, records: recs.flatMap((r, i) => (r ? [toRecord(r, i + 1)] : [])) };
}

/**
 * 레이스 상대용: 전체 순위를 고르게 나눈 중간 순위대 기록 count개 + 1위 기록.
 * 예) 4명이면 상위 20·40·60·80% 지점 → 보통 실력의 체험자는 위로 2명, 아래로 2명을 두고 달린다.
 */
export async function spreadRecords(count: number): Promise<{ total: number; best: RankedRecord | null; records: RankedRecord[] } | null> {
  const s = store();
  if (!s) return null;
  const total = await s.zcard(KEY_BOARD);
  if (total === 0) return { total, best: null, records: [] };
  const ranks =
    total <= count
      ? Array.from({ length: total }, (_, i) => i + 1)
      : [...new Set(Array.from({ length: count }, (_, k) => Math.min(total, Math.max(1, Math.round(((k + 1) * total) / (count + 1))))))];
  const [best] = await recordsAt(s, [1]);
  return { total, best: best ?? null, records: await recordsAt(s, ranks) };
}
