import { router } from 'expo-router';
import {
  QA_SCENARIOS,
  type QaPriority,
  type QaScenario,
} from './qa-scenarios-data';

const PRIORITY_ORDER: QaPriority[] = ['P0', 'P1', 'P2'];

export function sortedScenarios(): QaScenario[] {
  return [...QA_SCENARIOS].sort((a, b) => {
    const pa = PRIORITY_ORDER.indexOf(a.priority);
    const pb = PRIORITY_ORDER.indexOf(b.priority);
    if (pa !== pb) return pa - pb;
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.id.localeCompare(b.id);
  });
}

export function findNextPending(
  results: Record<string, { status: 'pass' | 'fail' | 'skip' } | undefined>,
  currentId?: string | null,
): QaScenario | null {
  const sorted = sortedScenarios();
  const startIndex = currentId
    ? sorted.findIndex((s) => s.id === currentId) + 1
    : 0;
  for (let i = startIndex; i < sorted.length; i++) {
    const s = sorted[i];
    if (!results[s.id]) return s;
  }
  for (let i = 0; i < startIndex; i++) {
    const s = sorted[i];
    if (!results[s.id]) return s;
  }
  return null;
}

type Dispatch = (action: any) => void;

export function applyScenarioSetup(scenario: QaScenario, dispatch: Dispatch): void {
  const setup = scenario.setup;

  if (setup.timeOffsetSec !== undefined) {
    dispatch({ type: 'SET_QA_TIME_OFFSET', offsetMs: setup.timeOffsetSec * 1000 });
  }

  if (setup.seed) {
    dispatch({ type: 'APPLY_SEED', key: setup.seed });
  }

  if (setup.pressureScenario) {
    dispatch({ type: 'SET_QA_PRESSURE', scenario: setup.pressureScenario });
  }

  if (setup.locationPreset) {
    dispatch({ type: 'SET_QA_LOCATION', preset: setup.locationPreset });
  }

  if (setup.batteryOverride !== undefined) {
    dispatch({ type: 'SET_QA_BATTERY', value: setup.batteryOverride });
  }
}

export function startWalkthroughAt(
  scenario: QaScenario,
  dispatch: Dispatch,
): void {
  applyScenarioSetup(scenario, dispatch);
  dispatch({ type: 'START_WALKTHROUGH', scenarioId: scenario.id });
  setTimeout(() => {
    router.replace(scenario.setup.navigateTo as never);
  }, 50);
}
