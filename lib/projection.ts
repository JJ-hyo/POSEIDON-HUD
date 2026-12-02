import { Euler, MathUtils, Quaternion, Vector3 } from "three";
import type { ViewOrientation } from "@/types/view";

/**
 * 월드 좌표(방위각/고도각) → 화면 좌표 투영.
 * PanoramaBackground(three.js 카메라)와 world-locked 레이어가 같은 규칙을 쓰도록
 * 카메라 회전 계산을 이 파일 하나에 모아 둔다.
 *
 * 좌표 규칙: 정면 = -Z, 위 = +Y, 오른쪽 = +X (three.js 기본)
 */

/** 기본 세로 시야각(degree) */
export const CAMERA_FOV_DEG = 70;
/**
 * 현재 세로 시야각. 속도가 붙으면 넓어져 질주하는 체감을 준다(메인 루프가 갱신).
 * 배경 카메라와 마커 투영이 반드시 이 같은 값을 쓴다.
 */
export const cameraFov = { value: CAMERA_FOV_DEG };

const euler = new Euler();

/** 시야 방향 → 카메라 회전 쿼터니언 */
export function viewToQuaternion(view: ViewOrientation, out = new Quaternion()) {
  euler.set(
    MathUtils.degToRad(view.pitch),
    MathUtils.degToRad(-view.yaw), // 오른쪽(+yaw) = three.js Y축 음의 회전
    MathUtils.degToRad(-view.roll),
    "YXZ",
  );
  return out.setFromEuler(euler);
}

/** 방위각/고도각 → 월드 단위 벡터 */
export function directionFromAzEl(azimuth: number, elevation: number, out = new Vector3()) {
  const az = MathUtils.degToRad(azimuth);
  const el = MathUtils.degToRad(elevation);
  return out.set(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az));
}

export interface ProjectedPoint {
  /** 화면 픽셀 좌표 (시야 밖이면 화면 가장자리로 clamp된 인디케이터 위치) */
  x: number;
  y: number;
  /** 시야 안에 있는지 */
  onScreen: boolean;
  /** 화면 중심 기준 마커 방향(rad). 가장자리 화살표 회전에 사용 */
  angle: number;
}

const camQ = new Quaternion();
const invQ = new Quaternion();
const dir = new Vector3();

/**
 * @param edgePadding 시야 밖 인디케이터를 화면 가장자리에서 얼마나 안쪽에 둘지(px)
 */
export function projectAzEl(
  azimuth: number,
  elevation: number,
  view: ViewOrientation,
  width: number,
  height: number,
  edgePadding = 48,
): ProjectedPoint {
  viewToQuaternion(view, camQ);
  invQ.copy(camQ).invert();
  directionFromAzEl(azimuth, elevation, dir).applyQuaternion(invQ);

  const cx = width / 2;
  const cy = height / 2;
  const focal = cy / Math.tan(MathUtils.degToRad(cameraFov.value / 2));

  const inFront = dir.z < 0;
  if (inFront) {
    const x = cx + (dir.x / -dir.z) * focal;
    const y = cy - (dir.y / -dir.z) * focal;
    if (x >= 0 && x <= width && y >= 0 && y <= height) {
      return { x, y, onScreen: true, angle: Math.atan2(y - cy, x - cx) };
    }
  }

  // 시야 밖: 화면 중심에서 마커 방향으로 뻗은 선이 가장자리와 만나는 점
  const angle = Math.atan2(-dir.y, dir.x);
  const hw = cx - edgePadding;
  const hh = cy - edgePadding;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const scale = Math.min(
    Math.abs(cos) > 1e-6 ? hw / Math.abs(cos) : Infinity,
    Math.abs(sin) > 1e-6 ? hh / Math.abs(sin) : Infinity,
  );
  return { x: cx + cos * scale, y: cy + sin * scale, onScreen: false, angle };
}
