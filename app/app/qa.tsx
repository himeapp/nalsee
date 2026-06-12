import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { Colors, Spacing, Type } from '@/constants/theme';
import { formatClock, formatDuration } from '@/lib/astronomy';
import { recommendedDescentStart, userPace, estimateDescent } from '@/lib/naismith';
import { useStore } from '@/lib/store';
import { useEffectiveNow } from '@/lib/useEffectiveNow';
import {
  LOCATION_PRESETS,
  OCR_SAMPLES,
  PRESSURE_SCENARIOS,
  SEED_SCENARIOS,
  type SeedScenarioKey,
} from '@/lib/qa';
import { extractAltitude } from '@/lib/ocr';
import { delta3Hours, forecast } from '@/lib/zambretti';

const HOUR = 3600 * 1000;
const MIN = 60 * 1000;

export default function Qa() {
  const { state, dispatch, sun } = useStore();
  const now = useEffectiveNow(1000);

  const f = useMemo(
    () => forecast(state.pressureSamples, now.getTime()),
    [state.pressureSamples, now],
  );
  const delta = delta3Hours(state.pressureSamples, now.getTime());
  const lastP = state.livePressure ?? state.pressureSamples.at(-1)?.pressure ?? 0;
  const altitude = state.currentAltitude ?? state.trailheadAltitude ?? 0;
  const trailhead = state.trailheadAltitude ?? 0;
  const pace = userPace(state.checkpoints);
  const descent = estimateDescent(altitude, trailhead, state.checkpoints);
  const recommended = recommendedDescentStart(sun.sunset, altitude, trailhead, state.checkpoints);

  const setTimeOffset = (offsetMs: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dispatch({ type: 'SET_QA_TIME_OFFSET', offsetMs });
  };

  const jumpToTime = (targetClock: number) => {
    const target = new Date();
    target.setHours(Math.floor(targetClock), Math.round((targetClock % 1) * 60), 0, 0);
    const offset = target.getTime() - Date.now();
    setTimeOffset(offset);
  };

  const jumpRelativeToSunset = (deltaMs: number) => {
    const target = sun.sunset.getTime() + deltaMs - state.qa.timeOffsetMs;
    setTimeOffset(target - Date.now());
  };

  const jumpToRecommendedDescent = (deltaMs: number) => {
    const target = recommended.getTime() + deltaMs - state.qa.timeOffsetMs;
    setTimeOffset(target - Date.now());
  };

  return (
    <Screen variant="light">
      <View style={styles.headerRow}>
        <Text style={styles.title}>QA 도구</Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.close}>닫기</Text>
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>
        <Banner state={state} now={now} sun={sun} forecastLevel={f.level} />

        <Section title="QA 실행">
          <Text style={styles.help}>
            한 번 시작하면 시나리오를 자동으로 셋업하고 화면 위에 체크리스트가 떠요.
          </Text>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: Colors.orange }]}
            onPress={() => {
              import('@/lib/qa-runner').then(({ findNextPending, startWalkthroughAt }) => {
                const next = findNextPending(state.qa.results, null);
                if (next) startWalkthroughAt(next, dispatch);
                else router.push('/qa-results' as never);
              });
            }}
          >
            <Text style={styles.primaryBtnText}>
              {Object.keys(state.qa.results).length === 0 ? '워크스루 시작' : '미실행부터 이어서'}
            </Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <Pressable style={styles.secondaryBtn} onPress={() => router.push('/qa-auto' as never)}>
              <Text style={styles.secondaryBtnText}>자동 검증</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={() => router.push('/qa-results' as never)}>
              <Text style={styles.secondaryBtnText}>결과 보기</Text>
            </Pressable>
          </View>
        </Section>

        <Section title="시계 오버라이드">
          <Text style={styles.help}>
            현재: {formatClock(now)} ({state.qa.timeOffsetMs === 0 ? '실시간' : `${formatDuration(state.qa.timeOffsetMs)} 오프셋`})
          </Text>
          <Row3>
            <Chip label="−1h" onPress={() => setTimeOffset(state.qa.timeOffsetMs - HOUR)} />
            <Chip label="−15분" onPress={() => setTimeOffset(state.qa.timeOffsetMs - 15 * MIN)} />
            <Chip label="실시간" onPress={() => setTimeOffset(0)} primary={state.qa.timeOffsetMs === 0} />
          </Row3>
          <Row3>
            <Chip label="+15분" onPress={() => setTimeOffset(state.qa.timeOffsetMs + 15 * MIN)} />
            <Chip label="+1h" onPress={() => setTimeOffset(state.qa.timeOffsetMs + HOUR)} />
            <Chip label="+3h" onPress={() => setTimeOffset(state.qa.timeOffsetMs + 3 * HOUR)} />
          </Row3>
          <Text style={styles.subhead}>특정 시각으로 점프</Text>
          <Row3>
            <Chip label="05:00" onPress={() => jumpToTime(5)} />
            <Chip label="13:00" onPress={() => jumpToTime(13)} />
            <Chip label="22:00" onPress={() => jumpToTime(22)} />
          </Row3>
          <Text style={styles.subhead}>핵심 시점으로 점프</Text>
          <Row3>
            <Chip label="권장하산 −30분" onPress={() => jumpToRecommendedDescent(-30 * MIN)} />
            <Chip label="권장하산 +5분" onPress={() => jumpToRecommendedDescent(5 * MIN)} />
            <Chip label="일몰 +30분" onPress={() => jumpRelativeToSunset(30 * MIN)} />
          </Row3>
        </Section>

        <Section title="기압 시나리오">
          {PRESSURE_SCENARIOS.map((s) => (
            <RadioRow
              key={s.key}
              label={s.label}
              desc={s.desc}
              selected={state.qa.pressureScenario === s.key}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                dispatch({ type: 'SET_QA_PRESSURE', scenario: s.key });
              }}
            />
          ))}
        </Section>

        <Section title="위치 프리셋">
          {LOCATION_PRESETS.map((p) => (
            <RadioRow
              key={p.key}
              label={p.name}
              desc={`${p.lat.toFixed(3)}, ${p.lon.toFixed(3)}`}
              selected={state.qa.locationPreset === p.key}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                dispatch({ type: 'SET_QA_LOCATION', preset: p.key });
              }}
            />
          ))}
        </Section>

        <Section title="배터리 오버라이드">
          <Text style={styles.help}>
            현재: {state.qa.batteryOverride != null
              ? `${Math.round(state.qa.batteryOverride * 100)}% (강제)`
              : '실제 배터리'}
          </Text>
          <Row3>
            <Chip label="5%" onPress={() => dispatch({ type: 'SET_QA_BATTERY', value: 0.05 })} />
            <Chip label="15%" onPress={() => dispatch({ type: 'SET_QA_BATTERY', value: 0.15 })} />
            <Chip label="50%" onPress={() => dispatch({ type: 'SET_QA_BATTERY', value: 0.5 })} />
          </Row3>
          <Row3>
            <Chip label="95%" onPress={() => dispatch({ type: 'SET_QA_BATTERY', value: 0.95 })} />
            <Chip label="실제" onPress={() => dispatch({ type: 'SET_QA_BATTERY', value: null })} primary={state.qa.batteryOverride === null} />
            <View style={{ flex: 1 }} />
          </Row3>
        </Section>

        <Section title="시나리오 시드">
          <Text style={styles.help}>
            한 번 탭하면 모드 + 체크포인트 + 시작 시각 + (옵션) 기압·배터리 동시 적용
          </Text>
          {SEED_SCENARIOS.map((s) => (
            <Pressable
              key={s.key}
              style={styles.seedRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                dispatch({ type: 'APPLY_SEED', key: s.key as SeedScenarioKey });
                router.replace('/main');
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.seedLabel}>{s.label}</Text>
                <Text style={styles.seedDesc}>{s.desc}</Text>
              </View>
              <Text style={styles.arrow}>→</Text>
            </Pressable>
          ))}
        </Section>

        <Section title="OCR 샘플">
          <Text style={styles.help}>
            진짜 카메라 없이 confirm-ocr 직행
          </Text>
          {OCR_SAMPLES.map((s, i) => {
            const result = extractAltitude(s.text);
            return (
              <Pressable
                key={i}
                style={styles.seedRow}
                onPress={() => {
                  router.push({
                    pathname: '/confirm-ocr',
                    params: {
                      altitude: result.altitude != null ? String(result.altitude) : '',
                      confidence: result.confidence,
                      raw: s.text,
                    },
                  });
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.seedLabel}>{s.label}</Text>
                  <Text style={styles.seedDesc} numberOfLines={1}>
                    &ldquo;{s.text}&rdquo; → {result.altitude ?? 'null'} ({result.confidence})
                  </Text>
                </View>
                <Text style={styles.arrow}>→</Text>
              </Pressable>
            );
          })}
        </Section>

        <Section title="알고리즘 인스펙터">
          <KV label="기압" value={`${lastP.toFixed(1)} hPa`} />
          <KV label="Δ3h" value={delta != null ? `${delta.toFixed(2)} hPa` : '-'} />
          <KV label="Trend" value={f.trend} />
          <KV label="Level" value={f.level} />
          <KV label="Headline" value={f.headline} />
          <Divider />
          <KV label="현재 고도" value={`${Math.round(altitude)} m`} />
          <KV label="시작 고도" value={`${trailhead} m`} />
          <KV label="잔여 하강" value={`${Math.max(0, Math.round(altitude - trailhead))} m`} />
          <KV
            label="페이스 (학습)"
            value={pace.metersPerMinute ? `${pace.metersPerMinute.toFixed(1)} m/min (${pace.confidence})` : '-'}
          />
          <KV
            label="하산 예상"
            value={descent.ms > 0 ? `${formatDuration(descent.ms)} (${descent.source})` : '-'}
          />
          <KV label="권장 하산" value={formatClock(recommended)} />
          <Divider />
          <KV label="위치" value={state.location.name} />
          <KV label="일출" value={formatClock(sun.sunrise)} />
          <KV label="일몰" value={formatClock(sun.sunset)} />
          <KV label="시민박명 끝" value={formatClock(sun.dusk)} />
          <Divider />
          <KV
            label="시각 오프셋"
            value={state.qa.timeOffsetMs === 0 ? '0 (실시간)' : formatDuration(state.qa.timeOffsetMs)}
          />
          <KV label="기압 시나리오" value={state.qa.pressureScenario} />
          <KV label="위치 프리셋" value={state.qa.locationPreset} />
          <KV
            label="배터리 override"
            value={state.qa.batteryOverride == null ? '실제' : `${Math.round(state.qa.batteryOverride * 100)}%`}
          />
          <KV label="체크포인트" value={`${state.checkpoints.length}개`} />
          <KV label="기압 샘플" value={`${state.pressureSamples.length}개`} />
        </Section>

        <Section title="초기화">
          <Pressable
            style={styles.resetBtn}
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              dispatch({ type: 'CLEAR_QA' });
            }}
          >
            <Text style={styles.resetText}>QA 오버라이드만 초기화</Text>
          </Pressable>
        </Section>
      </ScrollView>
    </Screen>
  );
}

function Banner({
  state,
  now,
  sun,
  forecastLevel,
}: {
  state: ReturnType<typeof useStore>['state'];
  now: Date;
  sun: ReturnType<typeof useStore>['sun'];
  forecastLevel: 'good' | 'caution' | 'danger';
}) {
  const overrides: string[] = [];
  if (state.qa.timeOffsetMs !== 0) overrides.push(`시간 ${formatDuration(state.qa.timeOffsetMs)}`);
  if (state.qa.pressureScenario !== 'live') overrides.push(`기압=${state.qa.pressureScenario}`);
  if (state.qa.locationPreset !== 'seoul') overrides.push(`위치=${state.qa.locationPreset}`);
  if (state.qa.batteryOverride != null) overrides.push(`배터리=${Math.round(state.qa.batteryOverride * 100)}%`);

  const msToSunset = sun.sunset.getTime() - now.getTime();
  const level = forecastLevel;
  const dot = level === 'good' ? '🟢' : level === 'caution' ? '🟡' : '🔴';

  return (
    <View style={styles.banner}>
      <Text style={styles.bannerLine}>
        {dot} {formatClock(now)} · 일몰까지 {formatDuration(msToSunset)}
      </Text>
      {overrides.length > 0 && (
        <Text style={styles.bannerOverrides}>오버라이드: {overrides.join(' · ')}</Text>
      )}
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Row3({ children }: { children: React.ReactNode }) {
  return <View style={styles.row3}>{children}</View>;
}

function Chip({ label, onPress, primary = false }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, primary && { backgroundColor: Colors.orange, borderColor: Colors.orange }]}
    >
      <Text style={[styles.chipText, primary && { color: Colors.white }]}>{label}</Text>
    </Pressable>
  );
}

function RadioRow({
  label,
  desc,
  selected,
  onPress,
}: {
  label: string;
  desc: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.radioRow, selected && styles.radioRowSelected]}>
      <View style={[styles.radioDot, selected && styles.radioDotSelected]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.radioLabel, selected && { color: Colors.orange }]}>{label}</Text>
        <Text style={styles.radioDesc}>{desc}</Text>
      </View>
    </Pressable>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={styles.kvValue}>{value}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: { ...Type.med, color: Colors.black },
  close: { ...Type.small, color: Colors.orange, textDecorationLine: 'underline' },

  banner: {
    backgroundColor: Colors.gray100,
    padding: 12,
    marginBottom: Spacing.md,
  },
  bannerLine: { ...Type.small, color: Colors.black },
  bannerOverrides: { ...Type.micro, color: Colors.orange, marginTop: 4 },

  section: { marginBottom: Spacing.lg },
  sectionTitle: {
    ...Type.micro,
    color: Colors.gray500,
    marginBottom: Spacing.sm,
  },
  subhead: {
    ...Type.micro,
    color: Colors.gray500,
    marginTop: Spacing.sm,
    marginBottom: 4,
  },
  help: { ...Type.small, color: Colors.gray500, marginBottom: 8 },

  row3: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  chip: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: Colors.black,
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.black,
  },

  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  radioRowSelected: {},
  radioDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
    borderColor: Colors.gray400,
  },
  radioDotSelected: {
    borderColor: Colors.orange,
    backgroundColor: Colors.orange,
  },
  radioLabel: { ...Type.small, fontSize: 16, color: Colors.black },
  radioDesc: { ...Type.micro, color: Colors.gray500, marginTop: 2 },

  seedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  seedLabel: { ...Type.small, fontSize: 16, color: Colors.black, fontWeight: '900' },
  seedDesc: { ...Type.micro, color: Colors.gray500, marginTop: 2 },
  arrow: { fontSize: 20, fontWeight: '900', color: Colors.orange },

  kv: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  kvLabel: { ...Type.small, color: Colors.gray500 },
  kvValue: { ...Type.small, color: Colors.black, fontWeight: '900' },
  divider: {
    height: 2,
    backgroundColor: Colors.black,
    marginVertical: Spacing.sm,
  },

  resetBtn: {
    paddingVertical: 16,
    borderWidth: 3,
    borderColor: Colors.red,
    alignItems: 'center',
  },
  resetText: { ...Type.med, color: Colors.red, fontSize: 16 },

  primaryBtn: {
    paddingVertical: 20,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.black,
  },
  primaryBtnText: { fontSize: 18, fontWeight: '900', color: Colors.white },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.black,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '900', color: Colors.black },
});
