import { raceConfig } from "@/lib/data";
import { wrapDeg } from "@/lib/orientation/viewStore";
import type { HudElementId, HudFrame, LeaderboardEntry, TurnType } from "@/types/race";
import type { ViewOrientation } from "@/types/view";
import { obstacleField } from "./obstacles";
import {
  FINISH_INDEX,
  LAP_LENGTH,
  gateNumber,
  isGate,
  nearestOnCourse,
  nextGateIndex,
  TOTAL_CHECKPOINTS,
  coursePoints,
  cumulative,
  pointAtDistance,
  progressOf,
  seabedHeight,
  type Vec3,
} from "./course";

/**
 * 레이스 시뮬레이션 (플레이어가 직접 조종).
 * - 진행 방향은 시야 방향(view yaw/pitch)을 회전 속도 제한을 두고 따라간다.
 * - 스로틀: 화면(마우스 왼쪽)을 누르고 있는 동안 가속, 떼면 감속해 정지.
 *   표시 속도는 최대 maxSpeedKmh(82)지만, 실제 월드 이동은 speedFeel배 빨라 질주하는 체감을 준다.
 * - 게이트는 링이 놓인 면(진행 방향에 수직인 평면)을 지나가면 통과 — 링 안이 아니어도 된다. 보조점(gate:false)은 경로를 따라가면 자동 통과.
 * React state 밖의 모듈 상태이며, 메인 rAF 루프가 step()을 호출한다.
 */

const DEG = Math.PI / 180;
const MS_TO_KMH = 3.6;
const SURFACE_LIMIT = -1.2;
const SEABED_CLEARANCE = 1.5;
const EMPHASIS_SEC = 4;
/** 협곡 통로 반폭(m)과 통로 중심선 위로 올라갈 수 있는 높이(m). 이 밖으로는 나갈 수 없다 */
const CORRIDOR_HALF_WIDTH = 12;
const CORRIDOR_CEILING = 11;
/** 기체 충돌 반경(m) */
const HULL_RADIUS = 1.4;

interface Opponent {
  name: string;
  speed: number; // m/s
  startOffset: number;
  lateral: number;
  pos: Vec3;
  progress: number;
}

const state = {
  pos: { x: 0, y: coursePoints[0].y, z: 0 } as Vec3,
  yaw: 0,
  pitch: 0,
  speed: 0,
  elapsed: 0,
  target: 1, // 다음 경로 노드 index (게이트 또는 보조점)
  running: false,
  finished: false,
  finishTime: 0,
  throttle: false,
  displayKmh: 0, // HUD 표시 속도
  topKmh: 0,
  traveled: 0, // 월드 이동 거리(m)
  o2: 98,
  heart: 92,
  battery: 92,
  temp: 36.5,
  yawRate: 0,
  verticalSpeed: 0,
  rockProximity: Infinity,
  bump: 0, // 충돌 직후 경고 강도 (0~1, 감쇠)
  lastRank: 3,
  turn: "straight" as TurnType, // HUD Next Turn 화살표 (앞쪽 경로 기준, 흔들림 방지용으로 이전 값 유지)
  lastO2Step: 98,
  idleSec: 0, // 스로틀을 누르지 않은 연속 시간(초)
  lastGateAt: 0, // 마지막으로 게이트를 지난 시각(elapsed, 초)
  emphasisUntil: {} as Partial<Record<HudElementId, number>>,
  opponents: [] as Opponent[],
};

/**
 * 실제 체험 기록(DB)에서 고른 상대. 비어 있으면 race.json의 가상 상대를 쓴다.
 * 기록의 완주 시간으로 일정한 속도를 내며 출발선에서 함께 출발한다.
 */
/** 미조작 허용 시간(초). 넘으면 산소가 IDLE_O2_DRAIN(%/초)씩 더 줄어 약 30초 뒤 0%가 된다 */
const IDLE_GRACE_SEC = 15;
/** 결승선은 이만큼(m) 앞에서 통과로 친다 (F 링이 화면을 채울 때) */
const FINISH_EARLY_M = 14;
const IDLE_O2_DRAIN = 3;

let recordOpponents: { name: string; lapTime: number }[] = [];
/** DB 1위 기록 (없으면 race.json의 bestTime) */
let recordBest: number | null = null;

function makeOpponents(): Opponent[] {
  if (recordOpponents.length > 0) {
    return recordOpponents.map((o, i) => {
      const lateral = raceConfig.opponents[i % raceConfig.opponents.length]?.lateral ?? 0;
      return {
        name: o.name,
        speed: LAP_LENGTH / o.lapTime,
        startOffset: 0,
        lateral,
        pos: pointAtDistance(0, lateral),
        progress: 0,
      };
    });
  }
  return raceConfig.opponents.map((o) => ({
    name: o.name,
    speed: LAP_LENGTH / o.lapTime,
    startOffset: o.startOffset,
    lateral: o.lateral,
    pos: pointAtDistance(o.startOffset, o.lateral),
    progress: o.startOffset,
  }));
}

/** 순위표(빠른 순)에서 상대 4명을 고른다: 1위 + 나머지는 고르게 퍼지게 (다양한 실력대와 겨룸) */
function emphasize(id: HudElementId) {
  state.emphasisUntil[id] = state.elapsed + EMPHASIS_SEC;
}

export const race = {
  get pos(): Readonly<Vec3> {
    return state.pos;
  },
  get target() {
    return state.target;
  },
  /** 산소나 배터리가 0% → 체험 종료(표지로) */
  get depleted() {
    return state.o2 <= 0 || state.battery <= 0;
  },
  get finished() {
    return state.finished;
  },
  /** 출발 또는 마지막 게이트 통과 뒤 다음 게이트를 못 지난 시간(초). 오래되면 HUD에 안내를 띄운다 */
  get sinceGateSec() {
    return state.running && !state.finished ? state.elapsed - state.lastGateAt : 0;
  },
  get finishTime() {
    return state.finishTime;
  },
  get elapsed() {
    return state.elapsed;
  },
  get opponents(): readonly Readonly<Opponent>[] {
    return state.opponents;
  },
  get speed() {
    return state.speed;
  },
  /** 기체 진행 방향 yaw(°). 정면 주행 영상 배경을 이 방향에 맞춘다 */
  get heading() {
    return state.yaw;
  },

  /**
   * 레이스 중 우하단 경쟁 순위의 상대를 실제 체험 기록으로 정한다. 다음 reset()부터 적용.
   * records는 서버가 전체 순위에서 고르게 뽑은 중간 순위대 기록(/api/records?spread=4)이라
   * 체험자 위아래로 상대가 섞인다. bestTime은 HUD의 BEST TIME(DB 1위). 빈 배열이면 race.json의 가상 상대.
   */
  setRecordOpponents(records: { name: string; time: number }[], bestTime: number | null = null) {
    const valid = records.filter((r) => Number.isFinite(r.time) && r.time > 0);
    recordOpponents = valid.map((r) => ({ name: r.name, lapTime: r.time }));
    recordBest = bestTime && bestTime > 0 ? bestTime : valid.length > 0 ? Math.min(...valid.map((r) => r.time)) : null;
  },

  reset() {
    state.pos = { x: 0, y: coursePoints[0].y, z: 0 };
    state.yaw = 0;
    state.pitch = 0;
    state.speed = 0;
    state.displayKmh = 0;
    state.topKmh = 0;
    state.traveled = 0;
    state.elapsed = 0;
    state.target = 1;
    state.running = false;
    state.finished = false;
    state.finishTime = 0;
    state.o2 = 98;
    state.heart = 92;
    state.battery = 92;
    state.temp = 36.5;
    state.lastRank = 3;
    state.turn = "straight";
    state.lastO2Step = 98;
    state.idleSec = 0;
    state.lastGateAt = 0;
    state.rockProximity = Infinity;
    state.bump = 0;
    state.emphasisUntil = {};
    state.opponents = makeOpponents();
    state.lastRank = rankOf(leaderboard());
  },
  start() {
    state.running = true;
  },
  /** 일시정지(더블 탭 메뉴). 다시 start()로 이어서 */
  pause() {
    state.running = false;
    state.throttle = false;
  },
  /** 누르고 있는 동안 true (가속), 떼면 false (감속·정지) */
  setThrottle(on: boolean) {
    state.throttle = on;
  },
  get throttle() {
    return state.throttle;
  },
  /** 표시 속도(km/h) */
  get displayKmh() {
    return state.displayKmh;
  },
  /** 결과 화면용 통계 */
  get stats() {
    return {
      gatesPassed: gatesPassed(),
      topKmh: state.topKmh,
      // 월드 이동 거리를 실제 코스(7.35km) 비율로 환산
      distanceKm: (state.traveled / LAP_LENGTH) * 7.35,
    };
  },

  /** 디버그: 체크포인트 index 바로 앞(back m)으로 순간이동해 그쪽을 바라보게 한다 */
  debugWarp(index: number, back = 30): { yaw: number; pitch: number } {
    const i = Math.max(1, Math.min(FINISH_INDEX, index));
    const a = coursePoints[i - 1];
    const b = coursePoints[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1;
    const k = Math.max(0, 1 - back / len);
    state.pos = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
    state.target = i;
    const yaw = (Math.atan2(b.x - a.x, -(b.z - a.z)) * 180) / Math.PI;
    state.yaw = yaw;
    return { yaw, pitch: 0 };
  },

  /** 디버그: 자동 조종. 다음 체크포인트를 향하도록 시야 목표를 돌려준다 */
  autopilotTarget(): { yaw: number; pitch: number } {
    const t = coursePoints[state.target];
    const dx = t.x - state.pos.x;
    const dy = t.y - state.pos.y;
    const dz = t.z - state.pos.z;
    return {
      yaw: (Math.atan2(dx, -dz) * 180) / Math.PI,
      pitch: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI,
    };
  },

  step(dt: number, view: Readonly<ViewOrientation>) {
    if (!state.running || state.finished) return;
    const c = raceConfig;
    state.elapsed += dt;

    // 1) 진행 방향: 시야 방향을 회전 속도 제한을 두고 따라감
    const yawDiff = wrapDeg(view.yaw - state.yaw);
    const maxTurn = c.turnRateDeg * dt;
    const yawStep = Math.max(-maxTurn, Math.min(maxTurn, yawDiff));
    state.yaw = wrapDeg(state.yaw + yawStep);
    state.yawRate = yawStep / dt;
    const targetPitch = Math.max(-c.maxPitchDeg, Math.min(c.maxPitchDeg, view.pitch));
    const maxPitch = c.pitchRateDeg * dt;
    state.pitch += Math.max(-maxPitch, Math.min(maxPitch, targetPitch - state.pitch));

    // 2) 스로틀: 누르는 동안 표시 속도가 최대까지 점점 올라가고(저속일수록 빠르게), 떼면 줄어 정지
    if (state.throttle) {
      const room = 1 - state.displayKmh / c.maxSpeedKmh;
      state.displayKmh = Math.min(c.maxSpeedKmh, state.displayKmh + c.throttleAccelKmh * (0.45 + room) * dt);
    } else {
      state.displayKmh = Math.max(0, state.displayKmh - c.releaseDecelKmh * dt);
    }
    // 급회전 중엔 살짝 감속
    state.displayKmh *= 1 - Math.min(Math.abs(yawDiff) / 90, 0.12) * dt * 2;
    state.topKmh = Math.max(state.topKmh, state.displayKmh);
    // 실제 월드 이동 속도(m/s) = 표시 속도 × 체감 배율
    state.speed = (state.displayKmh / MS_TO_KMH) * c.speedFeel;

    // 3) 이동 + 수면/해저 제한
    const cy = Math.cos(state.yaw * DEG);
    const sy = Math.sin(state.yaw * DEG);
    const cp = Math.cos(state.pitch * DEG);
    const sp = Math.sin(state.pitch * DEG);
    const prevY = state.pos.y;
    state.pos.x += sy * cp * state.speed * dt;
    state.pos.z += -cy * cp * state.speed * dt;
    state.pos.y += sp * state.speed * dt;
    state.traveled += state.speed * dt;
    // 협곡 통로 밖으로 못 나가게: 중심선에서 반폭 이상 벗어나면 되돌린다
    const near = nearestOnCourse(state.pos.x, state.pos.z);
    let scraped = false;
    if (near.dist > CORRIDOR_HALF_WIDTH) {
      const k = CORRIDOR_HALF_WIDTH / near.dist;
      state.pos.x = near.x + (state.pos.x - near.x) * k;
      state.pos.z = near.z + (state.pos.z - near.z) * k;
      scraped = true; // 협곡 벽에 닿음
    }
    const ceiling = Math.min(SURFACE_LIMIT, near.y + CORRIDOR_CEILING);
    // 바위 충돌: 밀어내고 감속
    const col = obstacleField.resolve(state.pos, HULL_RADIUS);
    state.rockProximity = col.nearest;
    const floor = seabedHeight(state.pos.x, state.pos.z) + SEABED_CLEARANCE;
    if (state.pos.y < floor - 0.05 || state.pos.y > ceiling + 0.05) scraped = true; // 바닥/천장에 닿음
    state.pos.y = Math.min(ceiling, Math.max(floor, state.pos.y));
    // 부딪히면 감속 + 빨간 경고
    if (col.hit || scraped) {
      state.displayKmh *= col.hit ? 0.8 : 0.97;
      state.bump = 1;
    }
    state.bump = Math.max(0, state.bump - dt * 1.1);
    state.verticalSpeed = (state.pos.y - prevY) / dt;

    // 4) 게이트 통과(링이 놓인 면을 지나가면 — 링 안이 아니어도 됨) / 보조점 통과(경로를 따라 지나가면)
    const t = coursePoints[state.target];
    const dist = Math.hypot(t.x - state.pos.x, t.y - state.pos.y, t.z - state.pos.z);
    if (isGate[state.target]) {
      // 들어오는 구간 방향(수평)에 수직인 평면. 게이트 위치를 넘어서면(ahead ≥ 0) 통과.
      // 결승선(F) 링은 사라지지 않고 끝까지 보이므로, 아주 가까이서 링이 화면 밖으로 밀려나는 게 보이기 전
      // (링이 화면을 거의 채우는 FINISH_EARLY_M 앞)에서 완주로 친다
      const prev = coursePoints[state.target - 1];
      const hx = t.x - prev.x;
      const hz = t.z - prev.z;
      const ahead = ((state.pos.x - t.x) * hx + (state.pos.z - t.z) * hz) / (Math.hypot(hx, hz) || 1);
      if (ahead >= (state.target >= FINISH_INDEX ? -FINISH_EARLY_M : 0)) {
        state.lastGateAt = state.elapsed;
        if (state.target >= FINISH_INDEX) {
          state.finished = true;
          state.finishTime = state.elapsed;
        } else {
          state.target++;
          emphasize("lapTime");
        }
      }
    } else if (dist < 30 || progressOf(state.pos, state.target) >= cumulative[state.target] - 3) {
      // 보조점: 가까이 가거나, 들어오는 구간의 끝(보조점)까지 진행하면 통과
      state.target++;
    }

    // 5) 상대 파일럿
    for (const o of state.opponents) {
      o.progress = o.startOffset + o.speed * state.elapsed;
      o.pos = pointAtDistance(o.progress, o.lateral);
    }

    // 6) 바이탈
    const boost = state.displayKmh / c.maxSpeedKmh;
    // 미조작(스로틀 안 누름)이 IDLE_GRACE_SEC 넘게 이어지면 산소가 빠르게 줄어 0%가 되면 표지로 돌아간다 (시연 중 방치 방지)
    state.idleSec = state.throttle ? 0 : state.idleSec + dt;
    const idleDrain = state.idleSec > IDLE_GRACE_SEC ? IDLE_O2_DRAIN : 0;
    state.o2 = Math.max(0, state.o2 - dt * (0.22 + -state.pos.y * 0.006 + boost * 0.15 + idleDrain));
    state.heart += ((92 + state.speed * 0.9 + boost * 14) - state.heart) * Math.min(1, dt * 0.8);
    state.battery = Math.max(0, state.battery - dt * (0.1 + boost * 0.25));
    state.temp += ((36.5 + boost * 0.3) - state.temp) * Math.min(1, dt * 0.2);

    // 7) 자동 강조 (시선 감지 대체)
    const o2Step = Math.floor(state.o2 / 5) * 5;
    if (o2Step < state.lastO2Step && state.o2 < 90) emphasize("o2");
    state.lastO2Step = o2Step;
    if (Math.abs(state.verticalSpeed) > 2.5) emphasize("depth");
    const rank = rankOf(leaderboard());
    if (rank !== state.lastRank) emphasize("position");
    state.lastRank = rank;
  },

  /** 플레이어 기준 가장 가까운 후방 상대 (후방 접근 핀용) */
  rearOpponent(maxDistance = 25): { pos: Vec3; distance: number } | null {
    const playerProgress = progressOf(state.pos, state.target);
    let best: { pos: Vec3; distance: number } | null = null;
    for (const o of state.opponents) {
      if (o.progress >= playerProgress) continue;
      const d = Math.hypot(o.pos.x - state.pos.x, o.pos.y - state.pos.y, o.pos.z - state.pos.z);
      if (d < maxDistance && (!best || d < best.distance)) best = { pos: o.pos, distance: d };
    }
    return best;
  },

  hudFrame(roll: number): HudFrame {
    const c = raceConfig;
    const gi = nextGateIndex(state.target);
    const t = coursePoints[gi];
    const nextDist = Math.hypot(t.x - state.pos.x, t.y - state.pos.y, t.z - state.pos.z);
    const bearing = wrapDeg((Math.atan2(t.x - state.pos.x, -(t.z - state.pos.z)) * 180) / Math.PI - state.yaw);
    const board = leaderboard();

    const clearance = state.pos.y - seabedHeight(state.pos.x, state.pos.z);
    let collision = Math.max(0, Math.min(1, (5 - clearance) / 3.5));
    // 바위 근접(4m 이내) 또는 방금 부딪힘
    collision = Math.max(collision, Math.max(0, Math.min(1, (4 - state.rockProximity) / 4)), state.bump);
    for (const o of state.opponents) {
      const d = Math.hypot(o.pos.x - state.pos.x, o.pos.y - state.pos.y, o.pos.z - state.pos.z);
      collision = Math.max(collision, Math.max(0, Math.min(1, (4.5 - d) / 3.5)));
    }
    if (!state.running || state.finished || state.elapsed < 2.5) collision = 0;

    const autoEmphasis = (Object.keys(state.emphasisUntil) as HudElementId[]).filter(
      (id) => (state.emphasisUntil[id] ?? 0) > state.elapsed,
    );

    return {
      speedKmh: state.displayKmh,
      depth: -state.pos.y,
      o2: state.o2,
      vital: { battery: state.battery, heart: state.heart, temp: state.temp },
      lap: 1,
      totalLaps: 1,
      checkpoint: gatesPassed(),
      totalCheckpoints: TOTAL_CHECKPOINTS, // 결승선 제외 (링 숫자는 WorldLayer가 F 포함 6으로 표시)
      nextTurn: { distance: nextDist, type: nextTurnType() },
      lapTime: state.finished ? state.finishTime : state.elapsed,
      bestTime: recordBest ?? c.bestTime,
      leaderboard: board,
      collisionLevel: collision,
      autoEmphasis,
      angleShift: Math.abs(roll) > 15 || Math.abs(state.yawRate) > 45,
      guideBearing: bearing,
    };
  },
};

function leaderboard(): LeaderboardEntry[] {
  const playerProgress = progressOf(state.pos, state.target);
  const refSpeed = (raceConfig.maxSpeedKmh / MS_TO_KMH) * raceConfig.speedFeel * 0.8;
  const rows: (LeaderboardEntry & { progress: number })[] = state.opponents.map((o) => ({
    name: o.name,
    progress: o.progress,
    gap: -(o.progress - playerProgress) / refSpeed,
  }));
  rows.push({ name: "YOU", progress: playerProgress, gap: 0, isPlayer: true });
  rows.sort((a, b) => b.progress - a.progress);
  return rows.map(({ name, gap, isPlayer }) => ({ name, gap, isPlayer }));
}

/**
 * Next Turn 화살표: 코스 중심선의 TURN_LOOKAHEAD m 앞 구간 방향이 지금 진행 방향과 얼마나 다른지로 정한다.
 * 구불구불한 코스에서 곧 어느 쪽으로 틀어야 하는지 미리 보여 준다. 경계에서 깜빡이지 않게 켤 때/끌 때 기준을 다르게 둔다.
 */
const TURN_LOOKAHEAD = 100;
const TURN_ON_DEG = 6;
const TURN_OFF_DEG = 3;
function nextTurnType(): TurnType {
  const p = progressOf(state.pos, state.target) + TURN_LOOKAHEAD;
  const a = pointAtDistance(p - 15);
  const b = pointAtDistance(p + 15);
  const bearing = wrapDeg((Math.atan2(b.x - a.x, -(b.z - a.z)) * 180) / Math.PI - state.yaw);
  const turning = state.turn !== "straight";
  const limit = turning ? TURN_OFF_DEG : TURN_ON_DEG;
  if (Math.abs(bearing) < limit) state.turn = "straight";
  else if (!turning || Math.sign(bearing) !== (state.turn === "right" ? 1 : -1)) state.turn = bearing > 0 ? "right" : "left";
  return state.turn;
}

/** 지금까지 통과한 게이트(링) 수 (결승선 제외) */
function gatesPassed(): number {
  if (state.finished) return TOTAL_CHECKPOINTS;
  return Math.min(TOTAL_CHECKPOINTS, gateNumber(nextGateIndex(state.target)) - 1);
}

function rankOf(board: LeaderboardEntry[]) {
  return board.findIndex((e) => e.isPlayer) + 1;
}

race.reset();
