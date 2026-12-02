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

export function getScreenAngle(): number {
  if (typeof window === "undefined") return 0;
  const angle = window.screen?.orientation?.angle;
  if (typeof angle === "number") return angle;
  // 구형 iOS Safari 대비
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === "number" ? legacy : 0;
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
  quat.multiply(q0.setFromAxisAngle(zee, -MathUtils.degToRad(screenAngle)));

  out.setFromQuaternion(quat, "YXZ");
  return {
    // three.js yaw는 왼쪽이 +, 이 프로젝트는 오른쪽이 + 이므로 부호 반전
    yaw: -MathUtils.radToDeg(out.y),
    pitch: MathUtils.radToDeg(out.x),
    roll: -MathUtils.radToDeg(out.z),
  };
}
