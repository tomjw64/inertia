import { debounce } from 'es-toolkit';
import * as v from 'valibot';

export const STAR_SPEED_RANGE = { min: 0, max: 20, step: 0.1 };
export const NUM_STARS_RANGE = { min: 0, max: 10_000, step: 100 };

export const DEFAULT_STARFIELD_SETTINGS = {
  numStars: 500,
  speed: 0.5,
  isPaused: false,
  isPartyTime: false,
};

const StarfieldSettingsSchema = v.object({
  numStars: v.fallback(
    v.pipe(
      v.number(),
      v.integer(),
      v.minValue(NUM_STARS_RANGE.min),
      v.maxValue(NUM_STARS_RANGE.max),
    ),
    DEFAULT_STARFIELD_SETTINGS.numStars,
  ),
  speed: v.fallback(
    v.pipe(
      v.number(),
      v.minValue(STAR_SPEED_RANGE.min),
      v.maxValue(STAR_SPEED_RANGE.max),
    ),
    DEFAULT_STARFIELD_SETTINGS.speed,
  ),
  isPaused: v.fallback(v.boolean(), DEFAULT_STARFIELD_SETTINGS.isPaused),
  isPartyTime: v.fallback(v.boolean(), DEFAULT_STARFIELD_SETTINGS.isPartyTime),
});

export type StarfieldSettings = v.InferOutput<typeof StarfieldSettingsSchema>;

const STORAGE_KEY = 'starfieldSettings';
const SCHEMA_VERSION = 1;

const StoredStarfieldSettingsSchema = v.fallback(
  v.pipe(
    v.string(),
    v.parseJson(),
    v.object({
      version: v.literal(SCHEMA_VERSION),
      settings: v.fallback(StarfieldSettingsSchema, DEFAULT_STARFIELD_SETTINGS),
    }),
    v.transform(({ settings }) => settings),
  ),
  DEFAULT_STARFIELD_SETTINGS,
);

export const loadStarfieldSettings = (): StarfieldSettings =>
  v.parse(StoredStarfieldSettingsSchema, localStorage.getItem(STORAGE_KEY));

export const saveStarfieldSettings = debounce((settings: StarfieldSettings) => {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: SCHEMA_VERSION, settings }),
  );
}, 200);
