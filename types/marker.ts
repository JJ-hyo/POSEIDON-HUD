/**
 * 공간 마커 (data/markers.json).
 * 공간 고정(world-locked) 레이어가 현재 시야 방향과 비교해 화면 좌표를 계산한다.
 */
export type MarkerType = "checkpoint" | "surface" | "finish";

export interface WorldMarker {
  id: string;
  name: string;
  type: MarkerType;
  /** 방위각(degree). 0 = 레이스 진행 방향, +는 오른쪽 */
  azimuth: number;
  /** 고도각(degree). 0 = 수평, +는 위 */
  elevation: number;
  /** 시나리오 시간(초) 기준 표시 구간. 생략하면 항상 표시 */
  activeFrom?: number;
  activeTo?: number;
}
