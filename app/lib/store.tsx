import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import type { Checkpoint } from './naismith';
import type { PressureSample } from './zambretti';
import { DEFAULT_LOCATION, getSunInfo } from './astronomy';
import { useBarometer, seedMockHistory } from './pressure';
import { loadPersisted, savePersisted, type PersistedShape } from './persistence';
import {
  generatePressureScenario,
  getSeed,
  LOCATION_PRESETS,
  type LocationPresetKey,
  type PressureScenarioName,
  type SeedScenarioKey,
} from './qa';
import {
  loadResults,
  saveResults,
  clearResults,
  type QaResultMap,
  type QaResultStatus,
} from './qa-results';

export type Mode = 'day' | 'through' | null;

export type BarometerStatus = 'unknown' | 'available' | 'unavailable' | 'mocked';

export type QaState = {
  timeOffsetMs: number;
  pressureScenario: PressureScenarioName;
  locationPreset: LocationPresetKey;
  batteryOverride: number | null;
  walkthroughScenarioId: string | null;
  results: QaResultMap;
};

const initialQa: QaState = {
  timeOffsetMs: 0,
  pressureScenario: 'live',
  locationPreset: 'seoul',
  batteryOverride: null,
  walkthroughScenarioId: null,
  results: {},
};

type State = {
  mode: Mode;
  startedAt: number | null;
  trailheadAltitude: number | null;
  trailheadName: string | null;
  currentAltitude: number | null;
  checkpoints: Checkpoint[];
  location: { lat: number; lon: number; name: string };
  livePressure: number | null;
  pressureSamples: PressureSample[];
  barometerStatus: BarometerStatus;
  lastPressureAtCalibration: number | null;
  hydrated: boolean;
  qa: QaState;
};

type Action =
  | { type: 'SET_MODE'; mode: Mode }
  | { type: 'CALIBRATE'; altitude: number; pressure: number | null; label?: string }
  | { type: 'UPDATE_PRESSURE'; pressure: number; samples: PressureSample[]; status: BarometerStatus }
  | { type: 'HYDRATE'; data: PersistedShape | null }
  | { type: 'HYDRATE_QA_RESULTS'; results: QaResultMap }
  | { type: 'RESET' }
  | { type: 'SET_QA_TIME_OFFSET'; offsetMs: number }
  | { type: 'SET_QA_PRESSURE'; scenario: PressureScenarioName }
  | { type: 'SET_QA_LOCATION'; preset: LocationPresetKey }
  | { type: 'SET_QA_BATTERY'; value: number | null }
  | { type: 'APPLY_SEED'; key: SeedScenarioKey }
  | { type: 'START_WALKTHROUGH'; scenarioId: string }
  | { type: 'END_WALKTHROUGH' }
  | { type: 'MARK_SCENARIO'; scenarioId: string; status: QaResultStatus; note?: string }
  | { type: 'CLEAR_QA_RESULTS' }
  | { type: 'CLEAR_QA' };

function applyPressureScenario(state: State, scenario: PressureScenarioName): State {
  if (scenario === 'live') return state;
  const samples = generatePressureScenario(scenario, Date.now() + state.qa.timeOffsetMs);
  const last = samples.at(-1);
  return {
    ...state,
    pressureSamples: samples,
    livePressure: last?.pressure ?? null,
  };
}

const initialState: State = {
  mode: null,
  startedAt: null,
  trailheadAltitude: null,
  trailheadName: null,
  currentAltitude: null,
  checkpoints: [],
  location: DEFAULT_LOCATION,
  livePressure: null,
  pressureSamples: seedMockHistory(),
  barometerStatus: 'unknown',
  lastPressureAtCalibration: null,
  hydrated: false,
  qa: initialQa,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_MODE':
      return { ...state, mode: action.mode, startedAt: Date.now() + state.qa.timeOffsetMs };
    case 'CALIBRATE': {
      const now = Date.now() + state.qa.timeOffsetMs;
      const cp: Checkpoint = {
        altitude: action.altitude,
        timestamp: now,
        label: action.label,
      };
      const isFirst = state.checkpoints.length === 0;
      return {
        ...state,
        trailheadAltitude: isFirst ? action.altitude : state.trailheadAltitude,
        trailheadName: isFirst ? action.label ?? null : state.trailheadName,
        currentAltitude: action.altitude,
        checkpoints: [...state.checkpoints, cp],
        lastPressureAtCalibration: action.pressure,
      };
    }
    case 'UPDATE_PRESSURE': {
      if (state.qa.pressureScenario !== 'live') return state;
      let derivedAltitude = state.currentAltitude;
      if (
        state.lastPressureAtCalibration != null &&
        state.currentAltitude != null &&
        action.pressure
      ) {
        const dp = action.pressure - state.lastPressureAtCalibration;
        const dh = -dp * 8.4;
        const cpAlt = state.checkpoints.at(-1)?.altitude ?? state.currentAltitude;
        derivedAltitude = cpAlt + dh;
      }
      return {
        ...state,
        livePressure: action.pressure,
        pressureSamples: action.samples.length ? action.samples : state.pressureSamples,
        barometerStatus: action.status,
        currentAltitude: derivedAltitude,
      };
    }
    case 'HYDRATE': {
      if (!action.data) return { ...state, hydrated: true };
      return {
        ...state,
        mode: action.data.mode,
        startedAt: action.data.startedAt,
        trailheadAltitude: action.data.trailheadAltitude,
        trailheadName: action.data.trailheadName,
        currentAltitude: action.data.currentAltitude,
        checkpoints: action.data.checkpoints,
        location: action.data.location,
        pressureSamples: action.data.pressureSamples?.length
          ? action.data.pressureSamples
          : state.pressureSamples,
        lastPressureAtCalibration: action.data.lastPressureAtCalibration,
        hydrated: true,
      };
    }
    case 'RESET':
      return { ...initialState, pressureSamples: seedMockHistory(), hydrated: true, qa: initialQa };
    case 'SET_QA_TIME_OFFSET':
      return { ...state, qa: { ...state.qa, timeOffsetMs: action.offsetMs } };
    case 'SET_QA_PRESSURE': {
      const next: State = { ...state, qa: { ...state.qa, pressureScenario: action.scenario } };
      return applyPressureScenario(next, action.scenario);
    }
    case 'SET_QA_LOCATION': {
      const preset = LOCATION_PRESETS.find((p) => p.key === action.preset) ?? LOCATION_PRESETS[0];
      return {
        ...state,
        qa: { ...state.qa, locationPreset: action.preset },
        location: { lat: preset.lat, lon: preset.lon, name: preset.name },
      };
    }
    case 'SET_QA_BATTERY':
      return { ...state, qa: { ...state.qa, batteryOverride: action.value } };
    case 'APPLY_SEED': {
      const seed = getSeed(action.key);
      const now = Date.now() + state.qa.timeOffsetMs;
      const checkpoints: Checkpoint[] = seed.checkpoints.map((c) => ({
        altitude: c.altitude,
        timestamp: now + c.timestampOffsetMs,
        label: c.label,
      }));
      let next: State = {
        ...state,
        mode: seed.mode,
        startedAt: now + seed.startedAtOffsetMs,
        trailheadAltitude: seed.trailheadAltitude,
        trailheadName: seed.trailheadName,
        currentAltitude: seed.currentAltitude,
        checkpoints,
        lastPressureAtCalibration: null,
        qa: {
          ...state.qa,
          pressureScenario: seed.pressureScenario ?? state.qa.pressureScenario,
          batteryOverride:
            seed.batteryOverride !== undefined ? seed.batteryOverride : state.qa.batteryOverride,
          timeOffsetMs:
            seed.timeOffsetMs !== undefined ? seed.timeOffsetMs : state.qa.timeOffsetMs,
        },
      };
      if (next.qa.pressureScenario !== 'live') {
        next = applyPressureScenario(next, next.qa.pressureScenario);
      }
      return next;
    }
    case 'HYDRATE_QA_RESULTS':
      return { ...state, qa: { ...state.qa, results: action.results } };
    case 'START_WALKTHROUGH':
      return { ...state, qa: { ...state.qa, walkthroughScenarioId: action.scenarioId } };
    case 'END_WALKTHROUGH':
      return { ...state, qa: { ...state.qa, walkthroughScenarioId: null } };
    case 'MARK_SCENARIO':
      return {
        ...state,
        qa: {
          ...state.qa,
          results: {
            ...state.qa.results,
            [action.scenarioId]: {
              status: action.status,
              note: action.note,
              recordedAt: Date.now(),
            },
          },
        },
      };
    case 'CLEAR_QA_RESULTS':
      return { ...state, qa: { ...state.qa, results: {} } };
    case 'CLEAR_QA':
      return {
        ...state,
        qa: { ...initialQa, results: state.qa.results },
        location: DEFAULT_LOCATION,
      };
  }
}

const StoreContext = createContext<{
  state: State;
  dispatch: React.Dispatch<Action>;
  sun: ReturnType<typeof getSunInfo>;
  effectiveNow: () => Date;
} | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { pressure, status, samples } = useBarometer();
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadPersisted().then((data) => dispatch({ type: 'HYDRATE', data }));
    loadResults().then((results) => dispatch({ type: 'HYDRATE_QA_RESULTS', results }));
  }, []);

  useEffect(() => {
    if (Object.keys(state.qa.results).length > 0) {
      saveResults(state.qa.results);
    }
  }, [state.qa.results]);

  useEffect(() => {
    if (pressure != null && state.qa.pressureScenario === 'live') {
      dispatch({ type: 'UPDATE_PRESSURE', pressure, samples, status });
    }
  }, [pressure, samples, status, state.qa.pressureScenario]);

  useEffect(() => {
    if (!state.hydrated) return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      savePersisted({
        mode: state.mode,
        startedAt: state.startedAt,
        trailheadAltitude: state.trailheadAltitude,
        trailheadName: state.trailheadName,
        currentAltitude: state.currentAltitude,
        checkpoints: state.checkpoints,
        location: state.location,
        pressureSamples: state.pressureSamples,
        lastPressureAtCalibration: state.lastPressureAtCalibration,
      });
    }, 2000);
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [
    state.hydrated,
    state.mode,
    state.startedAt,
    state.trailheadAltitude,
    state.trailheadName,
    state.currentAltitude,
    state.checkpoints,
    state.location,
    state.pressureSamples,
    state.lastPressureAtCalibration,
  ]);

  const sun = useMemo(
    () =>
      getSunInfo(
        new Date(Date.now() + state.qa.timeOffsetMs),
        state.location.lat,
        state.location.lon,
      ),
    [state.location, state.qa.timeOffsetMs],
  );

  const effectiveNow = useMemo(
    () => () => new Date(Date.now() + state.qa.timeOffsetMs),
    [state.qa.timeOffsetMs],
  );

  return (
    <StoreContext.Provider value={{ state, dispatch, sun, effectiveNow }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export { clearResults as clearQaResultsStorage };
