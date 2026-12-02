import { u } from "@/lib/format";
import type { HudElementId } from "@/types/race";
import HudWidget from "./HudWidget";
import { MetricLabel, MetricValue } from "./HudText";

/** 좌상단 DEPTH / O2 (Figma "Status Indicators" 1:2184) */
export default function StatusIndicators({
  depth,
  o2,
  emphasizedDepth,
  emphasizedO2,
  onTap,
}: {
  depth: number;
  o2: number;
  emphasizedDepth: boolean;
  emphasizedO2: boolean;
  onTap: (id: HudElementId) => void;
}) {
  return (
    <div className="absolute flex flex-col" style={{ left: u(47.04), top: u(136.22), gap: u(19.6), width: u(49) }}>
      <HudWidget id="depth" emphasized={emphasizedDepth} onTap={onTap} className="!relative">
        <MetricLabel text="DEPTH" dot="cyan" />
        <MetricValue value={depth.toFixed(1)} unit="m" />
      </HudWidget>
      <HudWidget id="o2" emphasized={emphasizedO2} onTap={onTap} className="!relative">
        <MetricLabel text="O2" dot="cyan" />
        <MetricValue value={Math.round(o2).toString()} unit="%" />
      </HudWidget>
    </div>
  );
}
