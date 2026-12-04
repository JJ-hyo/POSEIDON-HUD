import type { RaceRecord, RecordInput, SavedRecord } from "@/types/record";

/** 클라이언트 → 기록 API. 실패하면 null (시연 흐름은 기록 저장과 무관하게 계속된다) */
export async function saveRecord(input: RecordInput): Promise<SavedRecord | null> {
  try {
    const res = await fetch("/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return res.ok ? ((await res.json()) as SavedRecord) : null;
  } catch {
    return null;
  }
}

export interface TopRecords {
  total: number;
  records: (RaceRecord & { rank: number })[];
}

/** 순위표(빠른 순) 상위 limit개("all"이면 전체). 저장소가 꺼져 있거나 실패하면 null */
export async function fetchTopRecords(limit: number | "all" = 10): Promise<TopRecords | null> {
  try {
    const res = await fetch(`/api/records?limit=${limit}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as TopRecords) : null;
  } catch {
    return null;
  }
}

export interface SpreadRecords extends TopRecords {
  best: (RaceRecord & { rank: number }) | null;
}

/** 레이스 상대용: 전체 순위에 고르게 퍼진 기록 count개 + 1위. 실패하면 null */
export async function fetchSpreadRecords(count = 4): Promise<SpreadRecords | null> {
  try {
    const res = await fetch(`/api/records?spread=${count}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as SpreadRecords) : null;
  } catch {
    return null;
  }
}

export async function renameRecord(id: string, name: string): Promise<SavedRecord | null> {
  try {
    const res = await fetch(`/api/records/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    return res.ok ? ((await res.json()) as SavedRecord) : null;
  } catch {
    return null;
  }
}
