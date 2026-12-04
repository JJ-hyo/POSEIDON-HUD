/**
 * 코스 정보 (data/course.json). Figma "MAP 참고" 프레임의 ST PAUL'S BAY 기준.
 * mapX/mapY는 코스 배치용 평면 좌표(거의 직선 코스. 코스 화면의 지도 그림과는 별개)이고,
 * lib/race/course.ts가 이를 월드 좌표(m)로 변환한다. (mapScale m/px)
 */
export interface CourseCheckpoint {
  id: string; // "S" | "1" ~ "5" | "F" | "W1"… (경로 보조점)
  /** false면 링이 없는 경로 보조점(급커브를 둥글게). 생략 = 게이트 */
  gate?: boolean;
  km: number; // 실제 코스 거리(참고용)
  ringDepth: number; // m (음수 = 수면 아래)
  seabed: number; // m
  note: string;
  mapX: number;
  mapY: number;
}

export interface Course {
  name: string;
  lengthKm: number;
  direction: string;
  mapScale: number;
  checkpoints: CourseCheckpoint[];
}
