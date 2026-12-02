/* eslint-disable @next/next/no-img-element */

/**
 * 마스크 시야 가장자리 (Figma "시야" 1:2098 비네트 + "visor area" 1:2148).
 * 화면 전체에 늘여 iPad(4:3)에서도 가장자리가 비지 않게 한다.
 */
export default function VisorFrame() {
  return (
    <>
      {/* 프레임 하단 어둠 (Figma 프레임 배경, opacity 0.6) */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(111.2% 111.2% at 50% 114.4%, rgba(0,0,0,0) 75.96%, rgba(0,0,0,0.8) 100%)",
        }}
      />
      {/* 시야 비네트 */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(63.56% 63.57% at 50% 60.51%, rgba(9,8,22,0) 0%, rgba(9,8,22,1) 100%)",
        }}
      />
      <img
        alt=""
        src="/figma/hud/visor.svg"
        className="absolute left-0 w-full"
        style={{ top: "-5.93%", height: "113.61%" }}
      />
    </>
  );
}
