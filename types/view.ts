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

/** 화면 흐름 (Figma "HUD 이외 UI" 순서) */
export type AppPhase =
  | "cover" // 표지: 터치하면 시작 (권한·전체화면·소리 잠금 해제)
  | "course" // YOUR RACE COURSE
  | "overview" // 코스 브리핑
  | "briefing" // 조작 안내 01·02·03
  | "countdown" // HUD 위 3·2·1
  | "racing"
  | "paused" // 더블 탭 메뉴
  | "complete" // 완주 기록
  | "end"; // THANK YOU, PILOT.
