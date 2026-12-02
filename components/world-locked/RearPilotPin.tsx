/* eslint-disable @next/next/no-img-element */
import { u } from "@/lib/format";

/**
 * 후방 파일럿 핀 (Figma 컴포넌트 시트 "Pin", 슬라이드 26).
 * 접근 방향(world-locked 방위)에 따라 화면 하단에서 좌우로 움직인다.
 *  - 10m 밖: 작은 흰 점 핀 / 10m 이내: 흰 핀 + 거리 / 3m 이내: 빨간 핀 + 빠른 점멸 / 1m 이내: 큰 빨간 핀
 * WorldLayer가 거리(m)를 넘겨 매 프레임 다시 그리지 않도록, 단계가 바뀔 때만 리렌더된다.
 */
export type PinStage = "far" | "near" | "danger" | "critical";

export function pinStage(distance: number): PinStage {
  if (distance < 1) return "critical";
  if (distance < 3) return "danger";
  if (distance < 10) return "near";
  return "far";
}

export default function RearPilotPin({ stage, distanceText }: { stage: PinStage; distanceText: string }) {
  if (stage === "far") {
    return <img alt="" src="/figma/hud/pin-dot.svg" style={{ width: u(11.73), height: u(17.59) }} />;
  }
  if (stage === "near") {
    return (
      <div className="relative" style={{ width: u(23.46), height: u(35.19), filter: `drop-shadow(0 0 ${u(1.877)} white)` }}>
        <img alt="" src="/figma/hud/pin-white.svg" className="absolute left-0" style={{ top: u(8.21), width: u(18.127), height: u(26.922) }} />
        <PinText left={-2.46} top={-0.7} size={5.63} unitSize={3.754} color="#0c0c0c" text={distanceText} />
      </div>
    );
  }
  const large = stage === "critical";
  return (
    <div
      className="relative animate-[hud-blink_0.35s_ease-in-out_infinite]"
      style={{
        width: u(large ? 29.325 : 23.694),
        height: u(large ? 43.555 : 35.188),
        filter: `drop-shadow(0 0 ${u(1.877)} #dd1f42)`,
      }}
    >
      <img alt="" src={`/figma/hud/${large ? "pin-red-large" : "pin-red"}.svg`} className="absolute inset-0 size-full max-w-none" />
      <PinText
        left={large ? -0.35 : -0.23}
        top={large ? -7.51 : -5.39}
        size={large ? 8.446 : 6.569}
        unitSize={large ? 4.223 : 3.754}
        color="#f7f7f7"
        text={distanceText}
      />
    </div>
  );
}

function PinText({
  left,
  top,
  size,
  unitSize,
  color,
  text,
}: {
  left: number;
  top: number;
  size: number;
  unitSize: number;
  color: string;
  text: string;
}) {
  return (
    <div
      className="absolute flex -translate-x-1/2 -translate-y-1/2 items-end font-pin leading-[1.2]"
      style={{ left: `calc(50% + var(--u) * ${left})`, top: `calc(50% + var(--u) * ${top})`, gap: u(0.469), color }}
    >
      <span className="whitespace-nowrap" style={{ fontSize: u(size) }}>
        {text}
      </span>
      <span style={{ fontSize: u(unitSize), paddingBlock: u(0.704) }}>m</span>
    </div>
  );
}
