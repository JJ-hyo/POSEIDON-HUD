"use client";

import { useCallback, useRef, useState } from "react";
import { race } from "@/lib/race/raceStore";
import { viewStore } from "@/lib/orientation/viewStore";
import { useRafLoop } from "@/lib/useRafLoop";
import type { HudElementId, HudFrame } from "@/types/race";
import DesignFrame from "./DesignFrame";
import VisorFrame from "./VisorFrame";
import VitalBar from "./VitalBar";
import StatusIndicators from "./StatusIndicators";
import RaceMetrics from "./RaceMetrics";
import AngleGuide from "./AngleGuide";
import ArGuide from "./ArGuide";
import Speedometer from "./Speedometer";
import LapTimes from "./LapTimes";
import Leaderboard from "./Leaderboard";
import CollisionEdge from "./CollisionEdge";
import CheckpointHint from "./CheckpointHint";

/** 수치 UI 갱신 주기. 숫자는 10Hz면 충분하고, 60fps가 필요한 요소(AngleGuide)는 자체 rAF 사용 */
const HUD_UPDATE_INTERVAL_MS = 100;
/** 탭으로 강조했을 때 100% 유지 시간 */
const TAP_EMPHASIS_MS = 3000;

/**
 * [시야 고정 레이어] head-locked
 * 화면 좌표에 고정되며 기기 방향에 영향을 받지 않는다. 비주얼은 Figma HUD(1:2070) 기준.
 * 기본 투명도 60%, 주행 핵심 요소(계기판·Next Turn)는 항상 100%.
 * "시선 감지" 대체: 레이스 상황에 따른 자동 강조 + 탭 시 3초간 100%.
 */
export default function HeadLayer() {
  const [frame, setFrame] = useState<HudFrame>(() => race.hudFrame(0));
  const [tapped, setTapped] = useState<Partial<Record<HudElementId, number>>>({});
  const [now, setNow] = useState(0);

  const lastUpdate = useRef(-Infinity);
  useRafLoop((_dt, t) => {
    if (t - lastUpdate.current < HUD_UPDATE_INTERVAL_MS) return;
    lastUpdate.current = t;
    setFrame(race.hudFrame(viewStore.current.roll));
    setNow(t);
  });

  const emphasize = useCallback((id: HudElementId) => {
    setTapped((prev) => ({ ...prev, [id]: performance.now() + TAP_EMPHASIS_MS }));
  }, []);

  const isEmphasized = (id: HudElementId) => (tapped[id] ?? 0) > now || frame.autoEmphasis.includes(id);

  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      <VisorFrame />
      {/* 화면 비율이 16:9가 아니면 위 묶음은 위쪽 끝, 아래 묶음은 아래쪽 끝에 붙인다 (iPad 4:3에서 빈 띠 방지) */}
      <DesignFrame anchor="center">
        <AngleGuide expanded={frame.angleShift} />
      </DesignFrame>
      {/* 바닥 안내선은 아래 계기들과 겹치지 않도록 같은 묶음 */}
      <DesignFrame anchor="bottom">
        <ArGuide bearing={frame.guideBearing} />
        <Speedometer speed={frame.speedKmh} />
        <LapTimes lapTime={frame.lapTime} bestTime={frame.bestTime} emphasized={isEmphasized("lapTime")} onTap={emphasize} />
        <Leaderboard entries={frame.leaderboard} emphasized={isEmphasized("position")} onTap={emphasize} />
      </DesignFrame>
      <DesignFrame anchor="top">
        <VitalBar vital={frame.vital} emphasized={isEmphasized("vital")} onTap={emphasize} />
        <StatusIndicators
          depth={frame.depth}
          o2={frame.o2}
          emphasizedDepth={isEmphasized("depth")}
          emphasizedO2={isEmphasized("o2")}
          onTap={emphasize}
        />
        <CheckpointHint />
        <RaceMetrics
          lap={frame.lap}
          totalLaps={frame.totalLaps}
          nextTurn={frame.nextTurn}
          emphasizedLap={isEmphasized("lap")}
          onTap={emphasize}
        />
      </DesignFrame>
      <CollisionEdge level={frame.collisionLevel} />
    </div>
  );
}
