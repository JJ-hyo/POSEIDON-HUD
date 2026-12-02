/**
 * 레이스 설정 (data/race.json)과 실시간 레이스 상태 타입.
 * 플레이어가 직접 조종하며, HUD 수치는 시뮬레이션 결과에서 계산된다.
 */

export interface OpponentConfig {
  name: string;
  /** 한 바퀴 기록(초). 코스를 이 속도로 일정하게 돈다 */
  lapTime: number;
  /** 출발 시 플레이어 기준 코스상 앞(+)/뒤(-) 거리(m) */
  startOffset: number;
  /** 코스 중심선에서 좌우로 벗어난 거리(m) */
  lateral: number;
}

export interface RaceConfig {
  cruiseSpeed: number; // m/s
  boostSpeed: number; // m/s
  acceleration: number; // m/s²
  turnRateDeg: number; // °/s
  pitchRateDeg: number; // °/s
  maxPitchDeg: number;
  checkpointRadius: number; // m
  bestTime: number; // 초
  opponents: OpponentConfig[];
}

/** Figma "Guidance" 회전 화살표 6종 */
export type TurnType =
  | "left"
  | "right"
  | "down-left"
  | "down-right"
  | "uturn-left"
  | "uturn-right";

export interface LeaderboardEntry {
  name: string;
  /** 플레이어 기준 시간 차(초). 앞서 있으면 음수 */
  gap: number;
  isPlayer?: boolean;
}

/** 강조(60% → 100%)가 가능한 head-locked 요소 */
export type HudElementId = "vital" | "depth" | "o2" | "lap" | "lapTime" | "position";

/** head-locked 레이어가 10Hz로 읽는 HUD 수치 스냅샷 */
export interface HudFrame {
  speedKmh: number;
  depth: number; // m (양수)
  o2: number; // %
  vital: { battery: number; heart: number; temp: number };
  lap: number;
  totalLaps: number;
  checkpoint: number; // 통과한 체크포인트 수
  totalCheckpoints: number;
  nextTurn: { distance: number; type: TurnType };
  lapTime: number; // 초
  bestTime: number;
  leaderboard: LeaderboardEntry[];
  /** 0~1. 해저 근접/상대 근접 충돌 위험 */
  collisionLevel: number;
  /** 자동 강조 대상(시선 감지 대체) */
  autoEmphasis: HudElementId[];
  /** 급격한 기울기/회전 중 → Dynamic Angle Guide 확대 */
  angleShift: boolean;
}
