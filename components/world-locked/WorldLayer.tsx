"use client";

import { useRef, useState } from "react";
import { markers, raceConfig } from "@/lib/data";
import { cameraFov, projectAzEl } from "@/lib/projection";
import { viewStore, wrapDeg } from "@/lib/orientation/viewStore";
import { race } from "@/lib/race/raceStore";
import { TOTAL_CHECKPOINTS, azElBetween, coursePoints, gateNumber, nextGateIndex } from "@/lib/race/course";
import { useRafLoop } from "@/lib/useRafLoop";
import CheckpointRing from "./CheckpointRing";
import SurfaceMarker from "./SurfaceMarker";
import OffscreenIndicator from "./OffscreenIndicator";
import RearPilotPin, { pinStage, type PinStage } from "./RearPilotPin";

/** 체크포인트 링 실제 지름(m) = 통과 판정 반경 × 2. 링 안으로 지나가야 통과 */
const RING_DIAMETER_M = raceConfig.checkpointRadius * 2;

/**
 * [공간 고정 레이어] world-locked
 * 체크포인트 링, 수면 마커, 후방 파일럿 핀은 공간(월드 좌표)에 붙어 있다.
 * 매 프레임 플레이어 위치 + 시야 방향으로 화면 좌표를 다시 계산하고 DOM style을 직접 바꾼다(60fps).
 * 시야 밖이면 화면 가장자리에 OffscreenIndicator를 띄운다.
 */
export default function WorldLayer() {
  const layerRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const ringIndRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef(new Map<string, HTMLDivElement>());
  const markerIndRefs = useRef(new Map<string, HTMLDivElement>());
  const pinRef = useRef<HTMLDivElement>(null);

  // 내용이 바뀔 때만 리렌더 (위치는 rAF에서 직접 갱신)
  // 다음 게이트 번호(1~5, 결승선 = 6). 링 안의 숫자가 바뀔 때만 리렌더
  const [gateNo, setGateNo] = useState(() => gateNumber(nextGateIndex(race.target)));
  const [pin, setPin] = useState<{ stage: PinStage; text: string } | null>(null);

  useRafLoop(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const w = layer.clientWidth;
    const h = layer.clientHeight;
    const view = viewStore.current;
    const pos = race.pos;
    const u = Math.min(w / 940.8, h / 529.2);

    const gi = nextGateIndex(race.target);
    const no = gateNumber(gi);
    if (no !== gateNo) setGateNo(no);

    // 1) 다음 체크포인트 링
    const cp = coursePoints[gi];
    const ring = azElBetween(pos, cp);
    const rp = projectAzEl(ring.azimuth, ring.elevation, view, w, h);
    if (ringRef.current && ringIndRef.current) {
      if (rp.onScreen && !race.finished) {
        const focal = h / 2 / Math.tan((cameraFov.value / 2) * (Math.PI / 180));
        const px = (RING_DIAMETER_M * focal) / Math.max(ring.distance, 1);
        const scale = Math.min(Math.max(px / (62.72 * u), 0.3), 9);
        ringRef.current.style.display = "";
        // transform: scale()로 키우면 작은 비트맵이 늘어나 흐려지므로,
        // 링 안쪽의 단위(--u)를 바꿔 실제 크기로 다시 그리게 한다(선명).
        ringRef.current.style.setProperty("--u", `${(u * scale).toFixed(3)}px`);
        ringRef.current.style.transform = `translate3d(${rp.x}px, ${rp.y}px, 0) translate(-50%, -50%)`;
        ringIndRef.current.style.display = "none";
      } else {
        ringRef.current.style.display = "none";
        ringIndRef.current.style.display = race.finished ? "none" : "";
        ringIndRef.current.style.transform = `translate3d(${rp.x}px, ${rp.y}px, 0) translate(-50%, -50%) rotate(${rp.angle}rad)`;
      }
    }

    // 3) 고정 방향 마커 (수면 등: 방위각/고도각만 있는 무한 원점 마커)
    for (const m of markers) {
      const el = markerRefs.current.get(m.id);
      const ind = markerIndRefs.current.get(m.id);
      if (!el || !ind) continue;
      const p = projectAzEl(m.azimuth, m.elevation, view, w, h);
      if (p.onScreen) {
        el.style.display = "";
        el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%)`;
        ind.style.display = "none";
      } else {
        el.style.display = "none";
        ind.style.display = "";
        ind.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) rotate(${p.angle}rad)`;
      }
    }

    // 4) 후방 파일럿 핀: 상대가 다가오는 방향에 따라 화면 하단에서 좌우 이동
    const rear = race.finished ? null : race.rearOpponent();
    if (pinRef.current) {
      if (rear) {
        const a = azElBetween(pos, rear.pos);
        const rel = wrapDeg(a.azimuth - view.yaw); // 0 = 정면, ±180 = 정후방
        const side = Math.sign(rel) || 1;
        const k = Math.min(Math.max((180 - Math.abs(rel)) / 90, 0), 1); // 정후방 0 → 옆 1
        const x = w / 2 + side * k * (w / 2 - 60);
        pinRef.current.style.display = "";
        pinRef.current.style.transform = `translate3d(${x}px, ${h * 0.9}px, 0) translate(-50%, -100%)`;
        const stage = pinStage(rear.distance);
        const text = rear.distance.toFixed(1);
        if (!pin || pin.stage !== stage || (stage !== "far" && pin.text !== text)) setPin({ stage, text });
      } else {
        pinRef.current.style.display = "none";
        if (pin) setPin(null);
      }
    }
  });

  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0 overflow-hidden">
      <div ref={ringRef} className="absolute left-0 top-0" style={{ display: "none" }}>
        <CheckpointRing index={gateNo} total={TOTAL_CHECKPOINTS} />
      </div>
      <div ref={ringIndRef} className="absolute left-0 top-0 will-change-transform" style={{ display: "none" }}>
        <OffscreenIndicator tone="neon" />
      </div>

      {markers.map((m) => (
        <div key={m.id}>
          <div
            ref={(el) => {
              if (el) markerRefs.current.set(m.id, el);
              else markerRefs.current.delete(m.id);
            }}
            className="absolute left-0 top-0 will-change-transform"
            style={{ display: "none" }}
          >
            <SurfaceMarker />
          </div>
          <div
            ref={(el) => {
              if (el) markerIndRefs.current.set(m.id, el);
              else markerIndRefs.current.delete(m.id);
            }}
            className="absolute left-0 top-0 will-change-transform"
            style={{ display: "none" }}
          >
            <OffscreenIndicator tone="white" />
          </div>
        </div>
      ))}

      <div ref={pinRef} className="absolute left-0 top-0 will-change-transform" style={{ display: "none" }}>
        {pin && <RearPilotPin stage={pin.stage} distanceText={pin.text} />}
      </div>
    </div>
  );
}
