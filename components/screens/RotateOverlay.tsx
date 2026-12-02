/**
 * 세로 모드일 때 전체를 덮는 안내. iPad Safari는 screen.orientation.lock()을 지원하지 않으므로
 * CSS media query로 가로 모드를 "강제"한다.
 */
export default function RotateOverlay() {
  return (
    <div className="absolute inset-0 z-50 hidden items-center justify-center bg-black text-hud-white portrait:flex">
      <p className="text-lg">iPad를 가로로 돌려 주세요</p>
    </div>
  );
}
