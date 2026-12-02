"use client";

import { useEffect } from "react";
import { getScreenAngle, sensorToView } from "./sensorToView";
import { viewStore } from "./viewStore";

/** 권한을 받은 뒤 이 시간 안에 유효한 센서 값이 없으면 드래그 모드로 전환 */
const NO_DATA_TIMEOUT_MS = 1500;

/**
 * 센서 이벤트를 받아 viewStore에 최신 값만 기록한다.
 * 리렌더를 일으키지 않는다. 데이터가 오지 않으면 onNoData를 한 번 호출한다.
 */
export function useDeviceOrientation(enabled: boolean, onNoData: () => void) {
  useEffect(() => {
    if (!enabled) return;

    let received = false;
    const handle = (e: DeviceOrientationEvent) => {
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      received = true;
      viewStore.setFromSensor(sensorToView(e.alpha, e.beta, e.gamma, getScreenAngle()));
    };

    window.addEventListener("deviceorientation", handle);
    const timer = window.setTimeout(() => {
      if (!received) onNoData();
    }, NO_DATA_TIMEOUT_MS);

    return () => {
      window.removeEventListener("deviceorientation", handle);
      window.clearTimeout(timer);
    };
  }, [enabled, onNoData]);
}
