import type { InputMode, ViewOrientation } from "@/types/view";
import { screenAngleFix } from "./sensorToView";

/**
 * 시야 방향 저장소 (React state가 아닌 모듈 단위 mutable 값).
 *
 * - 입력 소스(센서/드래그)는 setTarget()으로 "최신 값만" 기록한다.
 * - rAF 루프가 매 프레임 step()을 호출해 부드럽게 보간된 current 값을 만든다.
 * - 배경과 world-locked 레이어는 current만 읽는다.
 *
 * 센서 콜백에서 setState/리렌더를 일으키지 않기 위한 구조. (CLAUDE.md 성능 원칙)
 */

const target: ViewOrientation = { yaw: 0, pitch: 0, roll: 0 };
const current: ViewOrientation = { yaw: 0, pitch: 0, roll: 0 };

/** 보정 시점의 센서 yaw. 이후 센서 yaw에서 빼서 "정면 = 0°"로 만든다 */
let yawOffset = 0;
let lastRawSensorYaw = 0;
let lastRawSensorRoll = 0;
let mode: InputMode = "drag";

/** -180 ~ 180 으로 정규화 */
export const wrapDeg = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

export const viewStore = {
  get current(): Readonly<ViewOrientation> {
    return current;
  },
  get mode() {
    return mode;
  },
  setMode(next: InputMode) {
    mode = next;
  },

  /** 센서 입력: 보정 오프셋을 적용해 target 갱신 */
  setFromSensor(raw: ViewOrientation) {
    lastRawSensorYaw = raw.yaw;
    lastRawSensorRoll = raw.roll;
    target.yaw = wrapDeg(raw.yaw - yawOffset);
    target.pitch = raw.pitch;
    target.roll = raw.roll;
  },

  /** 드래그 입력: 변화량만 누적 */
  addDragDelta(dYaw: number, dPitch: number) {
    target.yaw = wrapDeg(target.yaw + dYaw);
    target.pitch = Math.min(Math.max(target.pitch + dPitch, -85), 85);
    target.roll = 0;
  },

  /** 시야 목표를 직접 지정 (디버그 자동 조종용) */
  setTarget(yaw: number, pitch: number) {
    target.yaw = wrapDeg(yaw);
    target.pitch = Math.min(Math.max(pitch, -85), 85);
    target.roll = 0;
  },

  /** 현재 바라보는 방향을 레이스 정면(yaw 0)으로 설정 */
  calibrate() {
    if (mode === "sensor") {
      // 보정 순간엔 iPad를 수평으로 들고 있으므로 roll ≈ 0이어야 한다.
      // 90° 가까이 기울어 보이면 화면 각도 보고가 어긋난 것 → 90° 단위로 바로잡는다.
      const snap = Math.round(lastRawSensorRoll / 90) * 90;
      if (snap !== 0) screenAngleFix.value = wrapDeg(screenAngleFix.value - snap);
      yawOffset = lastRawSensorYaw;
      target.yaw = 0;
    } else {
      target.yaw = 0;
      target.pitch = 0;
    }
    current.yaw = target.yaw;
  },

  /** rAF에서 매 프레임 호출. smoothing 0~1 (1 = 보간 없음) */
  step(smoothing = 0.25) {
    current.yaw = wrapDeg(current.yaw + wrapDeg(target.yaw - current.yaw) * smoothing);
    current.pitch += (target.pitch - current.pitch) * smoothing;
    current.roll += (target.roll - current.roll) * smoothing;
  },
};
