/* eslint-disable @next/next/no-img-element */
import type { CSSProperties, ReactNode } from "react";

/**
 * Figma "iPad 12.9" — Cyber Brutalism v5 (auto layout)" (섹션 65:1942) 화면 공통 요소.
 * 화면 안 요소는 Figma px 그대로 쓰고 s()로 변환한다 (--s = 화면에 맞춘 Figma 1px 길이).
 * 틀은 Figma auto layout처럼 화면 전체를 채운다: 세로로 Header(96) → Body(남은 높이) → Action bar(104) → Footer(20),
 * 가로는 화면 끝까지. 그래서 iPad 크기·비율(12.9" 4:3, 11"·Air 약 1.43:1, Safari 주소창 유무)이 달라도 잘리거나 비지 않는다.
 */
export const UI_W = 1366;
export const UI_H = 1024;
export const s = (px: number) => `calc(var(--s) * ${px})`;
export const sp = (percent: number, px: number) => `calc(${percent}% + var(--s) * ${px})`;

const ROOT_STYLE = { "--s": `min(100vw / ${UI_W}, 100dvh / ${UI_H})` } as CSSProperties;
/** 배경 그림은 화면을 꽉 채우는(cover) 배율로 따로 깐다 (화면 비율이 4:3이 아닐 때 빈 곳 방지) */
const BACKDROP_STYLE = {
  "--s": `max(100vw / ${UI_W}, 100dvh / ${UI_H})`,
  width: `calc(var(--s) * ${UI_W})`,
  height: `calc(var(--s) * ${UI_H})`,
} as CSSProperties;

/** 화면 전체(배경은 화면 끝까지 채움) + 화면 크기에 맞춰 늘어나는 세로 auto layout 틀 */
export function UiScreen({
  children,
  backdrop,
  onClick,
  enter = "fade",
}: {
  children: ReactNode;
  backdrop?: ReactNode;
  onClick?: () => void;
  /** 등장 효과. boot = 시안 사선 와이프가 훑고 지나간 뒤 스캔라인이 위→아래로 화면을 켠다 (YOU READY?) */
  enter?: "fade" | "boot";
}) {
  const boot = enter === "boot";
  return (
    <div
      className={`absolute inset-0 z-30 overflow-hidden bg-cb-bg leading-[normal] text-cb-text ${
        boot ? "" : "animate-[ui-fade-in_0.5s_ease-out]"
      }`}
      style={ROOT_STYLE}
      onClick={onClick}
      data-no-drag
    >
      {backdrop && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={BACKDROP_STYLE}>
          {backdrop}
        </div>
      )}
      <div
        className={`absolute inset-0 flex flex-col ${boot ? "cb-fx-scan-reveal" : ""}`}
      >
        {children}
      </div>
      {boot && <BootFx />}
    </div>
  );
}

/** 화면 전환 효과: 사선 와이프(NEXT 버튼과 같은 사선) → 스캔라인. 터치를 막지 않는다 */
function BootFx() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
      {/* 사선 띠 두 줄: 굵은 시안 + 뒤따르는 얇은 띠 */}
      <div
        className="absolute inset-y-0 left-0 w-[70vw] cb-fx-slash"
        style={{
          background: "linear-gradient(90deg, #77e9ff, #47e4fa)",
          clipPath: "polygon(30% 0, 100% 0, 70% 100%, 0 100%)",
        }}
      />
      <div
        className="absolute inset-y-0 left-0 w-[40vw] cb-fx-slash-2 opacity-50"
        style={{ background: "#47e4fa", clipPath: "polygon(52% 0, 62% 0, 10% 100%, 0 100%)" }}
      />
      {/* 스캔라인: 화면이 켜지는 경계를 따라 내려간다 */}
      <div
        className="absolute inset-x-0 top-0 cb-fx-scan-line"
        style={{ height: 2, background: "#47e4fa", boxShadow: "0 0 12px 3px rgba(71,228,250,0.7)" }}
      />
    </div>
  );
}

/** 표지 배경 (65:1944 동굴 사진 + 65:1945 가이드 라인 + 65:1968 로고 + 65:1969 아래쪽 블러 띠) */
export function CoverBackdrop() {
  return (
    <>
      <div className="absolute" style={{ left: s(-247.13), top: s(-201.96), width: s(1840.356), height: s(1238.683) }}>
        <img alt="" src="/figma/ui/bg-cave.png" className="absolute inset-0 size-full max-w-none object-cover" />
      </div>
      <div className="absolute -translate-x-1/2" style={{ left: sp(45.83, 27.05), top: 0, width: s(2041.363), height: s(1024) }}>
        <img alt="" src="/figma/cb/cover-guide.svg" className="absolute inset-0 block size-full max-w-none" />
      </div>
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: sp(54.17, -41.09), top: sp(50, -68.37), width: s(185.255), height: s(276.656) }}
      >
        <img alt="" src="/figma/cb/cover-logo.svg" className="absolute inset-0 block size-full max-w-none" />
      </div>
      {/* Figma: 흰색 + darken + 배경 블러 → 아래쪽 배경만 흐려진다. 위 가장자리는 마스크로 부드럽게 */}
      <div
        className="absolute"
        style={{
          left: s(-226.27),
          top: s(394.43),
          width: s(1819.496),
          height: s(629.57),
          backdropFilter: `blur(${s(13.037)})`,
          WebkitBackdropFilter: `blur(${s(13.037)})`,
          maskImage: "linear-gradient(180deg, transparent 0%, #000 22%)",
          WebkitMaskImage: "linear-gradient(180deg, transparent 0%, #000 22%)",
        }}
      />
    </>
  );
}

/** 완주·종료 화면 배경 (65:2216 / 65:2251 사진 + 어둠 오버레이) */
export function PhotoBackdrop({ overlay }: { overlay: string }) {
  return (
    <>
      <img alt="" src="/figma/cb/end-bg.png" className="absolute inset-0 size-full max-w-none object-cover" />
      <div className="absolute inset-0" style={{ backgroundImage: overlay }} />
    </>
  );
}

/** CB / Header (38:706): 높이 96, 왼쪽에 뒤로 가기. onBack이 없으면 빈 머리글만 */
export function CbHeader({ onBack }: { onBack?: () => void }) {
  return (
    <div className="relative flex w-full shrink-0 items-center" style={{ height: s(96), paddingLeft: s(52) }}>
      {onBack && (
        <button
          type="button"
          aria-label="이전"
          className="flex cursor-pointer items-center justify-center"
          style={{ width: s(56), height: s(56) }}
          onClick={(e) => {
            e.stopPropagation();
            onBack();
          }}
        >
          <img alt="" src="/figma/cb/icon-back.svg" className="block max-w-none" style={{ width: s(32), height: s(32) }} />
        </button>
      )}
    </div>
  );
}

/**
 * Action bar (높이 104, 위 테두리): 왼쪽 내용 + 오른쪽 시안색 버튼(320×103).
 * 버튼은 Figma 84:1858처럼 왼쪽이 사선으로 잘린 그라데이션(배경이 왼쪽으로 59px 더 나옴). 종료 화면은 직사각형(flat).
 */
export function ActionBar({
  label,
  caption,
  onNext,
  flat,
  children,
}: {
  label: string;
  caption?: string;
  onNext: () => void;
  flat?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="relative flex w-full shrink-0 items-end border-t border-cb-line" style={{ height: s(104) }}>
      <div className="flex h-full min-w-0 flex-1 items-center" style={{ paddingLeft: s(64), paddingRight: flat ? s(24) : s(83) }}>
        {children}
      </div>
      <button
        type="button"
        aria-label={label}
        className={`relative flex shrink-0 cursor-pointer items-center justify-between text-left font-chakra font-semibold text-cb-ink ${
          flat ? "bg-ui-cyan" : ""
        }`}
        style={{ width: s(320), height: s(103), paddingLeft: flat ? s(28) : s(54), paddingRight: s(28) }}
        onClick={(e) => {
          e.stopPropagation();
          onNext();
        }}
      >
        {!flat && (
          <img
            alt=""
            src="/figma/cb/next-bg.svg"
            className="pointer-events-none absolute top-0 block max-w-none"
            style={{ left: s(-59), width: s(379), height: s(103) }}
          />
        )}
        <span className="relative flex flex-col items-start" style={{ gap: s(4) }}>
          {caption && (
            <span className="whitespace-nowrap opacity-60" style={{ fontSize: s(12), letterSpacing: s(0.72) }}>
              {caption}
            </span>
          )}
          <span className="whitespace-nowrap" style={{ fontSize: s(32), letterSpacing: s(1.28) }}>
            {label}
          </span>
        </span>
        <img alt="" src="/figma/cb/icon-arrow-right.svg" className="relative block max-w-none" style={{ width: s(48), height: s(48) }} />
      </button>
    </div>
  );
}

/** Footer (84:1692, 높이 20): 양 끝 경고 줄무늬. 바깥쪽은 선명하고 안쪽으로 갈수록 흐려진다 */
export function CbFooter() {
  return (
    <div className="relative flex w-full shrink-0 items-center bg-cb-bg" style={{ height: s(20) }}>
      <Hazard mirrored />
      <div className="h-full flex-1" />
      <Hazard />
    </div>
  );
}

/** 오른쪽 기준 줄무늬 (선명한 쪽이 오른쪽 끝). mirrored면 좌우 반전해 왼쪽 끝에 둔다 */
function Hazard({ mirrored }: { mirrored?: boolean }) {
  const stripes = (
    <img alt="" src="/figma/cb/stripes.svg" className="absolute left-0 top-0 block max-w-none" style={{ width: s(352), height: s(40) }} />
  );
  return (
    <div
      className="relative shrink-0 overflow-hidden"
      style={{ width: s(320), height: s(20), transform: mirrored ? "scaleX(-1)" : undefined }}
    >
      {/* 흐린 줄무늬: 가운데쪽에서 점점 사라짐 */}
      <div
        className="absolute inset-0"
        style={{
          filter: `blur(${s(5)})`,
          maskImage: "linear-gradient(90deg, transparent 0%, #000 45%, #000 100%)",
          WebkitMaskImage: "linear-gradient(90deg, transparent 0%, #000 45%, #000 100%)",
        }}
      >
        {stripes}
      </div>
      {/* 선명한 줄무늬: 바깥쪽 절반 */}
      <div
        className="absolute inset-0"
        style={{
          maskImage: "linear-gradient(90deg, transparent 40%, #000 70%)",
          WebkitMaskImage: "linear-gradient(90deg, transparent 40%, #000 70%)",
        }}
      >
        {stripes}
      </div>
    </div>
  );
}

/** 칸 교차점 십자 표시 (44:1373) — 프레임 기준 절대 위치 */
export function Cross({ left, top, bottom }: { left: string; top?: number; bottom?: number }) {
  return (
    <img
      alt=""
      src="/figma/cb/cross.svg"
      className="pointer-events-none absolute block max-w-none"
      style={{ left, top: top === undefined ? undefined : s(top), bottom: bottom === undefined ? undefined : s(bottom), width: s(16), height: s(16) }}
    />
  );
}

/** 오른쪽 절반 탭 영역 (Tap zone / Next): 헤더 아래부터 푸터 위까지 */
export function NextTapZone({ onNext }: { onNext: () => void }) {
  return (
    <button
      type="button"
      aria-label="다음"
      tabIndex={-1}
      className="absolute cursor-pointer bg-transparent"
      style={{ left: "50%", right: 0, top: s(96), bottom: s(20) }}
      onClick={(e) => {
        e.stopPropagation();
        onNext();
      }}
    />
  );
}
