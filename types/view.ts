/**
 * 현재 시야 방향. 입력 소스(센서/드래그)와 무관하게 이 값 하나로 통일한다.
 * 단위는 모두 degree.
 * - yaw:   방위각. 0 = 레이스 진행 방향(보정 시점의 정면), +는 오른쪽으로 회전
 * - pitch: 고도각. 0 = 수평, +는 위를 봄
 * - roll:  기울기. 0 = 수평, +는 시계 방향으로 기울임 (Dynamic Angle Guide에서 사용)
 */
export interface ViewOrientation {
  yaw: number;
  pitch: number;
  roll: number;
}

export type InputMode = "sensor" | "drag";

export type AppPhase =
  | "idle"
  | "permission"
  | "calibrating"
  | "countdown"
  | "racing"
  | "paused"
  | "finished";
