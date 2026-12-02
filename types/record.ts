/** 체험자 완주 기록 (서버 저장 단위) */
export interface RaceRecord {
  /** 순위표 표시 이름: 닉네임이 없으면 "PILOT #023" */
  name: string;
  /** 완주 시간(초) */
  time: number;
  checkpoints: number;
  topKmh: number;
  distanceKm: number;
  /** ISO 시각 */
  createdAt: string;
}

/** POST /api/records 요청 본문 */
export interface RecordInput {
  time: number;
  checkpoints: number;
  topKmh: number;
  distanceKm: number;
}

/** POST /api/records 응답: id는 닉네임 등록(PATCH)에만 쓰고 공개하지 않는다 */
export interface SavedRecord {
  id: string;
  pilotNo: number;
  name: string;
  rank: number;
  total: number;
}
