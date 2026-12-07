"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { requestFullscreen } from "@/lib/fullscreen";
import { requestOrientationPermission } from "@/lib/orientation/permission";
import { useDeviceOrientation } from "@/lib/orientation/useDeviceOrientation";
import { useDragOrientation } from "@/lib/orientation/useDragOrientation";
import { viewStore } from "@/lib/orientation/viewStore";
import { race } from "@/lib/race/raceStore";
import { TOTAL_POINTS } from "@/lib/race/course";
import { raceConfig } from "@/lib/data";
import { cameraFov, CAMERA_FOV_DEG } from "@/lib/projection";
import { sound } from "@/lib/audio";
import { fetchSpreadRecords, renameRecord, saveRecord } from "@/lib/records";
import { useRafLoop } from "@/lib/useRafLoop";
import { DESIGN_H, DESIGN_W } from "@/lib/format";
import type { AppPhase, InputMode } from "@/types/view";
import type { RecordState } from "./screens/RecordPanel";
import WorldLayer from "./world-locked/WorldLayer";
import HeadLayer from "./head-locked/HeadLayer";
import { BriefingScreen, CompleteScreen, CourseScreen, CoverScreen, EndScreen } from "./screens/FlowScreens";
import CountdownScreen from "./screens/CountdownScreen";
import PauseMenu from "./screens/PauseMenu";
import RotateOverlay from "./screens/RotateOverlay";
import DebugPanel from "./debug/DebugPanel";

// three.js는 브라우저 전용이므로 SSR에서 제외
const PanoramaBackground = dynamic(() => import("./background/PanoramaBackground"), {
  ssr: false,
});

/** Figma 1px의 화면 길이. HUD 프레임(940.8×529.2)이 화면에 다 들어오도록(contain) 맞춘다 */
const ROOT_STYLE = {
  "--u": `min(100vw / ${DESIGN_W}, 100dvh / ${DESIGN_H})`,
} as CSSProperties;

/** 속도가 최고일 때 넓어지는 시야각(°) — 질주 체감 */
const FOV_AT_MAX = CAMERA_FOV_DEG + 24;
/** 일시정지 메뉴를 여는 동시 터치 수. 양손 엄지(2개)로 누르며 주행해도 열리지 않게 3개 */
const PAUSE_TOUCHES = 3;

/**
 * 앱 루트: 화면 흐름(phase) 상태 머신 + 입력 + 메인 rAF 루프 + 사운드.
 *
 *   cover → course → briefing → countdown(HUD 위 3·2·1) → racing ⇄ paused → complete → end → cover
 *
 * - 조종: 바라보는 방향(기기 기울기, 센서가 없으면 드래그)으로 기체가 향한다.
 * - 스로틀: 화면(마우스 왼쪽)을 누르고 있으면 가속, 떼면 감속해 정지. 데스크톱은 Space/↑도 가능.
 * - 체험 중 세 손가락 터치(데스크톱 Esc): 일시정지 메뉴.
 * - 소리: HUD 체험 중에는 배경 음악을 끄고 물살 효과음만, 그 외 화면에서는 배경 음악을 잔잔하게.
 * 레이어 순서(아래 → 위): 배경 → world-locked → head-locked → 오버레이/화면 UI
 */
export default function PoseidonApp() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<AppPhase>("cover");
  const [mode, setMode] = useState<InputMode>("drag");
  const [result, setResult] = useState({ time: 0, checkpoints: 0, distanceKm: 0, topKmh: 0 });
  // 서버 기록 저장 상태. run은 레이스마다 늘려서, 홈으로 나간 뒤 늦게 온 응답을 무시한다
  const [record, setRecord] = useState<RecordState>({ status: "saving" });
  const run = useRef(0);
  // 완주 처리는 레이스당 한 번만. setPhase가 반영되기 전 rAF가 한 번 더 돌면 phase가 아직 "racing"이라
  // 같은 기록이 두 번 저장되던 문제(같은 초에 같은 시간 기록 2개)를 막는다
  const finishHandled = useRef(false);

  const inRace = phase === "countdown" || phase === "racing" || phase === "paused";

  const changeMode = useCallback((m: InputMode) => {
    viewStore.setMode(m);
    setMode(m);
  }, []);

  // 입력 소스: 둘 다 viewStore만 갱신한다
  const fallbackToDrag = useCallback(() => changeMode("drag"), [changeMode]);
  useDeviceOrientation(mode === "sensor" && inRace, fallbackToDrag);
  useDragOrientation(rootRef, mode === "drag" && inRace);

  // 레이스 중 경쟁 순위 상대 = 실제 체험 기록 중 전체 순위 20·40·60·80% 지점의 4명(체험자 위아래로 섞이게).
  // 코스 화면에 들어올 때 미리 받아 두고 카운트다운의 reset()에서 적용.
  // 저장소가 꺼져 있거나 실패하면 race.json의 가상 상대를 쓴다.
  useEffect(() => {
    if (phase !== "course") return;
    let alive = true;
    fetchSpreadRecords(4).then((picked) => {
      if (alive) race.setRecordOpponents(picked?.records ?? [], picked?.best?.time ?? null);
    });
    return () => {
      alive = false;
    };
  }, [phase]);

  // 배경 음악: 체험 중이 아닐 때만
  useEffect(() => {
    sound.setBgm(!inRace);
  }, [inRace]);

  // 스로틀(누르고 있기) + 세 손가락 일시정지
  useEffect(() => {
    const root = rootRef.current;
    if (!root || phase !== "racing") return;
    // 지금 화면에 닿아 있는 손가락(포인터). 하나라도 누르고 있으면 가속 —
    // 양손 엄지로 누르다 한 손을 떼도 다른 손이 누르고 있으면 계속 간다
    const down = new Set<number>();
    const isUi = (e: Event) => Boolean((e.target as Element | null)?.closest?.("button, input, a, [data-no-drag]"));
    const press = (e: PointerEvent) => {
      if (isUi(e)) return;
      down.add(e.pointerId);
      if (down.size >= PAUSE_TOUCHES) {
        down.clear();
        race.pause();
        setPhase("paused");
        return;
      }
      race.setThrottle(true);
    };
    const release = (e: PointerEvent) => {
      down.delete(e.pointerId);
      if (down.size === 0) race.setThrottle(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        race.setThrottle(e.type === "keydown");
      }
      if (e.code === "Escape" && e.type === "keydown") {
        race.pause();
        setPhase("paused");
      }
    };
    root.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      root.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      race.setThrottle(false);
    };
  }, [phase]);

  const goHome = useCallback(() => {
    run.current++;
    race.reset();
    cameraFov.value = CAMERA_FOV_DEG;
    setPhase("cover");
  }, []);

  // 메인 루프: 시야 보간 → 레이스 진행 → 속도감(시야각) → 효과음 → 종료 판정
  useRafLoop((dt) => {
    // 개발용: window.__poseidon.autopilot(true) 이면 다음 경로 노드로 자동 조종
    if (process.env.NODE_ENV !== "production" && (window as unknown as { __autopilot?: boolean }).__autopilot && phase === "racing") {
      const t = race.autopilotTarget();
      viewStore.setTarget(t.yaw, t.pitch);
      race.setThrottle(true);
    }
    viewStore.step();
    race.step(dt, viewStore.current);
    const speed01 = race.displayKmh / raceConfig.maxSpeedKmh;
    const targetFov = CAMERA_FOV_DEG + (FOV_AT_MAX - CAMERA_FOV_DEG) * Math.pow(speed01, 1.4);
    cameraFov.value += (targetFov - cameraFov.value) * Math.min(1, dt * 4);
    sound.updateRush(speed01, race.throttle, phase === "racing");
    // 산소·배터리 0% → 안내 없이 표지로 (방치된 체험이 화면에 머무르지 않게)
    if (phase === "racing" && !race.finished && race.depleted) {
      goHome();
      return;
    }
    if (phase === "racing" && race.finished && !finishHandled.current) {
      finishHandled.current = true;
      const st = race.stats;
      const res = { time: race.finishTime, checkpoints: st.gatesPassed, distanceKm: st.distanceKm, topKmh: st.topKmh };
      setResult(res);
      setPhase("complete");
      // 완주하면 바로 기록을 저장한다 (닉네임은 완주 화면에서 나중에 붙인다)
      const myRun = ++run.current;
      setRecord({ status: "saving" });
      saveRecord(res).then((saved) => {
        if (run.current === myRun) setRecord(saved ? { status: "saved", saved } : { status: "off" });
      });
    }
  });

  // 표지 터치: 권한 요청·전체화면·소리 잠금 해제는 반드시 이 탭 핸들러 안에서 (iOS 제약)
  const handleCoverTap = () => {
    sound.unlock();
    requestFullscreen(rootRef.current ?? undefined);
    setPhase("course");
    requestOrientationPermission().then((r) => changeMode(r === "granted" ? "sensor" : "drag"));
  };

  const beginCountdown = useCallback(() => {
    race.reset();
    cameraFov.value = CAMERA_FOV_DEG;
    viewStore.calibrate();
    setPhase("countdown");
  }, []);

  const handleGo = useCallback(() => {
    // 출발 순간 바라보는 방향 = 코스 정면
    viewStore.calibrate();
    race.start();
    finishHandled.current = false;
    setPhase("racing");
  }, []);

  const handleRename = useCallback(async (name: string) => {
    if (record.status !== "saved") return false;
    const saved = await renameRecord(record.saved.id, name);
    if (saved) setRecord({ status: "saved", saved, named: true });
    return Boolean(saved);
  }, [record]);

  return (
    <div ref={rootRef} className="fixed inset-0 touch-none overflow-hidden bg-black" style={ROOT_STYLE}>
      <PanoramaBackground />
      {inRace && <WorldLayer />}
      {inRace && <HeadLayer />}

      {phase === "cover" && <CoverScreen onStart={handleCoverTap} />}
      {phase === "course" && <CourseScreen onNext={() => setPhase("briefing")} onBack={() => setPhase("cover")} />}
      {phase === "briefing" && <BriefingScreen onNext={beginCountdown} onBack={() => setPhase("course")} />}
      {phase === "countdown" && <CountdownScreen onDone={handleGo} />}
      {phase === "paused" && (
        <PauseMenu
          onResume={() => {
            race.start();
            setPhase("racing");
          }}
          onHome={goHome}
        />
      )}
      {phase === "complete" && (
        <CompleteScreen
          time={result.time}
          // 완주했으니 결승선 F까지 포함해 6/6 (기록에는 체크포인트 수 5를 그대로 저장)
          checkpoints={result.checkpoints + 1}
          total={TOTAL_POINTS}
          distanceKm={result.distanceKm}
          topKmh={result.topKmh}
          record={record}
          onRename={handleRename}
          onNext={() => setPhase("end")}
        />
      )}
      {phase === "end" && (
        <EndScreen
          onDone={goHome}
          player={record.status === "saved" ? { rank: record.saved.rank, name: record.saved.name, time: result.time, named: Boolean(record.named) } : null}
        />
      )}

      {inRace && <DebugPanel mode={mode} onModeChange={changeMode} />}
      <RotateOverlay />
    </div>
  );
}
