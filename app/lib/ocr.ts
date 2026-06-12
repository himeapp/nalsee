export type OcrResult = {
  altitude: number | null;
  raw: string;
  confidence: 'high' | 'medium' | 'low';
  reasons: string[];
};

const ALTITUDE_RE = /(?:해발|고도|elev[a-z.]*|altitude)[\s.:]*(\d{2,4})\s*m?/i;
const NUMBER_RE = /(\d{2,4})\s*m/gi;
const KOREAN_RANGE = { min: 50, max: 2200 };

export function extractAltitude(text: string): OcrResult {
  const normalized = text.replace(/\s+/g, ' ').trim();

  const explicit = normalized.match(ALTITUDE_RE);
  if (explicit) {
    const n = parseInt(explicit[1], 10);
    if (inRange(n)) {
      return {
        altitude: n,
        raw: explicit[0],
        confidence: 'high',
        reasons: ['"해발/고도/elev" 키워드 매칭'],
      };
    }
  }

  const candidates: number[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(NUMBER_RE.source, NUMBER_RE.flags);
  while ((m = re.exec(normalized)) !== null) {
    const n = parseInt(m[1], 10);
    if (inRange(n)) candidates.push(n);
  }

  if (candidates.length === 1) {
    return {
      altitude: candidates[0],
      raw: String(candidates[0]),
      confidence: 'medium',
      reasons: ['단일 m 단위 숫자 발견'],
    };
  }

  if (candidates.length > 1) {
    const sorted = [...candidates].sort((a, b) => b - a);
    return {
      altitude: sorted[0],
      raw: String(sorted[0]),
      confidence: 'low',
      reasons: ['여러 후보 — 가장 큰 값 선택', `후보: ${candidates.join(', ')}`],
    };
  }

  return {
    altitude: null,
    raw: '',
    confidence: 'low',
    reasons: ['고도 후보 없음 — 수동 입력 필요'],
  };
}

function inRange(n: number): boolean {
  return n >= KOREAN_RANGE.min && n <= KOREAN_RANGE.max;
}

export const SAMPLE_OCR_TEXTS = [
  '해발 850m',
  '현재위치 1280m 정상',
  '대청봉 1708m 안내',
  'Elev. 1240 m',
  '고도: 633',
  '거리 200m 시간 30분',
];
