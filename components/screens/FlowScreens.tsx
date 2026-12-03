/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { formatRaceTime } from "@/lib/format";
import { fetchTopRecords, type TopRecords } from "@/lib/records";
import { ActionBar, CbFooter, CbHeader, CoverBackdrop, Cross, NextTapZone, PhotoBackdrop, s, UI_W, UiScreen } from "./UiKit";
import RecordPanel, { type RecordState } from "./RecordPanel";
import RouteFlow from "./RouteFlow";

/**
 * Figma "iPad 12.9" — Cyber Brutalism v5 (auto layout)" 화면들 (섹션 65:1942)
 *   01 표지 → 02 코스(YOUR RACE COURSE) → 04 조작 안내(YOU READY?) → [HUD + 3·2·1] → 05 완주 → 06 종료
 * 코스 지도는 Figma 디더링 셰이더(WebGPU + HTML-in-Canvas, iPad Safari 미지원)가 들어 있어
 * Figma에서 내보낸 이미지로 쓴다 (public/figma/cb/course-map.png).
 */

/** 01 · Start (65:1943): 화면 아무 곳이나 터치하면 시작 */
export function CoverScreen({ onStart }: { onStart: () => void }) {
  return (
    <UiScreen backdrop={<CoverBackdrop />} onClick={onStart}>
      <div
        className="relative flex w-full flex-1 flex-col items-center justify-end whitespace-nowrap font-chakra"
        style={{ gap: s(16), paddingBottom: s(100), paddingInline: s(64) }}
      >
        <p className="animate-[cb-tap-blink_1.6s_ease-in-out_infinite]" style={{ fontSize: s(20), letterSpacing: s(1.2) }}>
          TAP ANYWHERE TO START
        </p>
        <p className="text-center font-semibold" style={{ fontSize: s(56) }}>
          HUD EXPERIENCE
        </p>
      </div>
      <CbFooter />
    </UiScreen>
  );
}

const SPECS = [
  { label: "LAT", value: "35.95° N" },
  { label: "LON", value: "14.40° E" },
  { label: "RACE DEPTH", value: "-5 ~ -10 M" },
  { label: "SEABED", value: "-14 ~ -43 M" },
];

/** 02 · Your race course (65:1976): 왼쪽 정보 + 오른쪽 지도 */
export function CourseScreen({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  return (
    <UiScreen>
      <CbHeader onBack={onBack} />
      <div className="relative flex min-h-0 w-full flex-1 items-start overflow-hidden">
        <div
          className="flex h-full shrink-0 flex-col items-start overflow-hidden border-r border-cb-line"
          style={{ width: s(473), gap: s(48), paddingTop: s(64), paddingBottom: s(48), paddingLeft: s(64), paddingRight: s(40) }}
        >
          <div className="flex w-full flex-col items-start" style={{ gap: s(40) }}>
            <BigHeading lines={["YOUR", "RACE", "COURSE"]} size={72} />
            <div className="flex w-full flex-col items-start" style={{ gap: s(16) }}>
              <p className="whitespace-nowrap font-chakra font-semibold text-white" style={{ fontSize: s(20), letterSpacing: s(1.2) }}>
                ST. PAUL’S BAY, MALTA
              </p>
              <div className="font-kr text-cb-sub" style={{ fontSize: s(16), lineHeight: 1.6 }}>
                <p>리서치로 세운 수심·시야·조류 기준에 맞춰 선정된</p>
                <p>해역입니다. 시야가 30m 안팎으로 트여 있고,</p>
                <p>7.8km 코스가 섬과 곶을 따라 이어집니다.</p>
              </div>
            </div>
          </div>
          <div className="flex w-full flex-col items-start border-t border-cb-line font-chakra font-semibold">
            {SPECS.map((r) => (
              <div key={r.label} className="flex w-full items-center border-b border-cb-line" style={{ paddingBlock: s(12) }}>
                <p className="shrink-0 text-cb-sub" style={{ width: s(120), fontSize: s(12), letterSpacing: s(0.72) }}>
                  {r.label}
                </p>
                <p className="whitespace-nowrap" style={{ fontSize: s(16), letterSpacing: s(0.64) }}>
                  {r.value}
                </p>
              </div>
            ))}
          </div>
        </div>
        {/* 지도 칸은 화면 비율에 따라 크기가 바뀌므로 칸을 꽉 채우고(cover) 코스가 있는 가운데를 기준으로 자른다 */}
        <div className="relative h-full min-w-0 flex-1 overflow-hidden bg-cb-panel [container-type:size]">
          {/* cover와 같은 크기 계산을 직접 해서 지도 이미지와 루트 흐름(SVG)이 정확히 겹치게 한다 */}
          <div
            className="absolute"
            style={{
              width: "max(100cqw, 100cqh * 893 / 804)",
              height: "max(100cqh, 100cqw * 804 / 893)",
              left: "calc((100cqw - max(100cqw, 100cqh * 893 / 804)) / 2)",
              top: "calc((100cqh - max(100cqh, 100cqw * 804 / 893)) * 0.45)",
            }}
          >
            <img alt="St. Paul's Bay 코스 지도" src="/figma/cb/course-map.png" className="absolute inset-0 block size-full max-w-none" />
            <RouteFlow />
          </div>
        </div>
      </div>
      <ActionBar label="NEXT" onNext={onNext} />
      <CbFooter />
      <Cross left={s(464.5)} top={87.5} />
      <Cross left={s(464.5)} bottom={115.5} />
      <NextTapZone onNext={onNext} />
    </UiScreen>
  );
}

const BRIEF = [
  { no: "01", title: "안내선을 따라가세요", body: ["바닥에 보이는 안내선이 레이스 코스입니다.", "선을 벗어나지 않게 달리세요."] },
  { no: "02", title: "5개의 체크포인트를 모두 통과하세요", body: ["1번부터 5번까지", "번호 순서대로 지나가세요."] },
  {
    no: "03",
    title: "빨간 경고가 뜨면 속도를 줄이세요",
    body: ["화면 가장자리가 빨갛게 빛나면", "그 방향에 충돌 위험이 있다는 뜻입니다.", "속도를 줄이고 반대쪽으로 피하세요."],
  },
];
/** 세 칸 너비와 왼쪽/오른쪽 여백 (Card 01·02·03, Stats 공통) */
const COLS = [
  { width: 472, pl: 64, pr: 40 },
  { width: 448, pl: 40, pr: 40 },
  { width: 446, pl: 40, pr: 40 },
];

/** 04 · Take control (65:2141): YOU READY? + 01·02·03 */
export function BriefingScreen({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  return (
    <UiScreen enter="boot">
      <CbHeader onBack={onBack} />
      <div className="relative flex min-h-0 w-full flex-1 flex-col">
        <div className="flex min-h-0 w-full flex-1 flex-col items-start" style={{ paddingTop: s(64), paddingInline: s(64) }}>
          <BigHeading lines={["YOU", "READY?"]} size={96} />
        </div>
        <ThreeColumns>
          {BRIEF.map((b, i) => (
            // 사선 띠가 지나간 뒤 01 → 02 → 03 차례로 떠오른다
            <div
              key={b.no}
              className="cb-fx-card-rise flex w-full flex-col items-start"
              style={{ gap: s(16), animationDelay: `${0.32 + i * 0.14}s` }}
            >
              <div className="flex flex-col items-start whitespace-nowrap" style={{ gap: s(12) }}>
                <p className="font-chakra font-semibold leading-none" style={{ fontSize: s(64) }}>
                  {b.no}
                </p>
                <p className="font-kr font-semibold" style={{ fontSize: s(24) }}>
                  {b.title}
                </p>
              </div>
              <div className="font-kr text-cb-sub" style={{ fontSize: s(16), lineHeight: 1.6 }}>
                {b.body.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          ))}
        </ThreeColumns>
      </div>
      <ActionBar label="START" caption="HUD SIMULATION" onNext={onNext}>
        <p className="whitespace-nowrap font-kr font-semibold" style={{ fontSize: s(20) }}>
          START를 누르면 HUD 레이싱 시뮬레이션이 시작됩니다.
        </p>
      </ActionBar>
      <CbFooter />
      <NextTapZone onNext={onNext} />
    </UiScreen>
  );
}

/** 05 · Race complete (65:2215): 완주 시간 + 통계, 아래 액션 바에 순위·닉네임 입력 */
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
    <UiScreen
      backdrop={
        <PhotoBackdrop overlay="linear-gradient(180deg, rgba(10,11,10,0.55) 0%, rgba(10,11,10,0.72) 40%, rgba(10,11,10,0.97) 60%, #0a0b0a 100%)" />
      }
    >
      <CbHeader />
      <div className="relative flex min-h-0 w-full flex-1 flex-col whitespace-nowrap">
        <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center" style={{ gap: s(8) }}>
          <p
            className="font-chakra font-semibold italic leading-none tabular-nums"
            style={{ fontSize: s(184), letterSpacing: s(-5.52) }}
          >
            {formatRaceTime(time, true)}
          </p>
          <p className="font-chakra font-semibold text-cb-sub" style={{ fontSize: s(20), letterSpacing: s(1.2) }}>
            YOUR FINISH TIME
          </p>
        </div>
        <ThreeColumns padY={48}>
          <Stat label="GATES" value={String(checkpoints)} unit={`/ ${total}`} accent />
          <Stat label="DISTANCE" value={distanceKm.toFixed(1)} unit="KM" />
          <Stat label="TOP SPEED" value={topKmh.toFixed(1)} unit="KM/H" />
        </ThreeColumns>
      </div>
      <ActionBar label="NEXT" onNext={onNext}>
        {/* 기록 저장(순위·닉네임): Figma에 없는 요소라 액션 바 왼쪽 빈칸에 같은 톤으로 둔다 */}
        <RecordPanel record={record} onRename={onRename} />
      </ActionBar>
      <CbFooter />
    </UiScreen>
  );
}

function Stat({ label, value, unit, accent }: { label: string; value: string; unit: string; accent?: boolean }) {
  return (
    <div className="flex flex-col items-start justify-center" style={{ gap: s(16) }}>
      <p className="font-chakra font-semibold text-cb-sub" style={{ fontSize: s(16), letterSpacing: s(0.96) }}>
        {label}
      </p>
      <div className="flex items-baseline" style={{ gap: s(16) }}>
        <p
          className={`font-chakra font-semibold italic leading-none tabular-nums ${accent ? "text-ui-cyan" : ""}`}
          style={{ fontSize: s(96) }}
        >
          {value}
        </p>
        <p className="font-chakra font-semibold text-cb-sub" style={{ fontSize: s(20), letterSpacing: s(0.8) }}>
          {unit}
        </p>
      </div>
    </div>
  );
}

/** 종료 화면에서 이번 체험자를 순위표에 표시하기 위한 정보 */
export interface PlayerRank {
  /** 완주 화면에서 닉네임을 직접 저장했는지 (자동 이름 PILOT #00n이면 false) */
  named: boolean;
  rank: number;
  name: string;
  time: number;
}

/** 순위표에 보여 줄 개수 */
const BOARD_SIZE = 10;
/** 종료 화면에서 자동으로 표지로 돌아가는 시간 (순위표를 볼 수 있게 넉넉히) */
const END_AUTO_RETURN_SEC = 20;

/** 06 · End (65:2250): THANK YOU, PILOT. + 전체 순위(Figma에 없는 요소, 같은 톤) */
export function EndScreen({ onDone, player }: { onDone: () => void; player: PlayerRank | null }) {
  const [board, setBoard] = useState<TopRecords | null | "loading">("loading");
  const [left, setLeft] = useState(END_AUTO_RETURN_SEC);

  // RESTART를 누르지 않아도 END_AUTO_RETURN_SEC초 뒤 표지로 (버튼에 남은 초 표시)
  useEffect(() => {
    if (left <= 0) {
      onDone();
      return;
    }
    const id = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left, onDone]);

  useEffect(() => {
    let alive = true;
    fetchTopRecords(BOARD_SIZE).then((top) => alive && setBoard(top));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <UiScreen
      backdrop={
        <PhotoBackdrop overlay="linear-gradient(90deg, rgba(10,11,10,0.92) 0%, rgba(10,11,10,0.7) 55%, rgba(10,11,10,0.45) 100%)" />
      }
    >
      <CbHeader />
      {/* 제목과 순위표의 윗선을 맞춘다 */}
      <div className="relative flex min-h-0 w-full flex-1 items-start justify-between overflow-hidden" style={{ paddingTop: s(100), paddingInline: s(64) }}>
        {/* 닉네임을 저장했으면 "THANK YOU, 닉네임." 아니면 "THANK YOU, PILOT."
            닉네임이 길면(최대 12자) 오른쪽 순위표와 겹치지 않게 글자를 줄인다 */}
        <BigHeading
          lines={["THANK YOU,", `${player?.named ? player.name : "PILOT"}.`]}
          size={player?.named && [...player.name].length > 8 ? 68 : 96}
        />
        {board !== null && <RankBoard board={board} player={player} />}
      </div>
      <ActionBar label="RESTART" caption={`AUTO RESET IN ${left}s`} onNext={onDone} />
      <CbFooter />
    </UiScreen>
  );
}

/** 전체 순위 (상위 10명). 이번 체험자는 시안색으로, 10위 밖이면 맨 아래에 따로 */
function RankBoard({ board, player }: { board: TopRecords | "loading"; player: PlayerRank | null }) {
  const rows = board === "loading" ? [] : board.records;
  const total = board === "loading" ? 0 : board.total;
  const playerOutside = player !== null && player.rank > rows.length && board !== "loading";

  return (
    <div className="flex shrink-0 flex-col font-chakra" style={{ width: s(520), marginTop: s(6) }}>
      <div className="flex items-baseline justify-between whitespace-nowrap" style={{ paddingBottom: s(16) }}>
        <p className="font-semibold" style={{ fontSize: s(20), letterSpacing: s(1.2) }}>
          OVERALL RANKING
        </p>
        <p className="font-semibold text-cb-sub" style={{ fontSize: s(12), letterSpacing: s(0.72) }}>
          {board === "loading" ? "LOADING…" : `${total} PILOTS`}
        </p>
      </div>
      <div className="flex flex-col border-t border-cb-line">
        {rows.map((r) => (
          <RankRow key={r.rank} rank={r.rank} name={r.name} time={r.time} me={player?.rank === r.rank} />
        ))}
        {playerOutside && (
          <>
            <p className="border-b border-cb-line text-center text-cb-sub" style={{ fontSize: s(14), paddingBlock: s(4) }}>
              ···
            </p>
            <RankRow rank={player.rank} name={player.name} time={player.time} me />
          </>
        )}
        {board !== "loading" && rows.length === 0 && (
          <p className="border-b border-cb-line font-kr text-cb-sub" style={{ fontSize: s(16), paddingBlock: s(14) }}>
            아직 기록이 없어요.
          </p>
        )}
      </div>
    </div>
  );
}

function RankRow({ rank, name, time, me }: { rank: number; name: string; time: number; me?: boolean }) {
  return (
    <div
      className={`relative flex items-center whitespace-nowrap border-b border-cb-line ${me ? "bg-ui-cyan text-cb-ink" : ""}`}
      style={{ height: s(44), paddingInline: s(16), gap: s(16) }}
    >
      <p className="shrink-0 font-semibold italic tabular-nums" style={{ width: s(40), fontSize: s(20) }}>
        {String(rank).padStart(2, "0")}
      </p>
      <p className="min-w-0 flex-1 truncate font-semibold" style={{ fontSize: s(16), letterSpacing: s(0.64) }}>
        {name}
        {me && (
          <span className="opacity-60" style={{ fontSize: s(12), marginLeft: s(10), letterSpacing: s(0.72) }}>
            YOU
          </span>
        )}
      </p>
      <p className={`shrink-0 font-semibold italic tabular-nums ${me ? "" : "text-cb-sub"}`} style={{ fontSize: s(18) }}>
        {formatRaceTime(time, true)}
      </p>
    </div>
  );
}

/** 큰 제목 (Chakra Petch SemiBold, 줄 간격 0.92, 자간 -2%) */
function BigHeading({ lines, size }: { lines: string[]; size: number }) {
  return (
    <div className="whitespace-nowrap font-chakra font-semibold" style={{ fontSize: s(size), letterSpacing: s(-size * 0.02), lineHeight: 0.92 }}>
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}

/** 세 칸 줄 (높이 270, 위 테두리, 칸 사이 세로선). 칸 너비는 Figma 비율(472:448:446)로 화면 너비에 맞춘다 */
function ThreeColumns({ children, padY }: { children: ReactNode[]; padY?: number }) {
  return (
    <div className="relative flex w-full shrink-0 items-start border-t border-cb-line" style={{ height: s(270) }}>
      {children.map((child, i) => (
        <div
          key={i}
          className={`flex h-full min-w-0 flex-col overflow-hidden ${i < 2 ? "border-r border-cb-line" : ""} ${padY ? "justify-center" : "items-start"}`}
          style={{
            width: `${(COLS[i].width / UI_W) * 100}%`,
            paddingLeft: s(COLS[i].pl),
            paddingRight: s(COLS[i].pr),
            paddingTop: s(padY ?? 36),
            paddingBottom: s(padY ?? 32),
          }}
        >
          {child}
        </div>
      ))}
      {/* 칸 경계 위아래 교차점 십자 (Cross 65:2178~2181) */}
      {[COLS[0].width, COLS[0].width + COLS[1].width].map((x) => (
        <div key={x}>
          <Cross left={`calc(${(x / UI_W) * 100}% - ${s(8.5)})`} top={-8.5} />
          <Cross left={`calc(${(x / UI_W) * 100}% - ${s(8.5)})`} bottom={-8.5} />
        </div>
      ))}
    </div>
  );
}
