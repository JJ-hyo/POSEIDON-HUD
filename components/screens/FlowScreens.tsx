/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect } from "react";
import { formatRaceTime } from "@/lib/format";
import { Backdrop, BackNav, NextNav, s, sp, Title, UiScreen } from "./UiKit";
import RecordPanel, { type RecordState } from "./RecordPanel";

/**
 * Figma "HUD 이외 UI · iPad Pro 12.9" 화면들 (섹션 32:628)
 *   표지 → 코스(YOUR RACE COURSE) → 코스 브리핑 → 조작 안내(01·02·03) → [HUD + 3·2·1] → 완주 → 종료
 * 코스 지도는 Figma의 디더링 셰이더(WebGPU + HTML-in-Canvas, iPad Safari 미지원)가 들어 있어
 * Figma에서 내보낸 이미지로 쓴다 (public/figma/ui/map-*.png).
 */

/** 표지 (32:629): 화면 아무 곳이나 터치하면 시작 */
export function CoverScreen({ onStart }: { onStart: () => void }) {
  return (
    <UiScreen backdrop={<Backdrop guide="cover" dim={false} />} onClick={onStart}>
      <p
        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center font-chakra text-white/[0.56]"
        style={{ top: sp(75, 42), fontSize: s(20) }}
      >
        TOUCH THE SCREEN TO START
      </p>
      <p
        className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-center font-chakra font-semibold text-ui-text"
        style={{ top: sp(87.5, -49), fontSize: s(56) }}
      >
        HUD EXPERIENCE
      </p>
    </UiScreen>
  );
}

/** 코스 (32:658): YOUR RACE COURSE + 지도 */
export function CourseScreen({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  return (
    <UiScreen backdrop={<Backdrop />}>
      <Title>YOUR RACE COURSE</Title>
      {/* 지도(817×601) + 바깥 발광까지 포함한 내보내기(955×739)를 같은 중심에 */}
      <img
        alt="St. Paul's Bay 코스 지도"
        src="/figma/ui/map-course.png"
        className="absolute -translate-x-1/2 -translate-y-1/2 max-w-none"
        style={{ left: "50%", top: sp(56.25, -45.5), width: s(955), height: s(739) }}
      />
      <p
        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center font-chakra"
        style={{ top: sp(87.5, -27.89), fontSize: s(20) }}
      >
        St. Paul&apos;s Bay, Malta
      </p>
      <BackNav onBack={onBack} />
      <NextNav onNext={onNext} />
    </UiScreen>
  );
}

/** 코스 브리핑 (32:803): 지도 + COURSE 01 정보 */
export function OverviewScreen({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  return (
    <UiScreen backdrop={<Backdrop />}>
      <Title lh="1.2">ST. PAUL’S BAY, MALTA</Title>
      <img
        alt="코스 지도"
        src="/figma/ui/map-overview.png"
        className="absolute -translate-x-1/2 -translate-y-1/2 max-w-none"
        style={{ left: sp(29.17, 21.67), top: sp(56.25, -23.5), width: s(833), height: s(644) }}
      />
      <div
        className="absolute flex flex-col items-start overflow-hidden"
        style={{ left: sp(58.33, 3.33), top: sp(25, 34.57), width: s(501.833), height: s(499.282), padding: s(27.218), gap: s(34.023) }}
      >
        <p className="whitespace-nowrap font-chakra font-semibold text-ui-cyan" style={{ fontSize: s(24) }}>
          COURSE 01
        </p>
        <div className="flex items-start whitespace-nowrap" style={{ gap: s(54.436) }}>
          <Spec label="LAP" value="7.35" unit="km" glow="#47e4fa" />
          <Spec label="CHECKPOINTS" value="5" unit="+ S/F" glow="#15d7fa" />
        </div>
        <div className="flex flex-col items-start" style={{ gap: s(12.758) }}>
          <p className="whitespace-nowrap font-chakra font-semibold text-ui-cyan" style={{ fontSize: s(24) }}>
            5 GATES
          </p>
          <div className="font-kr text-ui-text" style={{ fontSize: s(16), lineHeight: 1.2, width: s(457.604) }}>
            <p>세인트 폴스 섬에서 시작하여 종료하세요.</p>
            <p>밝게 빛나는 경주 라인을 따라가며 모든 게이트를 통과하세요.</p>
          </div>
        </div>
        {/* 수심 그래프 (Figma 32:962) */}
        <img alt="코스 수심 그래프" src="/figma/ui/depth-chart.png" className="max-w-none" style={{ width: s(453), height: s(139) }} />
      </div>
      <BackNav onBack={onBack} />
      <NextNav onNext={onNext} />
    </UiScreen>
  );
}

function Spec({ label, value, unit, glow }: { label: string; value: string; unit: string; glow: string }) {
  return (
    <div className="flex flex-col items-start">
      <p className="font-chakra font-semibold text-ui-sub" style={{ fontSize: s(16) }}>
        {label}
      </p>
      <div className="flex items-end" style={{ gap: s(8) }}>
        <p className="font-chakra font-semibold italic leading-[1.2] text-hud-white" style={{ fontSize: s(48), textShadow: `0 0 ${s(7.401)} ${glow}` }}>
          {value}
        </p>
        <p className="font-chakra text-ui-sub" style={{ fontSize: s(16), paddingBottom: s(10) }}>
          {unit}
        </p>
      </div>
    </div>
  );
}

const BRIEF = [
  { no: "01", title: "Follow the line", body: ["빛나는 안내등이 당신의 경로입니다.", "코스를 따라가며 중앙을 유지하세요."] },
  { no: "02", title: "Clear every gate", body: ["다섯 개의 체크포인트를", "순서대로 통과하세요."] },
  { no: "03", title: "Stay in Control", body: ["가장자리가 빨갛게 변하면 속도를 줄이고", "레이싱 라인으로 돌아가세요."] },
];

/** 조작 안내 (32:1042): 01·02·03 카드 */
export function BriefingScreen({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  return (
    <UiScreen backdrop={<Backdrop />}>
      <div className="absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center" style={{ top: sp(50, 10.12), gap: s(33.641) }}>
        {BRIEF.map((b) => (
          <div
            key={b.no}
            className="flex flex-col items-start"
            style={{
              width: s(390.239),
              gap: s(20.185),
              paddingTop: s(20.185),
              paddingBottom: s(26.913),
              paddingInline: s(26.913),
              borderRadius: s(16.821),
              border: `${s(0.841)} solid rgba(71,228,250,0)`,
              backgroundImage: "linear-gradient(180deg, rgba(16,31,40,0.19), rgba(57,110,142,0.19))",
            }}
          >
            <div className="flex flex-col items-start">
              <p className="whitespace-nowrap font-chakra font-semibold leading-[1.2] text-ui-cyan" style={{ fontSize: s(64), marginBottom: s(-6.728) }}>
                {b.no}
              </p>
              <p className="whitespace-nowrap font-chakra font-semibold leading-[1.2] text-ui-cyan" style={{ fontSize: s(24), paddingInline: s(3.364) }}>
                {b.title}
              </p>
            </div>
            <div className="whitespace-nowrap font-kr text-ui-text" style={{ fontSize: s(16), lineHeight: 1.4, paddingInline: s(3.364) }}>
              {b.body.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
      <BackNav onBack={onBack} />
      <NextNav onNext={onNext} />
    </UiScreen>
  );
}

/** 완주 (32:1066): 기록 + 하이라이트 */
export function CompleteScreen({
  time,
  checkpoints,
  total,
  distanceKm,
  topKmh,
  record,
  onRename,
  onNext,
}: {
  time: number;
  checkpoints: number;
  total: number;
  distanceKm: number;
  topKmh: number;
  record: RecordState;
  onRename: (name: string) => Promise<boolean>;
  onNext: () => void;
}) {
  return (
    <UiScreen backdrop={<Backdrop />}>
      <Title lh="1.2" top={272}>
        RACE COMPLETE
      </Title>
      <p
        className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-chakra font-semibold italic leading-[1.2] tabular-nums"
        style={{ top: sp(25, 128.1), fontSize: s(128) }}
      >
        {formatRaceTime(time, true)}
      </p>
      <p
        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center font-chakra"
        style={{ top: sp(50, 47.1), fontSize: s(20) }}
      >
        YOUR FINISH TIME
      </p>
      <div className="absolute left-1/2 flex -translate-x-1/2 items-start" style={{ top: sp(62.5, -3.9), gap: s(81.6) }}>
        <div className="flex flex-col items-start" style={{ gap: s(6.8) }}>
          <p className="font-chakra font-semibold leading-[1.2] text-[#a8bcc5]" style={{ fontSize: s(16) }}>
            CHECKPOINTS
          </p>
          <div className="flex items-end font-chakra font-semibold italic leading-[1.2] text-ui-cyan">
            <p style={{ fontSize: s(48) }}>{checkpoints}&nbsp;</p>
            <p className="flex items-center" style={{ fontSize: s(24), height: s(36) }}>
              /{total}
            </p>
          </div>
        </div>
        <Highlight label="DISTANCE" value={distanceKm.toFixed(1)} unit="km" />
        <Highlight label="TOP SPEED" value={topKmh.toFixed(1)} unit="km/h" />
      </div>
      <NextNav onNext={onNext} />
      {/* 기록 저장(순위·닉네임): Figma에 없는 요소라 같은 톤으로 하이라이트 아래에 둔다. 다음 탭 영역보다 위 */}
      <RecordPanel record={record} onRename={onRename} />
    </UiScreen>
  );
}

function Highlight({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="flex flex-col items-start whitespace-nowrap leading-[1.2]" style={{ gap: s(6.8) }}>
      <p className="font-chakra font-semibold text-[#a8bcc5]" style={{ fontSize: s(16) }}>
        {label}
      </p>
      <div className="flex items-baseline" style={{ gap: s(8.5) }}>
        <p className="font-chakra font-semibold italic tabular-nums" style={{ fontSize: s(48) }}>
          {value}
        </p>
        <p className="font-chakra text-[#a8bcc5]" style={{ fontSize: s(16) }}>
          {unit}
        </p>
      </div>
    </div>
  );
}

/** 종료 (32:1094): THANK YOU, PILOT. — 터치하거나 잠시 후 표지로 */
export function EndScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 15000);
    return () => window.clearTimeout(id);
  }, [onDone]);
  return (
    <UiScreen backdrop={<Backdrop guide="end" />} onClick={onDone}>
      <img
        alt=""
        src="/figma/ui/end-logo-mark.svg"
        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 max-w-none"
        style={{ top: sp(43.75, -30.59), width: s(101.89), height: s(152.161) }}
      />
      <p
        className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap bg-gradient-to-r from-white to-[#b0b9c3] bg-clip-text font-chakra font-semibold leading-[1.2] text-transparent"
        style={{ top: sp(56.25, -10.11), fontSize: s(56) }}
      >
        THANK YOU, PILOT.
      </p>
      <p
        className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-center font-chakra uppercase leading-[1.4]"
        style={{ top: sp(68.75, -55.11), fontSize: s(20) }}
      >
        To be human is to go beyond limits
      </p>
      <img
        alt="POSEIDON"
        src="/figma/ui/wordmark.svg"
        className="absolute left-1/2 -translate-x-1/2 max-w-none"
        style={{ top: sp(100, -50.2), width: s(98.575), height: s(10.2) }}
      />
    </UiScreen>
  );
}
