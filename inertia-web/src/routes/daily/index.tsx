import { useEffect, useState } from 'preact/hooks';
import {
  CheckDailyRequest,
  CheckDailyResponse,
  CheckSolutionResult,
  DailyDate,
  DailyRequest,
  DailyResponse,
  decode_position,
  encode_solution,
  Position,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle, UnstartedSoloPuzzle } from '../../components/solo-puzzle';
import { getBackendUrl } from '../../utils/backend';
import {
  clearDailyProgress,
  createDailyProgressStorage,
} from '../../utils/daily-progress-storage';
import {
  createSoloProgressStore,
  SoloProgressStore,
} from '../../utils/solo-progress-store';
import { formatLocalDate } from '../../utils/time';
import { clearUrlParams } from '../../utils/url-params';

const RESET_PARAM = 'reset';

type DailyPuzzle = {
  date: DailyDate;
  position: Position;
  store: SoloProgressStore;
};

const fetchDailyPuzzle = async (
  request: DailyRequest,
): Promise<DailyPuzzle> => {
  const response = await fetch(getBackendUrl('daily'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  const data = (await response.json()) as DailyResponse;
  const position = decode_position(data.position);
  if (!position) {
    throw new Error('Failed to decode daily position');
  }
  return {
    date: data.date,
    position,
    store: createSoloProgressStore({
      storage: createDailyProgressStorage(data.date, position),
    }),
  };
};

const consumeResetParam = () => {
  if (!new URLSearchParams(window.location.search).has(RESET_PARAM)) {
    return;
  }
  clearDailyProgress();
  clearUrlParams([RESET_PARAM]);
};

const checkDailySolution = async (
  request: CheckDailyRequest,
): Promise<CheckSolutionResult> => {
  const response = await fetch(getBackendUrl('check-daily'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  const data = (await response.json()) as CheckDailyResponse;
  return data.result;
};

export const Daily = () => {
  const [fetchError, setFetchError] = useState(false);
  const [puzzle, setPuzzle] = useState<DailyPuzzle>();

  useEffect(() => {
    consumeResetParam();
    fetchDailyPuzzle({ date: formatLocalDate(new Date()) })
      .then(setPuzzle)
      .catch((err) => {
        console.error(err);
        setFetchError(true);
      });
  }, []);

  if (fetchError) {
    return (
      <>
        <AppControls />
        <ErrorPage>Server error. Try again later.</ErrorPage>
      </>
    );
  }

  if (puzzle == null) {
    return (
      <>
        <AppControls />
        <UnstartedSoloPuzzle title="Daily Puzzle" />
      </>
    );
  }

  return (
    <>
      <AppControls />
      <SoloPuzzle
        title={`Daily Puzzle - ${puzzle.date}`}
        share={{ title: 'Inertia Daily', subtitle: puzzle.date }}
        initialPosition={puzzle.position}
        store={puzzle.store}
        checkSolution={(solution) =>
          checkDailySolution({
            date: puzzle.date,
            solution: encode_solution(solution),
          })
        }
      />
    </>
  );
};
