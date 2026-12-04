/* eslint-disable @next/next/no-img-element */
import { pu, u } from "@/lib/format";
import type { HudElementId, TurnType } from "@/types/race";
import HudWidget from "./HudWidget";
import { MetricLabel, MetricValue } from "./HudText";

/**
 * Figma Guidance 화살표. Figma에서 좌우 쌍은 같은 벡터를 뒤집어(flip) 쓰므로 여기서도 mirror로 표현한다.
 * 오른쪽 회전 = HUD 원본(1:2132), 하강 회전 = 1:3198, 유턴 = 1:3207
 */
const TURN_ICON: Record<TurnType, { src: string; mirror: boolean }> = {
  straight: { src: "turn-straight.svg", mirror: false }, // 직진: 회전 화살표와 같은 선·화살촉으로 그린 것
  right: { src: "turn-arrow.svg", mirror: false },
  left: { src: "turn-arrow.svg", mirror: true },
  "down-right": { src: "turn-down-right.svg", mirror: false },
  "down-left": { src: "turn-down-right.svg", mirror: true },
  "uturn-right": { src: "turn-uturn-right.svg", mirror: false },
  "uturn-left": { src: "turn-uturn-right.svg", mirror: true },
};

/** 우상단 LAP / NEXT TURN (Figma "Race Metrics" 1:2127). Next Turn은 항상 100% */
export default function RaceMetrics({
  lap,
  totalLaps,
  nextTurn,
  emphasizedLap,
  onTap,
}: {
  lap: number;
  totalLaps: number;
  nextTurn: { distance: number; type: TurnType };
  emphasizedLap: boolean;
  onTap: (id: HudElementId) => void;
}) {
  return (
    <div className="absolute flex flex-col items-start" style={{ left: pu(80, 92.12), top: u(136.22), gap: u(19.6) }}>
      <HudWidget id="lap" emphasized={emphasizedLap} onTap={onTap} className="!relative" style={{ width: u(49) }}>
        <MetricLabel text="LAP" />
        <MetricValue value={String(lap)} unit={`/${totalLaps}`} />
      </HudWidget>
      <HudWidget alwaysFull className="!relative flex flex-col" style={{ gap: u(3.92), width: u(49) }}>
        <div>
          <MetricLabel text="NEXT TURN" />
          <MetricValue value={String(Math.round(nextTurn.distance))} unit="m" />
        </div>
        <img
          alt=""
          src={`/figma/hud/${TURN_ICON[nextTurn.type].src}`}
          style={{ width: u(49), height: u(49), transform: TURN_ICON[nextTurn.type].mirror ? "scaleX(-1)" : undefined }}
        />
      </HudWidget>
    </div>
  );
}
