# POSEIDON HUD

수중 레이싱 HUD 마스크 컨셉의 iPad 시연용 프로토타입입니다.
iPad를 얼굴 앞에 들고 돌리면 수중 시야가 따라 회전하고, 그 위에 HUD가 겹쳐 보입니다.
프로젝트 원칙과 범위는 [CLAUDE.md](CLAUDE.md)를 참고하세요.

## 실행

```bash
npm install
npm run dev          # http://localhost:3000  (데스크톱: 드래그로 시야 회전)
```

| 스크립트 | 용도 |
|---|---|
| `npm run dev` | HTTP 개발 서버. 데스크톱 브라우저에서 드래그 모드로 확인 |
| `npm run dev:https` | `https://localhost:3000`. Next.js가 자체 서명 인증서를 자동 생성 |
| `npm run dev:ipad` | iPad 실기기 테스트용. LAN에 HTTPS로 공개 (아래 설정 필요) |
| `npm run lint` / `npm run typecheck` | 린트 / 타입 검사 |

## iPad 실기기에서 테스트하기 (HTTPS 필수)

iOS Safari는 HTTPS에서만 `DeviceOrientationEvent`를 제공합니다.
PC와 iPad를 **같은 Wi-Fi**에 두고, PC의 로컬 IP로 HTTPS 접속해야 합니다.

### 1. mkcert 설치 (최초 1회)

```powershell
winget install FiloSottile.mkcert
mkcert -install
```

### 2. PC 로컬 IP로 인증서 만들기

PC IP 확인: `ipconfig` → Wi-Fi 어댑터의 IPv4 주소 (예: `192.168.0.10`)

```powershell
mkdir certs
mkcert -key-file certs/key.pem -cert-file certs/cert.pem 192.168.0.10 localhost 127.0.0.1
```

`certs/`는 `.gitignore`에 포함되어 있습니다.

### 3. iPad에 루트 인증서 신뢰시키기 (최초 1회)

1. `mkcert -CAROOT`로 표시되는 폴더의 `rootCA.pem`을 iPad로 보냅니다 (AirDrop, 메일 등).
2. iPad에서 파일을 열고 **설정 → 일반 → VPN 및 기기 관리**에서 프로파일을 설치합니다.
3. **설정 → 일반 → 정보 → 인증서 신뢰 설정**에서 mkcert 루트 인증서를 켭니다.

### 4. 개발 서버 허용 origin 설정

프로젝트 루트에 `.env.local`을 만듭니다.

```
DEV_ORIGINS=192.168.0.10
```

### 5. 실행 후 접속

```powershell
npm run dev:ipad
```

iPad Safari에서 `https://192.168.0.10:3000` 접속 → 가로로 들고 **시작** 탭 → 센서 권한 허용.

> 주소창 없이 보려면 Safari 공유 메뉴의 **홈 화면에 추가**로 실행하세요.
> 권한을 거부하거나 센서가 없으면 자동으로 **드래그 모드**로 전환됩니다.

## 구조

```
app/                    Next.js App Router 진입점 (폰트: Chakra Petch / Roboto Condensed / Bruno Ace)
components/
  PoseidonApp.tsx       화면 흐름 상태 머신 + 메인 rAF 루프 + 부스트 입력
  background/           [배경] 실시간 3D 수중 협곡·동굴 (실사 스캔 바위 + 커스틱/빛줄기/부유물/물살, three.js)
  world-locked/         [공간 고정] 체크포인트 링, 수면 마커, 시야 밖 인디케이터, 후방 파일럿 핀
  head-locked/          [시야 고정] Figma HUD: Vital, Depth/O2, Lap/Next Turn, 속도계, 랩타임, 순위표, 수평계, 바이저, 기체
  screens/              Figma "HUD 이외 UI": 표지·코스·브리핑·조작 안내·3·2·1·완주·종료, 일시정지 메뉴
  debug/                시연자용 디버그 패널 (우상단 모서리 3번 탭)
lib/
  orientation/          센서·드래그 입력 → viewStore(yaw/pitch/roll)
  race/                 코스 좌표 변환·해저 지형(course.ts), 레이스 시뮬레이션(raceStore.ts), 바위 충돌(obstacles.ts)
  projection.ts         방위각/고도각 → 화면 좌표 투영
  format.ts             시간 포맷, Figma px → 화면 단위(u)
app/api/records/        체험 기록 저장·순위 API (lib/server/records.ts → Upstash Redis)
types/                  데이터 타입
data/                   course.json, race.json, markers.json
public/figma/hud/       Figma에서 내려받은 HUD 에셋
public/models/rocks/    실사 스캔 바위 모델 (Poly Haven, CC0)
public/figma/cb/        HUD 이외 UI 에셋 (Cyber Brutalism v5: 코스 지도, 로고, 아이콘, 배경)
public/audio/bgm.mp3    배경 음악 (원본 wav에서 128kbps로 변환)
```

## 조작과 흐름

표지(터치) → 코스 지도 → 조작 안내(YOU READY?) → 출발 안내(iPad 들기 5초 · 조작법 두 문장이 각각 두 번 깜빡임) → 3·2·1 → 레이스 → 완주 → (NEXT) 닉네임 팝업 → 종료(전체 순위) → 표지

표지 오른쪽 위의 작은 **RANKING** 버튼을 누르면 전체 순위(상위 10명)가 팝업으로 뜹니다.

- **조종**: iPad를 들고 가고 싶은 방향을 바라보면 기체가 그쪽으로 향합니다(위/아래도 가능).
  센서가 없으면 화면을 드래그해 시야를 돌립니다.
- **가속**: 화면(마우스 왼쪽)을 누르고 있는 동안 가속, 떼면 감속해 멈춥니다. 데스크톱은 Space 또는 ↑도 가능.
- **메뉴**: 체험 중 화면을 세 손가락으로 동시에 터치(데스크톱 Esc)하면 처음으로/계속하기 메뉴가 뜹니다. 양손 엄지로 누르며 주행해도 열리지 않습니다.
- **출발 전 안내**: 안내 문장(거치대에서 꺼내기, 1번, 2번)은 자동으로 넘어가고, 화면을 터치하면 바로 다음 안내로 넘어갑니다.
- 코스는 완만한 S자 곡선입니다. 체크포인트 5개를 순서대로 지나 결승선(F)에 닿으면 완주입니다.
  링 안이 아니어도 링이 놓인 면을 지나가기만 하면 통과로 칩니다. 20초 넘게 다음 체크포인트를 못 지나면
  HUD에 "체크포인트를 통과하세요"가 깜빡입니다.
- **자동 복귀**: 레이스 중 산소나 배터리가 0%가 되면 안내 없이 표지로 돌아갑니다. 15초 넘게 화면을 누르지 않으면
  산소가 빠르게 줄어 약 30초 뒤 0%가 됩니다(방치 방지). 종료 화면은 1분 뒤 자동으로 표지로 돌아갑니다.

## 체험 기록 저장 (Upstash Redis)

완주하면 기록(시간·체크포인트·거리·최고 속도)이 서버에 저장되고, 완주 화면에 전체 순위가 뜹니다.
NEXT를 누르면 닉네임 팝업이 뜨고(건너뛰기 가능), 저장하거나 건너뛰면 종료 화면 순위표로 넘어갑니다.

1. Vercel 대시보드 → 프로젝트 → **Storage** → **Create Database** → **Upstash for Redis**(무료 플랜) → 이 프로젝트에 연결.
   `KV_REST_API_URL`, `KV_REST_API_TOKEN` 환경 변수가 자동으로 들어갑니다.
2. 다시 배포(Deployments → Redeploy, 또는 GitHub에 푸시)하면 기록 저장이 켜집니다.
3. 로컬에서 실제 DB를 쓰려면 같은 값을 `.env.local`에 넣습니다. 없으면 개발 서버는 메모리에 저장합니다(재시작 시 사라짐).

| API | 용도 |
|---|---|
| `GET /api/records?limit=10` | 순위표 (빠른 순, 최대 100) |
| `GET /api/records?spread=4` | 레이스 상대용: 전체 순위 20·40·60·80% 지점 기록 + 1위(`best`) |
| `POST /api/records` | 완주 기록 저장 → 자동 이름 `PILOT #001`, 순위 반환 |
| `PATCH /api/records/<id>` | 닉네임 등록 (저장 후 30분 안, 최대 12자) |

저장된 기록은 Upstash 콘솔의 Data Browser나 `/api/records?limit=100`에서 볼 수 있습니다.
배포 환경에 DB가 연결되지 않았으면 기록 패널이 숨겨지고 체험은 그대로 진행됩니다.

## 디버그 패널

레이스 중 화면 **우상단 모서리를 빠르게 3번 탭**하면 열립니다.
FPS, 시야/위치 값, 입력 모드 전환, 정면 재보정, **자동 조종**(다음 체크포인트로 저절로 진행 — 리허설·성능 확인용)을 제공합니다.
