/* eslint-disable @next/next/no-img-element */
import { pu, u } from "@/lib/format";
import type { HudElementId, HudFrame } from "@/types/race";
import HudWidget from "./HudWidget";

/** 상단 중앙 Vital System (Figma "Vital" 1:2154). DesignFrame 안에 배치 */
export default function VitalBar({
  vital,
  emphasized,
  onTap,
}: {
  vital: HudFrame["vital"];
  emphasized: boolean;
  onTap: (id: HudElementId) => void;
}) {
  const items = [
    { icon: "icon-battery.svg", text: `${Math.round(vital.battery)}%` },
    { icon: "icon-heart.svg", text: `${Math.round(vital.heart)}` },
    { icon: "icon-temp.svg", text: vital.temp.toFixed(1) },
  ];
  return (
    <HudWidget emphasized={emphasized} className="inset-0">
      <div
        className="pointer-events-auto absolute flex -translate-x-1/2 -translate-y-1/2 items-center"
        onPointerDown={() => onTap("vital")}
        style={{
          left: pu(50, 0.74),
          top: u(41.16),
          gap: u(17.64),
          filter: `drop-shadow(0 ${u(1.96)} ${u(0.98)} rgba(0,0,0,0.25))`,
        }}
      >
        {items.map((it) => (
          <div key={it.icon} className="flex items-center" style={{ gap: u(3.92) }}>
            <img alt="" src={`/figma/hud/${it.icon}`} style={{ width: u(11.76), height: u(11.76) }} />
            <p className="whitespace-nowrap font-chakra leading-[1.2] text-hud-white tabular-nums" style={{ fontSize: u(9.8) }}>
              {it.text}
            </p>
          </div>
        ))}
      </div>

      {/* 양옆 장식선: Figma 절대 좌표(1:2166~2169) 기준, 화면 중앙(470.4)에서 좌우 대칭 */}
      <Line left={pu(50, -151.41)} w={49} h={0} rot="-rotate-90" lineH={49} src="vital-line-l.svg" inset={`0 ${u(-2.69)} -8% ${u(-2.69)}`} />
      <Line left={pu(50, -94.57)} w={8.82} h={15.277} rot="-rotate-30" lineH={17.64} src="vital-line-l2.svg" inset={`0 ${u(-2.45)} -22.22% ${u(-2.45)}`} />
      <Line left={pu(50, 94.82)} w={8.82} h={15.277} rot="-rotate-150 -scale-y-100" lineH={17.64} src="vital-line-r2.svg" inset={`0 ${u(-2.45)} -22.22% ${u(-2.45)}`} />
      <Line left={pu(50, 151.41)} w={49} h={0} rot="-rotate-90 -scale-y-100" lineH={49} src="vital-line-r.svg" inset={`0 ${u(-2.45)} -8% ${u(-2.45)}`} />
    </HudWidget>
  );
}

function Line({
  left,
  w,
  h,
  rot,
  lineH,
  src,
  inset,
}: {
  left: string;
  w: number;
  h: number;
  rot: string;
  lineH: number;
  src: string;
  inset: string;
}) {
  return (
    <div className="absolute flex items-center justify-center" style={{ left, top: u(35.28), width: u(w), height: u(h) }}>
      <div className={`flex-none ${rot}`}>
        <div className="relative w-0" style={{ height: u(lineH) }}>
          <div className="absolute" style={{ inset }}>
            <img alt="" src={`/figma/hud/${src}`} className="block size-full max-w-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
