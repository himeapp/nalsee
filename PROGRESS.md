# TrailKeeper — 진행 상황

> 2026-05-21 야간 자동 작업 결과

## ✅ 작동하는 것 (Expo Go에서 즉시 확인 가능)

### 화면 (13개)
- `/` 모드 선택 (당일/종주)
- `/calibrate` 시작점 캘리브레이션
- `/main` 메인 (당일 — 양호/주의 자동 표시, 야간 모드 자동 전환, 위험 시 전체 경고 화면)
- `/main` 메인 (종주 — 모드 선택에 따라 자동 분기)
- `/camera` 카메라 뷰파인더 (expo-camera, 권한 처리 포함)
- `/confirm-ocr` OCR 결과 확인
- `/voice-correct` 음성 수정 (애니메이션 파형 포함)
- `/manual-altitude` 직접 입력 (글러브 친화 ±1/±10/±100 stepper)
- `/emergency` 응급 카드 (현재 고도·시각·기압·배터리 등 단일 화면)
- `/demo` 데모 — 모든 화면 + 상태 강제 진입 (양호/주의/위험/야간)
- `/settings` 설정 — 센서 상태, 위치, 산행 데이터 초기화
- `/qa` **QA 도구** — 시계 오버라이드, 기압 시나리오, 위치 프리셋, 배터리 mock, 시드, OCR 샘플, 알고리즘 인스펙터

### 알고리즘 (모두 오프라인)
- **`lib/zambretti.ts`** — 3시간 기압 추세 기반 5단계 분류 + 양호/주의/위험 자동 판정 + 26코드 클래식 Zambretti
- **`lib/astronomy.ts`** — `suncalc` 기반 일출/일몰/시민박명 계산
- **`lib/naismith.ts`** — 등반·하산 시간 + 안전 버퍼 + 사용자 페이스 학습 + 권장 하산 시작 시각
- **`lib/pressure.ts`** — 기압계 훅 (실기기 또는 시뮬레이터 자동 폴백)
- **`lib/store.tsx`** — 앱 전역 상태 + AsyncStorage 영속화 (앱 재시작 후에도 24시간 이내 산행 이어감)
- **`lib/persistence.ts`** — debounced AsyncStorage 저장
- **`lib/useNightMode.ts`** — 일몰/일출 기반 자동 야간 모드
- **`lib/ocr.ts`** — 표지판 텍스트 → 고도 추출 패턴 매처 (해발/고도/Elev 키워드, 단일/다중 후보 처리)
- **`lib/guides.ts`** — 상태별 안전 조치 권고 (당일/종주 분기)

### 데이터 흐름
- 기압계 실시간 구독 → 15초마다 시계열 저장 (최근 96개 = 24시간)
- 체크포인트 보정 시 기준 기압 기록 → 이후 기압 변화로 고도 추정 (`Δh = -8.4 × Δp`)
- 일출~일몰 진행률 + 권장 하산 시각 마커를 메인 화면 타임라인에 시각화

### QA / 산에 안 가고 검증 (NEW)
- **시계 오버라이드**: ±1h/+15분 chip + 특정 시각 점프 + 권장하산/일몰 기준 점프
- **기압 시나리오 6종**: 실시간/안정/완만 상승/완만 하강/급강하/회복 — 1탭에 6시간 이력 생성
- **위치 프리셋 4종**: 도봉산/설악산/지리산/한라산 — 위도별 일몰 차이 검증
- **배터리 mock**: 5/15/50/95% — 응급 카드 표시 검증
- **시나리오 시드 6종**: 막 시작/산행 중/마지노선 임박/종주 시작/종주 3일차/응급 — 1탭에 모드+체크포인트+시간+기압 통째 설정
- **OCR 샘플 6종**: 명시 키워드/영문/단일/다중/실패/범위초과 — 1탭에 confirm-ocr 직행
- **알고리즘 인스펙터**: Zambretti·Naismith·천문·오버라이드 상태 실시간 표시 → "이 결과가 왜 나왔나" 검증

### 안전 알림
- 위험 상태 진입 시 `expo-haptics` warning 진동 발생
- 화면 전체가 경고색 + "지금 하산" 큰 글자

### 검증
- TypeScript strict 통과 (`npm run typecheck`)
- ESLint 통과 (`npm run lint`)
- 알고리즘 스모크 테스트 20개 통과 (`npm run test:smoke`)
- 웹 번들 빌드 성공 (13개 라우트, 2.0MB)
- **QA 시나리오 문서** [qa-scenarios.md](qa-scenarios.md) — 22개 시나리오, 각각 점검사항·기대값 명시

## 🚧 Stub (dev build 필요)

다음 기능들은 Expo Go 한계로 mock 처리. 진짜 동작은 EAS dev build 필요:

| 기능 | 현재 동작 | 진짜 구현 방법 |
|---|---|---|
| 표지판 OCR | 샘플 텍스트 6개 중 랜덤 → 진짜 `extractAltitude()` 호출 → confirm-ocr 화면에 신뢰도 표시 | Apple Vision (iOS) / Google ML Kit (Android)이 텍스트를 뽑아내면 그대로 같은 패턴 매처에 흘려보내면 됨 |
| 음성 인식 | 2.5초 후 mock 결과(±10m 변화) | iOS `SFSpeechRecognizer` / Android `SpeechRecognizer` 또는 Vosk |
| 백그라운드 기압 로깅 | 앱 켜져있을 때만 샘플링 | `expo-task-manager` + `expo-background-fetch` |
| 영속화 | AsyncStorage로 mode·체크포인트·기압 시계열 모두 저장됨 (24h 이내 자동 복원) | SQLite로 다일 이력·여러 산행 분리 — `expo-sqlite` 추후 |
| 음성 안내(TTS) | 진동만 | `expo-speech.speak('지금 하산하세요')` |

## 📁 파일 구조

```
/Users/hime/nalsee/
├── spec.md                       ← 스펙
├── mockups.html                  ← UI 목업 (확정)
├── PROGRESS.md                   ← 이 파일
└── app/
    ├── app/
    │   ├── _layout.tsx           ← StoreProvider + Stack
    │   ├── index.tsx             ← 모드 선택
    │   ├── calibrate.tsx         ← 시작점 보정
    │   ├── main.tsx              ← 메인 (당일·종주·야간·위험 통합)
    │   ├── camera.tsx            ← 카메라 뷰파인더
    │   ├── confirm-ocr.tsx       ← OCR 확인
    │   ├── voice-correct.tsx     ← 음성 수정
    │   ├── manual-altitude.tsx   ← 글러브 친화 stepper
    │   ├── emergency.tsx         ← 응급 카드
    │   ├── settings.tsx          ← 설정·초기화
    │   ├── demo.tsx              ← 모든 화면 + 상태 강제 진입
    │   └── qa.tsx                ← QA 컨트롤 패널
    ├── components/
    │   ├── Screen.tsx            ← 4가지 variant 래퍼 (light/dark/alert/night)
    │   ├── StatusShape.tsx       ← ▲◆● SVG
    │   ├── Button.tsx            ← 햅틱 통합 버튼 (4가지 variant)
    │   ├── Timeline.tsx          ← 진행도 바
    │   └── Block.tsx             ← 정보 블록 (구분선 자동)
    ├── constants/
    │   └── theme.ts              ← 디자인 토큰 (색·타이포·간격)
    └── lib/
        ├── zambretti.ts          ← 기상 예측 알고리즘
        ├── astronomy.ts          ← 천문 계산
        ├── naismith.ts           ← 페이스·하산 시간
        ├── pressure.ts           ← 기압계 훅
        ├── store.tsx             ← React Context 상태 + QA 슬라이스
        ├── persistence.ts        ← debounced AsyncStorage 래퍼
        ├── useNightMode.ts       ← 야간 자동 전환
        ├── useEffectiveNow.ts    ← QA 시계 오버라이드 반영
        ├── ocr.ts                ← 표지판 텍스트 → 고도 추출
        ├── guides.ts             ← 상태별 안전 가이드 메시지
        ├── qa.ts                 ← 시나리오·시드·OCR 샘플 정의
        └── __tests__/
            └── smoke.ts          ← 20개 스모크 테스트
```

## 🎯 실기기 확인 방법

```bash
cd /Users/hime/nalsee/app
npx expo start
```

→ QR 스캔 (Expo Go 앱) → 즉시 폰에서 확인

**처음 흐름**: 모드 선택 → 시작점 보정에서 "건너뛰기" 또는 "표지판 찍기" → 메인 화면.

**모든 화면 빠르게 보기**: 메인 화면 상단 라벨("남은 햇빛")을 **길게 누르면 데모 화면**으로 이동.

**상태 변화 직접 확인**: 데모 화면 "상태 강제" 섹션에서 양호/주의/위험/야간 메인 화면을 바로 띄울 수 있음. 실기기 기압계는 안정적이라 진짜 상태 변화는 천천히 일어나므로 디자인 확인은 강제 모드 활용.

**산행 이어가기**: 앱을 닫았다 다시 열어도 24시간 이내라면 모드·체크포인트·기압 이력 그대로 복원됨.

## 🔜 다음 작업 제안 (우선순위순)

1. **실기기에서 직접 사용해보기** — 한 시간 산행해서 UX 평가
2. **백그라운드 기압 로깅** (`expo-task-manager`) — 앱이 꺼져 있어도 추적
3. **SQLite 영속화** — 앱 재시작 후에도 산행 이력 유지
4. **EAS dev build 설정** — OCR·음성 인식 진짜 구현
5. **알림 (강수 임박, 하산 시작)** — `expo-notifications`
6. **체크포인트 사이 페이스 학습 강화** — 다일 산행 시 피로 누적 반영
7. **활동별 가이드(룰 엔진)** — 등산/캠핑/낚시 시나리오별 권고
8. **다국어** — 일본·유럽 표지판 OCR

## ⚠️ 알려진 한계

- iOS 시뮬레이터에는 기압계가 없음 → 자동으로 mock 모드로 폴백 (`pressure.ts`에서 처리)
- 위치는 현재 서울 좌표 하드코딩 (`DEFAULT_LOCATION` in `astronomy.ts`) — 추후 GPS 1회 픽스로 자동 설정 예정
- 카메라 권한 거부 시 대체 흐름(직접 입력) 미구현 — 추후 필요
