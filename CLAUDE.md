# CLAUDE.md

이 문서는 POSEIDON 프로젝트에서 Claude Code가 작업할 때 참고해야 하는 공통 컨텍스트입니다.

## 프로젝트 개요

- **이름**: POSEIDON (수중 레이싱용 HUD 마스크 컨셉)
- **목적**: iPad로 "마스크를 써 보는" 체험을 제공하는 **시연용 프로토타입**. 실서비스가 아니며,
  배포는 사용자가 Vercel(https://poseidon-hud.vercel.app/, GitHub master 푸시 시 자동 배포)에 직접 했고,
  DB는 체험 기록 저장(Upstash Redis)에만 쓴다. 그 밖의 외부 API 연동은 범위에 포함하지 않는다.
- **핵심 체험**: 사용자가 iPad를 얼굴 앞에 들고 기울이거나 돌리면, 화면에 보이는 수중 시야가
  그 움직임을 따라 회전한다. 그 위에 다이빙 마스크의 HUD(계기 정보)가 겹쳐 보인다.
- **디자인 원본(Figma)**: https://www.figma.com/design/fuNywpLOM7Hb212SwYjAhg/HUD?node-id=0-1
  - HUD 요소의 실제 비주얼/레이아웃/타이포그래피는 이 Figma를 기준으로 구현한다.
  - Figma MCP 도구를 사용할 수 있는 경우, 임의로 디자인을 추측해서 만들지 말고 이 파일에서
    디자인 컨텍스트를 가져와 구현한다.

## 핵심 컨셉: HUD 요소의 두 가지 고정 방식

이 프로젝트의 시연 핵심은 **두 가지 고정 방식의 차이를 명확히 보여주는 것**이다.
코드 구조에서도 이 둘을 섞지 말고 레이어/컴포넌트/상태를 분리해서 구현한다.

1. **시야 고정 (head-locked)**
   - 예: 수심, 속도, 잔여 산소, 경고 등 수치 정보
   - iPad를 어떻게 움직여도 화면상 같은 위치에 고정되어 보인다.
   - 기기 방향(orientation)에 영향을 받지 않는, 화면 좌표 기준 오버레이.

2. **공간 고정 (world-locked)**
   - 예: 목적지 마커, 수면 방향 마커
   - 수중 공간의 특정 방위각(azimuth)/고도각(elevation)에 고정되어 있다.
   - iPad를 돌리면 화면상 위치가 바뀌고, 시야 밖으로 나가면 화면 가장자리에
     방향을 가리키는 인디케이터(화살표 등)로 표시된다.
   - 기기 방향에 따라 월드 좌표 → 화면 좌표로 매번 투영 계산이 필요하다.

> 구현 시 "이 요소가 head-locked인지 world-locked인지"를 항상 먼저 판단하고,
> 각각 전용 컴포넌트/레이어에만 배치한다. 두 로직을 하나의 컴포넌트에 억지로
> 합치지 않는다.

## 화면 구성 (레이어 순서, 아래 → 위)

1. **배경 레이어**: 360도 수중 이미지(또는 영상). 기기 방향에 따라 회전/시점 이동.
2. **공간 고정(world-locked) 레이어**: 목적지/수면 방향 등 마커. 배경과 함께 방향에 반응.
3. **시야 고정(head-locked) 레이어**: 수심/속도/산소/경고 등 HUD 수치. 항상 화면 고정.

## 타겟 환경과 입력

- **타겟 기기/브라우저**: iPad Safari, 가로 모드 고정, 전체화면(fullscreen) 표시.
- **기본 입력**: `DeviceOrientationEvent` (기기 방향 센서)
  - iOS 13+ Safari는 `DeviceOrientationEvent.requestPermission()`을 **사용자 탭(제스처) 안에서만**
    호출할 수 있다. 따라서 시작 화면에 "시작" 버튼을 두고, 그 클릭 핸들러 안에서 권한을 요청한다.
  - `DeviceOrientationEvent`(및 권한 요청)는 **HTTPS에서만** 동작한다. `localhost`는 예외적으로
    허용되는 경우가 많지만, iPad 실기기로 접속해서 테스트하려면 PC가 HTTPS로 서빙해야 한다.
    - 로컬 개발에서 HTTPS로 실행하는 방법(권장: [`mkcert`](https://github.com/FiloSottile/mkcert) +
      Next.js custom server, 또는 `next dev --experimental-https`)을 `README.md`에 정리해 둘 것.
    - iPad에서 접속 시 PC와 iPad를 같은 네트워크에 두고, PC의 로컬 IP + HTTPS 포트로 접속한다.
- **대체 입력**: 센서를 지원하지 않거나(데스크톱 등), 권한이 거부된 경우 **터치 드래그**로
  시야(배경 + world-locked 레이어)를 회전시킬 수 있어야 한다. 입력 소스가 바뀌어도 회전 로직은
  동일한 "현재 방향(azimuth/elevation)" 상태값을 갱신하는 방식으로 통일한다.
- **성능**: 애니메이션은 60fps 유지를 최우선으로 한다. `requestAnimationFrame` 기반으로 렌더링하고,
  센서 이벤트 콜백에서 바로 무거운 연산/리렌더를 트리거하지 않는다(최신 값만 저장 → rAF에서 소비).

## 기술 스택

- **Next.js (App Router)** + **TypeScript** + **Tailwind CSS**
- 패키지 매니저: **npm** (yarn/pnpm 사용하지 않음)

## 데이터

- 코스·레이스 설정은 `/data` 폴더의 로컬 JSON 파일로 관리한다.
- **체험 기록**만 서버에 저장한다: 완주하면 `POST /api/records`로 바로 저장(이름은 `PILOT #001` 자동 번호),
  완주 화면에서 NEXT → 닉네임 팝업(`screens/RecordPanel.tsx`의 `NicknamePopup`, SKIP 가능)에서 닉네임을 넣으면 `PATCH /api/records/<id>`(저장 후 30분 안). 순위표는 `GET /api/records?limit=10`.
  저장소는 `lib/server/records.ts`(Upstash Redis, 환경 변수 `KV_REST_API_URL/TOKEN` 또는 `UPSTASH_REDIS_REST_URL/TOKEN`).
  환경 변수가 없으면 개발 모드는 메모리 저장, 배포 환경은 저장을 끄고 완주 화면의 기록 패널을 숨긴다.
  완주 화면 액션 바 왼쪽의 전체 순위, 닉네임 팝업, 전체 순위(종료 화면 오른쪽, 상위 10명 + 이번 체험자 강조),
  표지 오른쪽 위의 작은 RANKING 버튼 → 순위 팝업은 Figma에 없는 요소라
  CB v5 톤에 맞춰 사용자 요청으로 추가했다.
  레이스 중 우하단 경쟁 순위의 상대도 이 기록에서 고른다: 코스 화면에서 `GET /api/records?spread=4`를 받아
  `race.setRecordOpponents()` → 전체 순위의 20·40·60·80% 지점 4명이 각자 완주 시간의 일정 속도로 함께 출발
  (체험자가 많아져도 위아래로 상대가 섞이도록 상위권만 고르지 않는다). BEST 시간은 DB 1위.
  기록이 없거나 저장소가 꺼져 있으면 `race.json`의 가상 상대를 쓴다.
- **레이스는 사용자가 직접 조종한다** (타임라인 재생 아님). 바라보는 방향으로 기체가 향하고,
  화면(마우스 왼쪽)을 누르고 있는 동안 가속, 떼면 감속해 정지(데스크톱은 Space도 가능).
  HUD 표시 최고 속도는 82km/h지만 월드 이동은 `speedFeel`(2.2)배 빨라 익스트림 스포츠 체감을 낸다.
  속도가 붙으면 시야각이 넓어진다(`lib/projection.ts`의 `cameraFov`, 배경·마커가 같은 값 사용).
  HUD 수치는 `lib/race/raceStore.ts` 시뮬레이션 결과에서 계산한다.
- `course.json`: 경로 노드의 평면 좌표(mapX/mapY, 1px = mapScale m)·링 수심·해저 수심.
  **코스는 완만한 S자 곡선**(사용자 요청: 쉽되 너무 쉽지 않게). S에서 F까지 약 1.17km, 게이트 5개가 약 200m 간격이고
  중심선이 좌우 ±34m, 370m 주기로 휘어진다(50m 간격 보조점 W로 곡선을 만든다).
  출발선 S → 1번 게이트(200m)는 곧은 직선·같은 수심이라 출발 화면에서 1번 링이 조준선 정면에 보인다(사용자 요청). 곡선은 1번 게이트 뒤부터. 정면만 보고 가면 벽에 긁혀 크게 느려지고,
  곡선을 따라가면 약 26~30초에 완주한다. HUD Next Turn 화살표는 약 100m 앞 코스 방향 기준(`raceStore.ts`의 nextTurnType).
  링은 가까워지면 서서히 사라지지만(옆으로 지나갈 때 튕겨 보이지 않게) 결승선 F 링은 끝까지 보인다. 결승선 F는 출발선과 다른 곳(직선 끝)이다.
  코스 화면의 지도 그림(루프 경로)은 분위기용이며 실제 주행 경로와 같지 않다.
  `gate: false` 노드(링 없는 경로 보조점)도 쓸 수 있다.
  `lib/race/course.ts`가 월드 좌표(m)로 변환하며, 해저 지형(`seabedHeight`)도 여기서 만든다.
- `race.json`: 최고 표시 속도, 체감 배율, 가속/감속, 회전 속도, 체크포인트 반경, 베스트 타임, 상대 파일럿.
- `markers.json`: 방위각/고도각만으로 정의되는 고정 방향 마커(수면 등).
  체크포인트처럼 위치가 있는 world-locked 대상은 플레이어 위치 → 대상 위치로 방위각/고도각을 구해 투영한다.
- 데이터 스키마가 바뀌면 `/data`의 JSON과 이를 읽는 타입(`types/`)을 함께 갱신한다.

## 범위 제한 (하지 않을 일)

- 호스팅 설정 변경 — 사용자가 Vercel 대시보드에서 직접 관리
- 체험 기록 외의 DB 연동 — 범위 밖 (설정은 로컬 JSON으로 충분)
- 외부 API 연동 — 범위 밖
- 로그인·관리자 인증 — 범위 밖 (기록 저장은 범위 검증만 한다)
- 실서비스 수준의 인증/보안/에러 복구 등은 시연에 필요한 최소한으로만 구현

## 작업 시 유의사항

- 레이어 분리 원칙은 디렉토리에 그대로 반영되어 있다:
  `components/background`, `components/world-locked`, `components/head-locked`.
  새 HUD 요소는 고정 방식을 먼저 판단한 뒤 해당 폴더에만 추가한다.
- 시야 방향과 레이스 상태는 React state가 아닌 `lib/orientation/viewStore.ts`, `lib/race/raceStore.ts`에 둔다.
  world-locked 위치와 배경 렌더는 rAF에서 DOM/three.js를 직접 갱신하고, head-locked 수치는 10Hz로 state를 갱신한다.
- 배경 카메라와 마커 투영은 반드시 `lib/projection.ts`의 같은 함수와 FOV를 쓴다.
- **Figma 수치 그대로 구현**: head-locked HUD는 `DesignFrame`(940.8×529.2 비율 상자) 안에 Figma 위치(%, px)를
  그대로 쓰고 px은 `u()`(`lib/format.ts`)로 변환한다. 화면이 16:9보다 세로로 길면(iPad 4:3) 위 묶음(Vital·Depth/O2·Lap)은
  `anchor="top"`, 아래 묶음(속도계·랩타임·순위표·바닥 안내선)은 `anchor="bottom"`으로 화면 끝에 붙인다. 폰트는 Chakra Petch(수치)·Roboto Condensed(라벨)·
  Bruno Ace(핀 거리), 강조색 `#CFFF55`. Figma 에셋은 `public/figma/hud/`.
  Figma에서 좌우 쌍 아이콘은 같은 벡터를 뒤집어 쓰므로 코드에서도 `scaleX(-1)`로 뒤집는다.
- 배경은 **실시간 3D 수중 공간**이다. 원하는 톤: 어둡고 푸른 수중 동굴/협곡, 위쪽 빛 구멍, 물고기 없음.
  실사 스캔 바위(Poly Haven CC0, `public/models/rocks/`)를 `components/background/rocks.ts`가 코스를 따라
  배치해 협곡 벽·동굴 천장·해저 바위를 만들고, 커스틱·빛줄기·부유물·물살·짙은 청색 안개를 더한다.
  영상/사진 배경은 시차(공간감)가 없어 사용자가 거부했다.
  사실감: 모델은 원래 크기의 ~3배까지만 키우고 균일 스케일(작은 돌을 크게 키우면 "구겨진 종이"처럼 보임).
  벽은 큰 암벽(cliff) 위주로 쌓는다(작은 바위를 쌓으면 기둥처럼 보임).
  성능: 로드 시 meshoptimizer로 폴리곤 축소, 구간(chunk)×모델마다 InstancedMesh 하나, 먼 구간은 숨김.
- 플레이어는 협곡 통로 밖으로 나갈 수 없다(`raceStore`의 CORRIDOR_HALF_WIDTH/CEILING).
  바위에 부딪히면 밀려나고 감속하며 충돌 경고가 뜬다(`lib/race/obstacles.ts`, 바위마다 OBB 근사).
- 체크포인트 뒤 작은 AR 쉐브론과 상대 기체의 빛 구슬은 사용자가 제거를 요청했다. 다시 넣지 않는다.
- 통로 안 장애물(큰 돌)은 80%만 배치하고, 레이싱 라인(±5m)과 게이트 주변 25m는 비워 둔다.
- 체크포인트는 링이 놓인 면(들어오는 구간 방향에 수직인 평면)을 지나가기만 하면 통과 — 링 안이 아니어도 된다(사용자 요청).
  링 크기는 그대로(`race.json`의 checkpointRadius = 6m 기준). 다음 게이트를 20초 넘게 못 지나면
  위쪽 바이탈 바로 아래에 "체크포인트를 통과하세요"가 흰 글자로 깜빡인다(표지 TAP ANYWHERE와 같은 크기)(`head-locked/CheckpointHint.tsx`).
- 협곡 벽·바닥·천장·바위에 닿으면 빨간 충돌 경고(CollisionEdge).
- 기포: 실제 수중 기포처럼 대부분 작고 가끔 큰 것, 줄기(stream)로 모여 지그재그로 떠오름, 은빛 반사광·얇은 테두리(가산 블렌딩·반짝임 없음). 과장된 "반짝이 링"은 가짜 같다고 거부됨.
- 개발 모드에서는 `window.__poseidon`(renderer, scene, race, viewStore, coursePoints, autopilot)으로 성능·위치를 디버깅할 수 있다.
  `window.__poseidon.autopilot(true)`이면 코스를 자동으로 돈다(완주 테스트용).
- 정면 보정 화면은 없다. 카운트다운 시작과 출발 순간에 자동으로 `viewStore.calibrate()`.
  (안내 중 iPad를 들고 몸을 돌려도 출발 순간 바라보는 쪽이 코스 정면이 된다)
  iPad에서 시야가 90° 돌아가는 문제: `window.orientation`을 우선 사용하고, 보정 순간 수평 기준 roll이
  90°에 가까우면 `screenAngleFix`로 90° 단위 자동 보정.
- **화면 흐름은 Figma "iPad 12.9" — Cyber Brutalism v5 (auto layout)"(섹션 65:1942) 그대로**:
  01 표지(터치) → 02 YOUR RACE COURSE(지도+정보) → 04 YOU READY?(01·02·03) → HUD 위 출발 안내(Figma "안내" 112:2075) → 3·2·1 → 05 완주 → 06 종료.
  출발 안내(`screens/CountdownScreen.tsx`): 거치대에 둔 iPad를 들고 해야 하는지 헷갈린다는 현장 피드백으로 추가.
  안내 1 "iPad를 거치대에서 꺼내, 양손으로 들어주세요." 5초 → 안내 2 "1. 눌러서 전진, 손을 떼서 정지" / "2. 몸을 돌려 방향 전환"
  차례인 문장이 밝아져 두 번 깜빡이고 두 번째로 어두워질 때 다음으로(문장당 3.5초, 다른 문장 40%) → 3·2·1(숫자만).
  START부터 출발까지 약 15초.
  `components/screens/FlowScreens.tsx`, 공통 요소 `UiKit.tsx`(1366×1024 기준 `s()`, Header 96 / Action bar 104 / Footer 20 — 틀은 화면 전체를 채우는
  auto layout이라 iPad 크기·비율이 달라도 잘리지 않음),
  색 토큰 `cb-*`(globals.css), 에셋 `public/figma/cb/`(+ 표지 사진 `public/figma/ui/bg-cave.png`). 일시정지는 "04-P · Paused".
  코스 지도에는 Figma 디더링 셰이더(WebGPU + HTML-in-Canvas, iPad Safari 미지원)가 있어 Figma에서 내보낸 이미지로 대체.
  체험 중 세 손가락 동시 터치(데스크톱 Esc) → 일시정지 메뉴(처음으로/계속하기). 양손 엄지 두 개로는 열리지 않아야 한다(사용자 요청).
  출발 전 안내(거치대에서 꺼내기 → 1번 → 2번)는 자동으로 넘어가되, 터치해도 다음 안내로 넘어간다(사용자 요청). 3·2·1 중 터치는 무시.
- 수평계(`head-locked/AngleGuide.tsx`, Figma 섹션 "수평계" 75:1643): 원과 가운데 회색선은 고정, 형광선만 roll 반대로 회전.
  급격한 기울기·회전 중 확대는 1.5배(2.2배는 너무 크다고 사용자 요청).
- AR 가이드 라인: Figma "가이드 라인 백터"(흰색→#CFFF55 레일)를 HUD에 그대로 두고 다음 게이트 방향으로 휘게 한다
  (`head-locked/ArGuide.tsx`). 예전에 지운 "체크포인트 뒤 작은 삼각형 쉐브론"과는 다른 요소.
- 소리(`lib/audio.ts`): 배경 음악 `public/audio/bgm.mp3`(원본 wav는 루트, git 제외)는 HUD 체험 중엔 끄고 나머지 화면에서 잔잔하게.
  물살 효과음은 Web Audio로 실시간 합성(속도·가속에 반응). iOS는 표지 터치에서 소리 잠금 해제.
- 확정된 설계 결정: ST PAUL'S BAY S자 코스(CP 5개 + S, F), 링 숫자 N/6(마지막은 F), LAP 1/1,
  "시선 감지" 강조 = 레이스 상황 자동 강조(O2 감소, 급상승·하강, 순위 변동, CP 통과) + 탭 시 3초.
