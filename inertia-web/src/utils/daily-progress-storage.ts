import {
  DailyDate,
  decode_solution,
  encode_position,
  encode_solution,
  Position,
  Solution,
} from 'inertia-core';
import * as v from 'valibot';
import { CHECK_SOLUTION_RESULTS } from './check-solution-result';
import { FRESH_PROGRESS, SoloProgress } from './solo-progress';
import { SoloProgressStorage } from './solo-progress-store';
import { formatLocalDate } from './time';

const KEY_PREFIX = 'daily:';
const SCHEMA_VERSION = 1;

const SolutionSchema = v.pipe(
  v.string(),
  v.rawTransform<string, Solution>(({ dataset, addIssue, NEVER }) => {
    const solution = decode_solution(dataset.value);
    if (solution == null) {
      addIssue({ message: 'Failed to decode solution' });
      return NEVER;
    }
    return solution;
  }),
);

const MillisSchema = v.pipe(v.number(), v.minValue(0));

const createStoredProgressSchema = (encodedPosition: string) =>
  v.fallback(
    v.pipe(
      v.string(),
      v.parseJson(),
      v.object({
        version: v.literal(SCHEMA_VERSION),
        position: v.literal(encodedPosition),
        moves: SolutionSchema,
        attempts: v.array(
          v.object({
            timeMillis: MillisSchema,
            outcome: v.enum(CHECK_SOLUTION_RESULTS),
            solution: SolutionSchema,
          }),
        ),
        timer: v.variant('state', [
          v.object({
            state: v.literal('paused'),
            elapsedMillis: MillisSchema,
          }),
          v.object({
            state: v.literal('running'),
            elapsedMillis: MillisSchema,
            since: MillisSchema,
          }),
        ]),
      }),
      v.transform(({ moves, attempts, timer }): SoloProgress => ({
        moves,
        attempts,
        timer,
      })),
    ),
    FRESH_PROGRESS,
  );

export const parseDailyProgress = (
  encodedPosition: string,
  stored: string,
): SoloProgress => v.parse(createStoredProgressSchema(encodedPosition), stored);

export const serializeDailyProgress = (
  encodedPosition: string,
  { moves, attempts, timer }: SoloProgress,
) =>
  JSON.stringify({
    version: SCHEMA_VERSION,
    position: encodedPosition,
    moves: encode_solution(moves),
    attempts: attempts.map((attempt) => ({
      ...attempt,
      solution: encode_solution(attempt.solution),
    })),
    timer,
  });

const getYesterday = () => {
  const today = new Date();
  return formatLocalDate(
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1),
  );
};

const isExpired = (key: string) => key < `${KEY_PREFIX}${getYesterday()}`;

const getDailyKeys = () =>
  Object.keys(localStorage).filter((key) => key.startsWith(KEY_PREFIX));

export const clearDailyProgress = () =>
  getDailyKeys().forEach((key) => localStorage.removeItem(key));

const pruneDailyProgress = () =>
  getDailyKeys()
    .filter(isExpired)
    .forEach((key) => localStorage.removeItem(key));

export const createDailyProgressStorage = (
  date: DailyDate,
  position: Position,
): SoloProgressStorage => {
  const key = `${KEY_PREFIX}${date}`;
  const encodedPosition = encode_position(position);

  const load = () => {
    const stored = localStorage.getItem(key);
    if (stored == null) {
      return undefined;
    }
    return parseDailyProgress(encodedPosition, stored);
  };

  return {
    load,
    save: (progress) => {
      pruneDailyProgress();
      localStorage.setItem(
        key,
        serializeDailyProgress(encodedPosition, progress),
      );
    },
    subscribe: (onChange) => {
      const handleStorage = (event: StorageEvent) => {
        // The key is null when the whole storage is cleared.
        if (event.key !== null && event.key !== key) {
          return;
        }
        const stored = load();
        if (stored == null && isExpired(key)) {
          return;
        }
        onChange(stored ?? FRESH_PROGRESS);
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    },
  };
};
