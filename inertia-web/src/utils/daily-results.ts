import { DailyDate } from 'inertia-core';
import * as v from 'valibot';

const DailyResultsSchema = v.record(
  v.string(),
  v.pipe(v.number(), v.integer(), v.minValue(1)),
);

export type DailyResults = Readonly<Partial<Record<DailyDate, number>>>;

const STORAGE_KEY = 'dailyResults';
const SCHEMA_VERSION = 1;

const StoredDailyResultsSchema = v.fallback(
  v.pipe(
    v.string(),
    v.parseJson(),
    v.object({
      version: v.literal(SCHEMA_VERSION),
      fewestMovesByDate: DailyResultsSchema,
    }),
    v.transform(({ fewestMovesByDate }) => fewestMovesByDate),
  ),
  {},
);

export const loadDailyResults = (): DailyResults =>
  v.parse(StoredDailyResultsSchema, localStorage.getItem(STORAGE_KEY));

export const saveDailyResult = (date: DailyDate, moves: number) => {
  const results = loadDailyResults();
  const fewestMovesByDate = {
    ...results,
    [date]: Math.min(moves, results[date] ?? moves),
  };
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ version: SCHEMA_VERSION, fewestMovesByDate }),
  );
};
