"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { requestFullscreen } from "@/lib/fullscreen";
import { requestOrientationPermission } from "@/lib/orientation/permission";
import { useDeviceOrientation } from "@/lib/orientation/useDeviceOrientation";
import { useDragOrientation } from "@/lib/orientation/useDragOrientation";
import { viewStore } from "@/lib/orientation/viewStore";
import { race } from "@/lib/race/raceStore";
import { useRafLoop } from "@/lib/useRafLoop";
import { DESIGN_H, DESIGN_W } from "@/lib/format";
import type { AppPhase, InputMode } from "@/types/view";
import WorldLayer from "./world-locked/WorldLayer";
import HeadLayer from "./head-locked/HeadLayer";
import StartScreen from "./screens/StartScreen";
import CountdownScreen from "./screens/CountdownScreen";
import ResultScreen from "./screens/ResultScreen";
import RotateOverlay from "./screens/RotateOverlay";
import DebugPanel from "./debug/DebugPanel";

// three.js는 브라우저 전용이므로 SSR에서 제외
const PanoramaBackground = dynamic(() => import("./background/PanoramaBackground"), {
  ssr: false,
});

/** Figma 1px의 화면 길이. 프레임(940.8×529.2)이 화면에 다 들어오도록(contain) 맞춘다 */
const ROOT_STYLE = {
  "--u": `min(100vw / ${DESIGN_W}, 100dvh / ${DESIGN_H})`,
} as CSSProperties;

/**
 * 앱 루트: 화면 흐름(phase) 상태 머신 + 입력 소스 관리 + 메인 rAF 루프.
 *
 *   idle → permission → countdown → racing → finished → (countdown)
 *
 * 정면 보정은 별도 화면 없이 카운트다운 시작/출발 순간에 자동으로 한다.
 * 조종: 바라보는 방향으로 기체가 향한다. 화면을 누르고 있으면(데스크톱은 Space) 부스트.
 * 레이어 순서(아래 → 위): 배경 → world-locked → head-locked → 화면 전환 UI
 */
export default function PoseidonApp() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<AppPhase>("idle");
  const [mode, setMode] = useState<InputMode>("drag");

  const changeMode = useCallback((m: InputMode) => {
    viewStore.setMode(m);
    setMode(m);
  }, []);

  // 입력 소스: 둘 다 viewStore만 갱신한다
  const fallbackToDrag = useCallback(() => changeMode("drag"), [changeMode]);
  useDeviceOrientation(mode === "sensor" && phase !== "idle", fallbackToDrag);
  useDragOrientation(rootRef, mode === "drag" && phase !== "idle");

  // 부스트: 센서 모드에서는 화면 누르기, 데스크톱은 Space / ↑
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const down = () => mode === "sensor" && race.setBoost(true);
    const up = () => race.setBoost(false);
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") race.setBoost(e.type === "keydown");
    };
    root.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [mode]);

  // 메인 루프: 시야 보간 → 레이스 진행 → 종료 판정
  useRafLoop((dt) => {
    viewStore.step();
    race.step(dt, viewStore.current);
    if (phase === "racing" && race.finished) setPhase("finished");
  });

  // 시작 버튼: 권한 요청과 전체화면은 반드시 이 핸들러 안에서 (iOS 사용자 제스처 제약)
  const handleStart = () => {
    requestFullscreen(rootRef.current ?? undefined);
    setPhase("permission");
    requestOrientationPermission().then((result) => {
      changeMode(result === "granted" ? "sensor" : "drag");
      beginCountdown();
    });
  };

  const beginCountdown = () => {
    race.reset();
    viewStore.calibrate();
    setPhase("countdown");
  };

  const handleGo = useCallback(() => {
    // 출발 순간 바라보는 방향 = 코스 정면
    viewStore.calibrate();
    race.start();
    setPhase("racing");
  }, []);

  const hudVisible = phase === "countdown" || phase === "racing" || phase === "paused";

  return (
    <div ref={rootRef} className="fixed inset-0 touch-none overflow-hidden bg-black" style={ROOT_STYLE}>
      <PanoramaBackground />
      {hudVisible && <WorldLayer />}
      {hudVisible && <HeadLayer />}

      {phase === "idle" && <StartScreen onStart={handleStart} />}
      {phase === "countdown" && <CountdownScreen onDone={handleGo} />}
      {phase === "finished" && <ResultScreen onRestart={beginCountdown} />}

      {phase !== "idle" && <DebugPanel mode={mode} onModeChange={changeMode} />}
      <RotateOverlay />
    </div>
  );
}
