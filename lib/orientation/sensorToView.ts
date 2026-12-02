import { Euler, MathUtils, Quaternion, Vector3 } from "three";
import type { ViewOrientation } from "@/types/view";

/**
 * DeviceOrientationEvent(alpha/beta/gamma) → 화면 기준 시야 방향(yaw/pitch/roll).
 * three.js DeviceOrientationControls와 같은 방식으로, 화면 회전(가로 모드)을 보정한다.
 */

const zee = new Vector3(0, 0, 1);
const q0 = new Quaternion();
// 기기 좌표계(화면이 위를 향함) → 카메라 좌표계(화면 뒤쪽을 바라봄)
const q1 = new Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
const euler = new Euler();
const quat = new Quaternion();
const out = new Euler();

/**
 * 보정 시 자동으로 찾는 추가 화면 각도(°, 90° 단위). 기기마다 화면 각도 보고가 어긋나
 * 시야가 90° 돌아가 보이는 경우를 바로잡는다 (viewStore.calibrate에서 설정).
 */
export const screenAngleFix = { value: 0 };

/**
 * 화면 회전 각도(°). iOS/iPadOS Safari는 window.orientation(90/-90/0/180)이 정확하고,
 * screen.orientation.angle은 가로 모드에서도 0을 주는 경우가 있어 시야가 90° 돌아간다.
 * → window.orientation을 우선하고, 없으면 screen.orientation, 그것도 0인데 가로 화면이면 90으로 본다.
 */
export function getScreenAngle(): number {
  if (typeof window === "undefined") return 0;
  const legacy = (window as unknown as { orientation?: number }).orientation;
  if (typeof legacy === "number") return legacy;
  const angle = window.screen?.orientation?.angle;
  if (typeof angle === "number" && angle !== 0) return angle;
  const type = window.screen?.orientation?.type ?? "";
  if (type.startsWith("landscape-secondary")) return 270;
  if (type.startsWith("landscape") || window.innerWidth > window.innerHeight) return 90;
  return 0;
}

export function sensorToView(
  alpha: number,
  beta: number,
  gamma: number,
  screenAngle: number,
): ViewOrientation {
  euler.set(
    MathUtils.degToRad(beta),
    MathUtils.degToRad(alpha),
    MathUtils.degToRad(-gamma),
    "YXZ",
  );
  quat.setFromEuler(euler);
  quat.multiply(q1);
  quat.multiply(q0.setFromAxisAngle(zee, -MathUtils.degToRad(screenAngle + screenAngleFix.value)));

  out.setFromQuaternion(quat, "YXZ");
  return {
    // three.js yaw는 왼쪽이 +, 이 프로젝트는 오른쪽이 + 이므로 부호 반전
    yaw: -MathUtils.radToDeg(out.y),
    pitch: MathUtils.radToDeg(out.x),
    roll: -MathUtils.radToDeg(out.z),
  };
}
