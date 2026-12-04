import { course } from "@/lib/data";
import { wrapDeg } from "@/lib/orientation/viewStore";
import type { TurnType } from "@/types/race";

/**
 * 코스 맵(Figma "MAP 참고")의 체크포인트 픽셀 좌표 → 월드 좌표(m).
 * 좌표계: x = 오른쪽, y = 위(0 = 수면, 음수 = 수중), z = 뒤쪽 (three.js 기본, 정면 = -Z)
 * 출발선(S)이 원점이고, S → CP1 방향이 정면(-Z, yaw 0)이 되도록 회전한다.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const DEG = Math.PI / 180;

function buildPoints(): Vec3[] {
  const cps = course.checkpoints;
  const s = cps[0];
  const raw = cps.map((c) => ({
    x: (c.mapX - s.mapX) * course.mapScale,
    y: c.ringDepth,
    z: (c.mapY - s.mapY) * course.mapScale, // 맵의 아래쪽(남) = +z
  }));
  // S → CP1 방향의 yaw를 구해 0이 되도록 회전
  const d = raw[1];
  const heading = Math.atan2(d.x, -d.z);
  const a = -heading;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return raw.map((p) => ({ x: p.x * cos - p.z * sin, y: p.y, z: p.x * sin + p.z * cos }));
}

/** 경로 노드: 0 = S, 마지막 = F(결승선). 거의 직선으로 이어진다. 보조점(gate:false)도 쓸 수 있다 */
export const coursePoints: Vec3[] = buildPoints();
export const FINISH_INDEX = coursePoints.length - 1;
/** 노드가 링을 통과해야 하는 게이트인지 (S 제외, F는 결승선이라 게이트) */
export const isGate: boolean[] = course.checkpoints.map((c, i) => i > 0 && c.gate !== false);
/** 결승선을 뺀 체크포인트(링) 개수 = 5 */
export const TOTAL_CHECKPOINTS = isGate.filter((g, i) => g && i < FINISH_INDEX).length;
/** 화면에 보여 주는 전체 포인트 수 = 체크포인트 5 + 결승선 F → "N/6" */
export const TOTAL_POINTS = TOTAL_CHECKPOINTS + 1;

/** 노드 index → 게이트 번호(1~5, 결승선은 TOTAL+1). 보조점이면 0 */
export function gateNumber(index: number): number {
  if (!isGate[index]) return 0;
  let n = 0;
  for (let i = 1; i <= index; i++) if (isGate[i]) n++;
  return n;
}

/** from(포함) 이후 첫 게이트 노드 index */
export function nextGateIndex(from: number): number {
  for (let i = Math.max(1, from); i < coursePoints.length; i++) if (isGate[i]) return i;
  return FINISH_INDEX;
}

/** 각 구간(i-1 → i)의 길이와 누적 거리 */
export const segmentLengths: number[] = coursePoints.map((p, i) =>
  i === 0 ? 0 : Math.hypot(p.x - coursePoints[i - 1].x, p.y - coursePoints[i - 1].y, p.z - coursePoints[i - 1].z),
);
export const cumulative: number[] = segmentLengths.reduce<number[]>(
  (acc, len, i) => [...acc, (i === 0 ? 0 : acc[i - 1]) + len],
  [],
);
export const LAP_LENGTH = cumulative[cumulative.length - 1];

/** a → b 방향의 yaw(°). 정면(-Z) = 0, 오른쪽 + */
export function yawBetween(a: Vec3, b: Vec3) {
  return Math.atan2(b.x - a.x, -(b.z - a.z)) / DEG;
}

/** a → b 방향의 방위각/고도각(°) */
export function azElBetween(a: Vec3, b: Vec3) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  return {
    azimuth: Math.atan2(dx, -dz) / DEG,
    elevation: Math.atan2(dy, Math.hypot(dx, dz)) / DEG,
    distance: Math.hypot(dx, dy, dz),
  };
}

/** 체크포인트 index에서의 회전 방향. 다음 구간과의 각도 차로 결정. 결승선이나 거의 꺾이지 않으면 직진 */
export function turnTypeAt(index: number): TurnType {
  if (index >= FINISH_INDEX) return "straight";
  const n = coursePoints.length;
  const prev = coursePoints[index - 1];
  const here = coursePoints[index];
  // F 다음은 다시 S → CP1
  const next = index >= FINISH_INDEX ? coursePoints[1] : coursePoints[(index + 1) % n];
  const delta = wrapDeg(yawBetween(here, next) - yawBetween(prev, here));
  const right = delta >= 0;
  if (Math.abs(delta) < 6 && Math.abs(next.y - here.y) <= 6) return "straight";
  if (Math.abs(delta) > 120) return right ? "uturn-right" : "uturn-left";
  if (next.y - here.y < -6) return right ? "down-right" : "down-left";
  return right ? "right" : "left";
}

/** 코스 중심선 위 거리 s(m)의 위치. lateral만큼 진행 방향 오른쪽으로 비킨다. 코스 밖(출발 전·결승 후)은 양 끝에 멈춘다 */
export function pointAtDistance(s: number, lateral = 0): Vec3 {
  const d = Math.min(Math.max(s, 0), LAP_LENGTH);
  let i = 1;
  while (i < cumulative.length - 1 && cumulative[i] < d) i++;
  const a = coursePoints[i - 1];
  const b = coursePoints[i];
  const len = segmentLengths[i] || 1;
  const k = (d - cumulative[i - 1]) / len;
  const dx = (b.x - a.x) / len;
  const dz = (b.z - a.z) / len;
  return {
    x: a.x + (b.x - a.x) * k + -dz * lateral,
    y: a.y + (b.y - a.y) * k,
    z: a.z + (b.z - a.z) * k + dx * lateral,
  };
}

/** 플레이어의 코스 진행 거리. target = 다음 체크포인트 index */
export function progressOf(pos: Vec3, target: number): number {
  const a = coursePoints[target - 1];
  const b = coursePoints[target];
  const len = segmentLengths[target] || 1;
  const t = ((pos.x - a.x) * (b.x - a.x) + (pos.y - a.y) * (b.y - a.y) + (pos.z - a.z) * (b.z - a.z)) / len;
  return cumulative[target - 1] + Math.min(Math.max(t, 0), len);
}

/**
 * 해저 높이(m). 체크포인트별 seabed 값을 거리 가중 보간하고 완만한 굴곡을 더한다.
 * 배경 렌더링(해저 메시)과 충돌 판정이 같은 함수를 쓴다.
 */
export function seabedHeight(x: number, z: number): number {
  let wsum = 0;
  let hsum = 0;
  const cps = course.checkpoints;
  for (let i = 0; i < coursePoints.length - 1; i++) {
    const p = coursePoints[i];
    const d2 = (x - p.x) ** 2 + (z - p.z) ** 2 + 400;
    const w = 1 / d2;
    wsum += w;
    hsum += w * cps[i].seabed;
  }
  // 코스에서 멀어질수록 깊어짐
  const far = 1 / 250000;
  wsum += far;
  hsum += far * -60;
  const base = hsum / wsum;
  // 완만한 기복 + 잔 요철 (매끈한 모래 물결처럼 보이지 않도록 큰 물결은 약하게)
  const bumps =
    1.6 * Math.sin(x * 0.023) * Math.cos(z * 0.019) +
    0.6 * Math.sin(x * 0.17 + z * 0.11) * Math.sin(z * 0.21 - x * 0.07) +
    0.35 * Math.sin(x * 0.53 - z * 0.41) * Math.cos(x * 0.37 + z * 0.61);
  return base + bumps;
}

/**
 * 코스 중심선(꺾은선)에서 가장 가까운 점과 수평 거리.
 * 협곡 밖으로 나가지 못하게 하는 통로 제한에 쓴다.
 */
export function nearestOnCourse(x: number, z: number): { x: number; y: number; z: number; dist: number } {
  let best = { x: 0, y: 0, z: 0, dist: Infinity };
  for (let i = 1; i < coursePoints.length; i++) {
    const a = coursePoints[i - 1];
    const b = coursePoints[i];
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
    const px = a.x + vx * t;
    const pz = a.z + vz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.dist) best = { x: px, y: a.y + (b.y - a.y) * t, z: pz, dist: d };
  }
  return best;
}
