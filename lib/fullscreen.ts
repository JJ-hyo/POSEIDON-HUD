type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

/**
 * 전체화면 요청. 사용자 탭 핸들러 안에서 호출해야 한다.
 * iPad Safari는 요소 전체화면을 지원하지만, 실패하면 "홈 화면에 추가"(standalone)를 안내한다.
 */
export function requestFullscreen(el: HTMLElement = document.documentElement): boolean {
  const target = el as FsElement;
  try {
    if (target.requestFullscreen) {
      target.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
      return true;
    }
    if (target.webkitRequestFullscreen) {
      target.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // 무시: 전체화면 없이도 시연은 가능
  }
  return false;
}
