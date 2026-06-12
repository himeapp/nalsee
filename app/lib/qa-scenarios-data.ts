import type { LocationPresetKey, PressureScenarioName, SeedScenarioKey } from './qa';

export type QaPriority = 'P0' | 'P1' | 'P2';
export type QaCategory = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type QaSetup = {
  seed?: SeedScenarioKey;
  pressureScenario?: PressureScenarioName;
  locationPreset?: LocationPresetKey;
  batteryOverride?: number | null;
  timeOffsetSec?: number;
  navigateTo: string;
};

export type QaScenario = {
  id: string;
  category: QaCategory;
  priority: QaPriority;
  title: string;
  setup: QaSetup;
  checks: string[];
  negativeChecks?: string[];
  hint?: string;
};

export const QA_CATEGORY_LABELS: Record<QaCategory, string> = {
  A: '기상 흐름',
  B: '시각 의존',
  C: '캘리브레이션',
  D: '종주 모드',
  E: '응급·복원',
  F: '센서·환경',
};

export const QA_SCENARIOS: QaScenario[] = [
  // A. 기상 흐름
  {
    id: 'A1',
    category: 'A',
    priority: 'P0',
    title: '기상 안정 (양호)',
    setup: {
      seed: 'midhike_day',
      pressureScenario: 'stable',
      navigateTo: '/main',
    },
    checks: [
      '상단 라벨: 주황 "남은 햇빛"',
      '큰 숫자: 일몰까지 시간 (3:00 이상)',
      '상태 도형: ▲ 초록 삼각형',
      '상태 라벨: "양호"',
      '안전 가이드: "계획대로 진행"',
      '타임라인: 초록 채움',
      '기압 그래프: 거의 수평',
    ],
    negativeChecks: ['전체 경고 화면', '햅틱 진동'],
  },
  {
    id: 'A2',
    category: 'A',
    priority: 'P1',
    title: '완만 하강 (주의)',
    setup: {
      seed: 'midhike_day',
      pressureScenario: 'slow_fall',
      navigateTo: '/main',
    },
    checks: [
      '상태 도형: ◆ 노랑 마름모',
      '상태 라벨: "서두르세요"',
      '안전 가이드: "능선·정상부 빠르게"',
      '타임라인 채움 색: 노랑',
      '기압 그래프 우측이 좌측보다 낮음',
    ],
    negativeChecks: ['전체 경고 화면'],
  },
  {
    id: 'A3',
    category: 'A',
    priority: 'P0',
    title: '급강하 (위험)',
    setup: {
      seed: 'midhike_day',
      pressureScenario: 'fast_fall',
      navigateTo: '/main',
    },
    checks: [
      '화면 전체 빨강 배경',
      '상단: "긴급" 표시',
      '큰 글자: "지금" + "하산"',
      '흰 원형 ● 아이콘',
      '[확인했습니다] + [응급 카드] 버튼',
      '진입 시 햅틱 1회 (warning)',
    ],
    negativeChecks: ['일반 메인 레이아웃 노출', '양호/주의 색상'],
  },
  {
    id: 'A4',
    category: 'A',
    priority: 'P1',
    title: '회복 — 양호 복귀',
    setup: {
      seed: 'midhike_day',
      pressureScenario: 'recovering',
      navigateTo: '/main',
    },
    checks: [
      '초기 상태: ◆ 주의 또는 ● 위험',
      'QA 도구에서 +1h 점프 시 상태 호전 확인',
      '타임라인 색상 전환 확인',
    ],
    hint: '진입 후 /qa로 가서 +1h 버튼을 몇 번 눌러보세요',
  },

  // B. 시각 의존
  {
    id: 'B1',
    category: 'B',
    priority: 'P1',
    title: '마지노선 30분 전',
    setup: {
      seed: 'near_deadline_day',
      navigateTo: '/main',
    },
    checks: [
      '상태는 양호 또는 주의',
      '타임라인 마커가 진행 위치에 매우 가까움',
      '"하산 시작 권장 HH:MM" 표시',
    ],
    hint: '시드 적용 시 시각이 권장 하산 15분 전으로 설정됨',
  },
  {
    id: 'B3',
    category: 'B',
    priority: 'P0',
    title: '마지노선 경과 + 위험',
    setup: {
      seed: 'midhike_day',
      pressureScenario: 'fast_fall',
      navigateTo: '/main',
    },
    checks: [
      '전체 경고 화면 자동 진입',
      'Detail에 "마지노선" 또는 "강수" 단어 포함',
      '햅틱 발현',
    ],
  },
  {
    id: 'B4',
    category: 'B',
    priority: 'P0',
    title: '야간 모드 자동 전환',
    setup: {
      seed: 'midhike_day',
      navigateTo: '/main',
    },
    checks: [
      '배경: 순흑 검정',
      '글자: 적색',
      '큰 숫자: 현재 시각 (HH:MM)',
      '일출 시각 표시',
      '상태 도형: 외곽선만 (채움 없음)',
      '표지판 버튼: 흰 배경 + 검정 글자',
    ],
    hint: '진입 후 /qa → "일몰 +30분" 시각 점프 적용',
  },

  // C. 캘리브레이션
  {
    id: 'C1',
    category: 'C',
    priority: 'P0',
    title: 'OCR 명시 키워드 (높음)',
    setup: {
      navigateTo: '/confirm-ocr?altitude=850&confidence=high&raw=%ED%95%B4%EB%B0%9C+850m',
    },
    checks: [
      '인식 결과 큰 숫자: 850 m',
      '신뢰도: "신뢰도 높음"',
      'raw 텍스트 "해발 850m" 표시',
      '[🎤 수정] + [확인] 버튼',
      '하단 "직접 입력" 링크',
    ],
  },
  {
    id: 'C2',
    category: 'C',
    priority: 'P1',
    title: 'OCR 모호 (다중 후보)',
    setup: {
      navigateTo: '/confirm-ocr?altitude=1280&confidence=low&raw=%EA%B1%B0%EB%A6%AC+200m+%EC%A0%95%EC%83%81+1280m',
    },
    checks: [
      '결과: 1280 m',
      '신뢰도: "신뢰도 낮음"',
      'raw 텍스트에 "200m"와 "1280m" 모두 포함',
    ],
  },
  {
    id: 'C3',
    category: 'C',
    priority: 'P1',
    title: 'OCR 실패',
    setup: {
      navigateTo: '/confirm-ocr?confidence=low&raw=%ED%91%9C%EC%A7%80%ED%8C%90%EC%9D%B4+%ED%9D%90%EB%A6%BC',
    },
    checks: [
      '큰 자리: "인식 실패" (회색)',
      '안내: "직접 입력 또는 음성으로 보정"',
    ],
  },
  {
    id: 'C4',
    category: 'C',
    priority: 'P1',
    title: '음성 수정 동작',
    setup: {
      navigateTo: '/voice-correct?altitude=850',
    },
    checks: [
      '다크 배경, 마이크 SVG 주황',
      '"탭하여 말하기" 안내',
      '탭 시 햅틱 + 듣고 있어요',
      '9개 막대 파형 애니메이션',
      '2.5초 후 결과 표시',
      '[🎤 다시] + [확인] 노출',
    ],
  },
  {
    id: 'C5',
    category: 'C',
    priority: 'P0',
    title: '직접 입력 (Stepper)',
    setup: {
      navigateTo: '/manual-altitude?initial=500',
    },
    checks: [
      '큰 숫자 110pt 중앙',
      '[−100] [−10] [−1] / [+1] [+10] [+100] 6버튼',
      '각 탭마다 햅틱 light',
      '0 미만 / 3000 초과 안 됨',
      '[확인] 시 메인으로',
    ],
  },

  // D. 종주
  {
    id: 'D1',
    category: 'D',
    priority: 'P1',
    title: '종주 1일차',
    setup: {
      seed: 'fresh_start_through',
      navigateTo: '/main',
    },
    checks: [
      '상단: "종주 · 1일차"',
      '"다음 대피소까지" 큰 숫자',
      '도착 시각 + 일몰 표시',
      '"내일 일출" 표시',
    ],
  },
  {
    id: 'D2',
    category: 'D',
    priority: 'P2',
    title: '종주 3일차',
    setup: {
      seed: 'day3_through',
      navigateTo: '/main',
    },
    checks: ['상단: "종주 · 3일차"'],
  },

  // E. 응급·복원
  {
    id: 'E1',
    category: 'E',
    priority: 'P1',
    title: '응급 카드 — 일반',
    setup: {
      seed: 'midhike_day',
      navigateTo: '/emergency',
    },
    checks: [
      '제목 "⚠ 응급 정보"',
      '현재 고도 (주황 강조)',
      '현재 시각, 마지막 위치/시각',
      '배터리 %',
      '산행 시작 시각',
      '기압 / 3h 변화',
      '일몰 시각',
    ],
  },
  {
    id: 'E1b',
    category: 'E',
    priority: 'P2',
    title: '응급 카드 — 저배터리 5%',
    setup: {
      seed: 'emergency',
      navigateTo: '/emergency',
    },
    checks: ['배터리 셀: 5% 또는 8% 표시'],
    hint: 'emergency 시드는 배터리 mock 8%로 설정',
  },
  {
    id: 'E2',
    category: 'E',
    priority: 'P0',
    title: '앱 재시작 후 자동 복귀',
    setup: {
      seed: 'midhike_day',
      navigateTo: '/main',
    },
    checks: [
      '메인 화면 진입 확인 (체크포인트 ≥1)',
      '여기서 앱 강제 종료 후 재실행 시 곧장 /main 으로 진입',
      '(이 시나리오는 자동 검증 어려움, 수동 확인)',
    ],
    hint: '시나리오 통과 표시 후 앱 강제 종료 → 다시 실행하여 /main으로 직행하는지 확인',
  },
  {
    id: 'E3',
    category: 'E',
    priority: 'P1',
    title: '산행 초기화',
    setup: {
      navigateTo: '/settings',
    },
    checks: [
      '[현재 산행 초기화] 버튼 누르면 Alert 표시',
      '[초기화] 시 / 로 이동',
      '재진입 시 모드 미설정 상태',
    ],
  },

  // F. 센서·환경
  {
    id: 'F2',
    category: 'F',
    priority: 'P2',
    title: '위치 프리셋 변경',
    setup: {
      seed: 'midhike_day',
      locationPreset: 'halla',
      navigateTo: '/main',
    },
    checks: [
      '한라산 위치 → 일몰 시각 약 19:20 부근 (서울보다 늦음)',
      '권장 하산 시각 재계산',
      '/settings 좌표 33.36, 126.52',
    ],
    hint: '/settings 진입해 좌표 직접 확인',
  },
  {
    id: 'F3',
    category: 'F',
    priority: 'P2',
    title: '배터리 mock 표시',
    setup: {
      seed: 'midhike_day',
      batteryOverride: 0.05,
      navigateTo: '/emergency',
    },
    checks: ['배터리 셀: 5% 표시'],
  },
];

export function getScenarioById(id: string): QaScenario | undefined {
  return QA_SCENARIOS.find((s) => s.id === id);
}

export function getScenariosByPriority(priority: QaPriority): QaScenario[] {
  return QA_SCENARIOS.filter((s) => s.priority === priority);
}

export function getScenariosByCategory(category: QaCategory): QaScenario[] {
  return QA_SCENARIOS.filter((s) => s.category === category);
}
