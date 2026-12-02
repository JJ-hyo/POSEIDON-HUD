/** 초 → "1:36.53" (padMinutes면 "01:36.53") */
export function formatRaceTime(seconds: number, padMinutes = false): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  const mm = padMinutes ? String(m).padStart(2, "0") : String(m);
  return `${mm}:${s.toFixed(2).padStart(5, "0")}`;
}

export function formatGap(gap: number): string {
  return gap > 0 ? `+${gap.toFixed(2)}` : gap.toFixed(2);
}

/**
 * Figma 프레임(940.8 × 529.2) 기준 px → 화면 길이.
 * --u(= Figma 1px의 실제 길이)는 PoseidonApp 루트에서 화면 크기에 맞춰 설정한다.
 */
export const DESIGN_W = 940.8;
export const DESIGN_H = 529.2;
export const u = (px: number) => `calc(var(--u) * ${px})`;
/** 퍼센트 + Figma px 오프셋 (Figma의 calc(80% + 15.68px) 형태) */
export const pu = (percent: number, px: number) => `calc(${percent}% + var(--u) * ${px})`;
