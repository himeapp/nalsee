import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Block } from '@/components/Block';
import { Button } from '@/components/Button';
import { PressureGraph } from '@/components/PressureGraph';
import { Screen } from '@/components/Screen';
import { StatusShape } from '@/components/StatusShape';
import { Timeline } from '@/components/Timeline';
import { Colors, Spacing, Type } from '@/constants/theme';
import { formatClock, formatDuration, msUntil } from '@/lib/astronomy';
import { safetyAdvice } from '@/lib/guides';
import { recommendedDescentStart } from '@/lib/naismith';
import { useStore } from '@/lib/store';
import { useEffectiveNow } from '@/lib/useEffectiveNow';
import { useNightMode } from '@/lib/useNightMode';
import { forecast, type Forecast } from '@/lib/zambretti';

type ForcedLevel = Forecast['level'] | undefined;

function applyForcedLevel(base: Forecast, forced: ForcedLevel): Forecast {
  if (!forced) return base;
  if (forced === 'good') return { ...base, level: 'good', headline: '양호', detail: '데모 모드 · 강제 양호' };
  if (forced === 'caution') return { ...base, level: 'caution', headline: '주의', detail: '데모 모드 · 강제 주의' };
  return { ...base, level: 'danger', headline: '강수 임박', detail: '데모 모드 · 강제 위험', hoursToRain: 1 };
}

export default function Main() {
  const { state, sun } = useStore();
  const isNight = useNightMode();
  const isThrough = state.mode === 'through';
  const params = useLocalSearchParams<{ force?: string; night?: string }>();
  const forced = (params.force as ForcedLevel) ?? undefined;
  const forceNight = params.night === '1';

  const now = useEffectiveNow();

  const baseForecast = useMemo(
    () => forecast(state.pressureSamples, now.getTime()),
    [state.pressureSamples, now],
  );
  const f = useMemo(() => applyForcedLevel(baseForecast, forced), [baseForecast, forced]);
  const advice = useMemo(
    () => safetyAdvice(f.level, isThrough ? 'through' : 'day'),
    [f.level, isThrough],
  );

  const trailhead = state.trailheadAltitude ?? 100;
  const altitude = Math.round(state.currentAltitude ?? trailhead);

  const recommended = useMemo(
    () => recommendedDescentStart(sun.sunset, altitude, trailhead, state.checkpoints),
    [sun.sunset, altitude, trailhead, state.checkpoints],
  );

  const dayLightMs = sun.dusk.getTime() - sun.dawn.getTime();
  const elapsedSinceDawnMs = now.getTime() - sun.dawn.getTime();
  const progressFraction = Math.max(0, Math.min(1, elapsedSinceDawnMs / dayLightMs));

  const recommendFraction =
    (recommended.getTime() - sun.dawn.getTime()) / dayLightMs;

  const msToDusk = msUntil(sun.dusk, now);
  const msToRecommend = msUntil(recommended, now);

  const pastRecommend = msToRecommend < 0;
  const danger = f.level === 'danger' || (pastRecommend && msToDusk < 30 * 60 * 1000);

  useEffect(() => {
    if (danger) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  }, [danger]);

  if (danger) {
    return (
      <Screen variant="alert">
        <Text style={[styles.tinyHead, { color: 'rgba(255,255,255,0.85)' }]}>긴급</Text>
        <View style={{ flex: 1, justifyContent: 'center', gap: 24 }}>
          <StatusShape level="danger" size={88} outline={false} />
          <Text style={styles.alertHeadline}>지금{'\n'}하산</Text>
          <Text style={styles.alertSub}>
            {pastRecommend
              ? `하산 시작 ${formatDuration(-msToRecommend)} 경과`
              : '강수 임박 · 안전 마진 부족'}
          </Text>
        </View>
        <Button label="확인했습니다" variant="invert" onPress={() => {}} />
        <View style={{ height: Spacing.sm }} />
        <Button label="응급 카드" variant="outline" onPress={() => router.push('/emergency')} />
      </Screen>
    );
  }

  if (isThrough) {
    return <ThroughHikeMain />;
  }

  const effectiveNight = isNight || forceNight;
  const variant = effectiveNight ? 'night' : 'light';
  const baseColor = effectiveNight ? Colors.red : Colors.black;
  const subColor = effectiveNight ? Colors.red : Colors.gray500;
  const tinyColor = effectiveNight ? Colors.red : Colors.orange;

  return (
    <Screen variant={variant}>
      <Pressable onLongPress={() => router.push('/demo')}>
        <Text style={[styles.tinyHead, { color: tinyColor }]}>
          {isNight ? '야간 모드' : '남은 햇빛'}
        </Text>
      </Pressable>

      {effectiveNight ? (
        <>
          <Text style={[styles.mega, { color: baseColor }]}>{formatClock(now)}</Text>
          <Text style={[styles.micro, { color: subColor }]}>
            일출 {formatClock(sun.sunrise)}
          </Text>
        </>
      ) : (
        <>
          <Text style={[styles.mega, { color: baseColor }]}>
            {formatDurationHm(msToDusk)}
          </Text>
          <Timeline
            fraction={progressFraction}
            markerFraction={recommendFraction}
            level={f.level}
          />
          <Text style={[styles.micro, { color: subColor }]}>
            하산 시작 권장 {formatClock(recommended)}
          </Text>
        </>
      )}

      <Block variant={variant}>
        <View style={styles.statusRow}>
          <StatusShape
            level={f.level}
            size={64}
            outline={effectiveNight}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.statusLabel, { color: baseColor }]}>
              {labelFor(f.level)}
            </Text>
            <Text style={[styles.adviceText, { color: baseColor }]} numberOfLines={2}>
              {advice.primary}
            </Text>
          </View>
        </View>
        <Text style={[styles.note, { color: subColor }]}>{f.detail}</Text>
      </Block>

      <Block variant={variant}>
        <Text style={[styles.huge, { color: baseColor }]}>
          {altitude}
          <Text style={styles.unit}> m</Text>
        </Text>
        <Text style={[styles.micro, { color: subColor }]}>
          현재 고도
          {state.trailheadName ? ` · ${state.trailheadName}` : ''}
        </Text>
      </Block>

      <Pressable onLongPress={() => router.push('/settings')}>
        <Block variant={variant}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[styles.micro, { color: subColor, marginTop: 0 }]}>기압 6시간</Text>
            <Text style={[styles.micro, { color: subColor, marginTop: 0 }]}>
              {state.livePressure ? `${state.livePressure.toFixed(1)} hPa` : '-'}
            </Text>
          </View>
          <PressureGraph samples={state.pressureSamples} width={280} height={48} variant={variant} />
        </Block>
      </Pressable>

      <View style={styles.spacer} />
      <Button
        label="표지판"
        icon="📷"
        variant={effectiveNight ? 'invert' : 'primary'}
        onPress={() => router.push('/camera')}
      />
    </Screen>
  );
}

function ThroughHikeMain() {
  const { state, sun } = useStore();
  const now = useEffectiveNow();

  const f = useMemo(() => forecast(state.pressureSamples, now.getTime()), [state.pressureSamples, now]);
  const dayNumber = state.startedAt
    ? Math.floor((now.getTime() - state.startedAt) / (24 * 3600 * 1000)) + 1
    : 1;

  const tomorrow = useMemo(() => {
    const t = new Date(sun.sunrise);
    t.setDate(t.getDate() + 1);
    return t;
  }, [sun.sunrise]);

  return (
    <Screen variant="light">
      <Text style={[styles.tinyHead, { color: Colors.orange }]}>
        종주 · {dayNumber}일차
      </Text>

      <Block variant="light" first>
        <Text style={[styles.micro, { color: Colors.gray500 }]}>다음 대피소까지</Text>
        <Text style={[styles.mega, { fontSize: 76, color: Colors.black }]}>2:40</Text>
        <Text style={[styles.micro, { color: Colors.gray500 }]}>
          도착 14:30 · 일몰 {formatClock(sun.sunset)}
        </Text>
      </Block>

      <Block variant="light">
        <View style={styles.statusRow}>
          <StatusShape level={f.level} size={56} />
          <Text style={[styles.med, { color: Colors.black }]}>
            {f.level === 'good' ? '진행 양호' : f.level === 'caution' ? '주의' : '위험'}
          </Text>
        </View>
        <Text style={[styles.note, { color: Colors.gray500 }]}>{f.detail}</Text>
      </Block>

      <Block variant="light">
        <Text style={[styles.micro, { color: Colors.gray500 }]}>내일 일출</Text>
        <Text style={[styles.big, { color: Colors.black }]}>{formatClock(tomorrow)}</Text>
        <Text style={[styles.micro, { color: Colors.gray500, marginTop: 4 }]}>
          알람 04:30 예정
        </Text>
      </Block>

      <View style={styles.spacer} />
      <Button
        label="표지판"
        icon="📷"
        variant="primary"
        onPress={() => router.push('/camera')}
      />
      <View style={{ height: Spacing.sm }} />
      <Button label="응급 카드" variant="outline" onPress={() => router.push('/emergency')} />
    </Screen>
  );
}

function formatDurationHm(ms: number): string {
  if (ms < 0) return '0:00';
  const totalMinutes = Math.floor(ms / 60000);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}:${m.toString().padStart(2, '0')}`;
}

function labelFor(level: 'good' | 'caution' | 'danger'): string {
  if (level === 'caution') return '서두르세요';
  if (level === 'danger') return '위험';
  return '양호';
}

const styles = StyleSheet.create({
  tinyHead: { ...Type.micro, marginBottom: Spacing.sm },
  mega: { ...Type.mega },
  huge: { ...Type.huge },
  big: { ...Type.big },
  med: { ...Type.med, fontSize: 28, lineHeight: 32 },
  unit: { fontSize: 24, fontWeight: '700' },
  micro: { ...Type.micro, marginTop: 8 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  statusLabel: { fontSize: 32, fontWeight: '900', letterSpacing: -0.7, lineHeight: 34 },
  adviceText: { fontSize: 16, fontWeight: '800', marginTop: 4, lineHeight: 20 },
  note: { ...Type.small, marginTop: 12, lineHeight: 20 },
  spacer: { flex: 1 },
  alertHeadline: {
    fontSize: 72,
    fontWeight: '900',
    color: Colors.white,
    lineHeight: 72,
    letterSpacing: -2,
  },
  alertSub: { ...Type.med, color: Colors.white, fontSize: 22, lineHeight: 28 },
});
