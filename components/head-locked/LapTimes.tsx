import { formatRaceTime, pu, u } from "@/lib/format";
import type { HudElementId } from "@/types/race";
import HudWidget from "./HudWidget";
import { MetricValue } from "./HudText";

const LABEL_STYLE = { fontSize: u(5.88), textShadow: `0 ${u(1.96)} ${u(1.96)} rgba(0,0,0,0.25)` };

/** 좌하단 LAP TIME / BEST TIME (Figma "Race Times" 1:2134) */
export default function LapTimes({
  lapTime,
  bestTime,
  emphasized,
  onTap,
}: {
  lapTime: number;
  bestTime: number;
  emphasized: boolean;
  onTap: (id: HudElementId) => void;
}) {
  return (
    <HudWidget
      id="lapTime"
      emphasized={emphasized}
      onTap={onTap}
      className="flex flex-col"
      style={{ left: u(47.04), top: pu(80, -12.25), width: u(76.93), gap: u(7.84) }}
    >
      <div>
        <p className="font-label leading-[1.2] text-hud-label" style={LABEL_STYLE}>
          LAP TIME
        </p>
        <MetricValue value={formatRaceTime(lapTime)} size={23.52} />
      </div>
      <div>
        <p className="font-label leading-[1.2] text-hud-label" style={LABEL_STYLE}>
          BEST TIME
        </p>
        <MetricValue value={formatRaceTime(bestTime)} glow={false} />
      </div>
    </HudWidget>
  );
}
