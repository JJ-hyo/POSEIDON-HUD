/* eslint-disable @next/next/no-img-element */
import type { CSSProperties, ReactNode } from "react";

/**
 * Figma "iPad 12.9" — Cyber Brutalism v5 (auto layout)" (섹션 65:1942) 화면 공통 요소.
 * 화면 안 요소는 Figma px 그대로 쓰고 s()로 변환한다 (--s = 화면에 맞춘 Figma 1px 길이).
 * 1366×1024 프레임은 세로로 Header(96) → Body(남은 높이) → Action bar(104) → Footer(20) 순서.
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

/** 화면 전체(배경은 화면 끝까지 채움) + 가운데 1366×1024 디자인 프레임 (세로 auto layout) */
export function UiScreen({
  children,
  backdrop,
  onClick,
}: {
  children: ReactNode;
  backdrop?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-30 overflow-hidden bg-cb-bg leading-[normal] text-cb-text animate-[ui-fade-in_0.5s_ease-out]"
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
        className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col"
        style={{ width: s(UI_W), height: s(UI_H) }}
      >
        {children}
      </div>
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

/** Action bar (높이 104, 위 테두리): 왼쪽 내용 + 오른쪽 시안색 버튼(320×103) */
export function ActionBar({
  label,
  caption,
  onNext,
  children,
}: {
  label: string;
  caption?: string;
  onNext: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="relative flex w-full shrink-0 items-end border-t border-cb-line" style={{ height: s(104) }}>
      <div className="flex h-full min-w-0 flex-1 items-center" style={{ paddingLeft: s(64) }}>
        {children}
      </div>
      <button
        type="button"
        aria-label={label}
        className="flex shrink-0 cursor-pointer items-center justify-between bg-ui-cyan text-left font-chakra font-semibold text-cb-ink"
        style={{ width: s(320), height: s(103), paddingInline: s(28) }}
        onClick={(e) => {
          e.stopPropagation();
          onNext();
        }}
      >
        <span className="flex flex-col items-start" style={{ gap: s(4) }}>
          {caption && (
            <span className="whitespace-nowrap opacity-60" style={{ fontSize: s(12), letterSpacing: s(0.72) }}>
              {caption}
            </span>
          )}
          <span className="whitespace-nowrap" style={{ fontSize: s(32), letterSpacing: s(1.28) }}>
            {label}
          </span>
        </span>
        <img alt="" src="/figma/cb/icon-arrow-right.svg" className="block max-w-none" style={{ width: s(48), height: s(48) }} />
      </button>
    </div>
  );
}

/** Footer (높이 20): 양 끝 경고 줄무늬 + 위쪽 구분선 */
export function CbFooter() {
  return (
    <div className="relative flex w-full shrink-0 items-center bg-cb-bg" style={{ height: s(20) }}>
      <Hazard />
      <div className="h-full flex-1" />
      <Hazard />
      <div className="absolute left-0 top-0 w-full bg-cb-line" style={{ height: s(1) }} />
    </div>
  );
}

function Hazard() {
  return (
    <div className="relative shrink-0 overflow-hidden" style={{ width: s(320), height: s(20) }}>
      <img alt="" src="/figma/cb/stripes.svg" className="absolute left-0 top-0 block max-w-none" style={{ width: s(352), height: s(40) }} />
    </div>
  );
}

/** 칸 교차점 십자 표시 (44:1373) — 프레임 기준 절대 위치 */
export function Cross({ left, top }: { left: string; top: number }) {
  return (
    <img
      alt=""
      src="/figma/cb/cross.svg"
      className="pointer-events-none absolute block max-w-none"
      style={{ left, top: s(top), width: s(16), height: s(16) }}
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
      style={{ left: "50%", top: s(96), width: s(683), height: s(908) }}
      onClick={(e) => {
        e.stopPropagation();
        onNext();
      }}
    />
  );
}
