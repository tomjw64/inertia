import { ComponentChildren, createContext } from 'preact';
import { useContext, useState } from 'preact/hooks';
import { ReadonlySignal, Signal, signal } from '@preact/signals';

export type StarfieldSettings = {
  numStars: number;
  speed: number;
  isPaused: boolean;
};

const DEFAULT_STARFIELD_SETTINGS: StarfieldSettings = {
  numStars: 500,
  speed: 0.5,
  isPaused: false,
};

const STORAGE_KEY = 'starfieldSettings';
const SCHEMA_VERSION = 1;

type StoredStarfieldSettings = {
  version: typeof SCHEMA_VERSION;
  settings: StarfieldSettings;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const parseNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const parseBoolean = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback;

const parseStarfieldSettings = (value: unknown): StarfieldSettings => {
  if (!isRecord(value)) {
    return DEFAULT_STARFIELD_SETTINGS;
  }
  return {
    numStars: parseNumber(value.numStars, DEFAULT_STARFIELD_SETTINGS.numStars),
    speed: parseNumber(value.speed, DEFAULT_STARFIELD_SETTINGS.speed),
    isPaused: parseBoolean(value.isPaused, DEFAULT_STARFIELD_SETTINGS.isPaused),
  };
};

const parseStoredStarfieldSettings = (json: string): StarfieldSettings => {
  try {
    const stored: unknown = JSON.parse(json);
    if (!isRecord(stored) || stored.version !== SCHEMA_VERSION) {
      return DEFAULT_STARFIELD_SETTINGS;
    }
    return parseStarfieldSettings(stored.settings);
  } catch {
    return DEFAULT_STARFIELD_SETTINGS;
  }
};

const loadStarfieldSettings = (): StarfieldSettings => {
  const json = localStorage.getItem(STORAGE_KEY);
  return json ? parseStoredStarfieldSettings(json) : DEFAULT_STARFIELD_SETTINGS;
};

const saveStarfieldSettings = (settings: StarfieldSettings) => {
  const stored: StoredStarfieldSettings = { version: SCHEMA_VERSION, settings };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
};

type StarfieldSettingsContextValue = {
  settings: ReadonlySignal<StarfieldSettings>;
  updateSettings: (update: Partial<StarfieldSettings>) => void;
};

const StarfieldSettingsContext =
  createContext<StarfieldSettingsContextValue | null>(null);

const createContextValue = (
  settings: Signal<StarfieldSettings>,
): StarfieldSettingsContextValue => ({
  settings,
  updateSettings: (update) => {
    settings.value = { ...settings.value, ...update };
    saveStarfieldSettings(settings.value);
  },
});

export const StarfieldSettingsProvider = ({
  children,
}: {
  children: ComponentChildren;
}) => {
  const [contextValue] = useState(() =>
    createContextValue(signal(loadStarfieldSettings())),
  );
  return (
    <StarfieldSettingsContext.Provider value={contextValue}>
      {children}
    </StarfieldSettingsContext.Provider>
  );
};

export const useStarfieldSettings = () => {
  const contextValue = useContext(StarfieldSettingsContext);
  if (!contextValue) {
    throw new Error(
      'useStarfieldSettings must be used within StarfieldSettingsProvider',
    );
  }
  return contextValue;
};
