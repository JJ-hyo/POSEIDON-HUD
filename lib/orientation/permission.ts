export type OrientationPermission = "granted" | "denied" | "unsupported";

type DeviceOrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/**
 * 기기 방향 센서 권한 요청.
 * iOS 13+ Safari에서는 반드시 사용자 탭(클릭 핸들러) 안에서 "동기적으로" 호출해야 한다.
 * 호출 전에 다른 await를 두지 말 것.
 * HTTPS(또는 localhost)가 아니면 iOS에서는 이벤트 자체가 오지 않는다.
 */
export async function requestOrientationPermission(): Promise<OrientationPermission> {
  if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
    return "unsupported";
  }
  const DOE = DeviceOrientationEvent as DeviceOrientationEventWithPermission;
  if (typeof DOE.requestPermission !== "function") {
    // Android / 데스크톱: 권한 요청 없음. 실제 데이터가 오는지는 useDeviceOrientation이 확인
    return "granted";
  }
  try {
    return await DOE.requestPermission();
  } catch {
    return "denied";
  }
}
