"use client";

/**
 * 사운드
 * - 배경 음악(public/audio/bgm.mp3, 원본 mdfactory_space_main_full.wav): HUD 체험 중에는 꺼지고,
 *   그 외 화면(표지·코스 소개·완주·종료)에서는 잔잔하게 흐른다. 전환은 페이드.
 * - 물살 효과음: Web Audio로 실시간 합성(파일 없음). 노이즈를 대역 필터로 걸러 "물을 가르는 소리"를 만들고,
 *   속도가 붙을수록 커지고 높아진다. 누르기 시작하는 순간 "쉭" 하는 가속음이 더해진다.
 *
 * iOS는 사용자 탭 이후에만 소리를 낼 수 있으므로, 첫 터치에서 unlock()을 호출한다.
 */

const BGM_SRC = "/audio/bgm.mp3";
const BGM_VOLUME = 0.32; // 잔잔하게

let bgm: HTMLAudioElement | null = null;
let bgmWanted = false;
let fadeId = 0;

let ctx: AudioContext | null = null;
let rushGain: GainNode | null = null;
let rushFilter: BiquadFilterNode | null = null;
let hissGain: GainNode | null = null;
let hissFilter: BiquadFilterNode | null = null;
let lastThrottle = false;

function ensureBgm() {
  if (bgm || typeof window === "undefined") return bgm;
  bgm = new Audio(BGM_SRC);
  bgm.loop = true;
  bgm.preload = "auto";
  bgm.volume = 0;
  return bgm;
}

function fadeBgm(to: number, ms: number) {
  const el = ensureBgm();
  if (!el) return;
  const id = ++fadeId;
  const from = el.volume;
  const t0 = performance.now();
  if (to > 0 && el.paused) el.play().catch(() => {});
  const tick = () => {
    if (id !== fadeId) return;
    const k = Math.min(1, (performance.now() - t0) / ms);
    el.volume = from + (to - from) * k;
    if (k < 1) requestAnimationFrame(tick);
    else if (to === 0) el.pause();
  };
  requestAnimationFrame(tick);
}

function makeNoiseBuffer(c: AudioContext) {
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  // 브라운 노이즈 계열(저역이 풍부한 물소리)
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buf;
}

function ensureCtx() {
  if (ctx || typeof window === "undefined") return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const noise = makeNoiseBuffer(ctx);

  // 물살(저·중역 굉음)
  const src1 = ctx.createBufferSource();
  src1.buffer = noise;
  src1.loop = true;
  rushFilter = ctx.createBiquadFilter();
  rushFilter.type = "bandpass";
  rushFilter.frequency.value = 400;
  rushFilter.Q.value = 0.7;
  rushGain = ctx.createGain();
  rushGain.gain.value = 0;
  src1.connect(rushFilter).connect(rushGain).connect(ctx.destination);
  src1.start();

  // 거품·물보라(고역 쉬익)
  const src2 = ctx.createBufferSource();
  src2.buffer = noise;
  src2.loop = true;
  src2.playbackRate.value = 1.7;
  hissFilter = ctx.createBiquadFilter();
  hissFilter.type = "highpass";
  hissFilter.frequency.value = 1800;
  hissGain = ctx.createGain();
  hissGain.gain.value = 0;
  src2.connect(hissFilter).connect(hissGain).connect(ctx.destination);
  src2.start();
  return ctx;
}

export const sound = {
  /** 사용자 탭 안에서 호출: 오디오 잠금 해제 */
  unlock() {
    const c = ensureCtx();
    if (c && c.state === "suspended") c.resume().catch(() => {});
    const el = ensureBgm();
    if (el && bgmWanted && el.paused) el.play().catch(() => {});
  },

  /** 배경 음악 on/off (페이드) */
  setBgm(on: boolean) {
    if (on === bgmWanted) return;
    bgmWanted = on;
    fadeBgm(on ? BGM_VOLUME : 0, on ? 1800 : 700);
  },

  /**
   * 물살 효과음 갱신 (매 프레임 호출 가능)
   * @param speed01 0~1 (표시 속도 / 최고 속도)
   * @param throttle 누르고 있는지
   */
  updateRush(speed01: number, throttle: boolean, active: boolean) {
    if (!ctx || !rushGain || !rushFilter || !hissGain || !hissFilter) return;
    const t = ctx.currentTime;
    const s = active ? speed01 : 0;
    rushGain.gain.setTargetAtTime(0.05 + s * 0.55 * (active ? 1 : 0), t, 0.12);
    if (!active) rushGain.gain.setTargetAtTime(0, t, 0.2);
    rushFilter.frequency.setTargetAtTime(220 + s * 900, t, 0.15);
    hissGain.gain.setTargetAtTime(active ? s * s * 0.22 : 0, t, 0.15);
    hissFilter.frequency.setTargetAtTime(1400 + s * 2200, t, 0.2);
    // 누르기 시작하는 순간 "쉭" 가속음
    if (active && throttle && !lastThrottle) {
      hissGain.gain.cancelScheduledValues(t);
      hissGain.gain.setValueAtTime(0.35, t);
      hissGain.gain.setTargetAtTime(s * s * 0.22, t + 0.05, 0.35);
    }
    lastThrottle = throttle;
  },
};
