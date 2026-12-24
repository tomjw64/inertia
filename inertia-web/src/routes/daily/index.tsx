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
  Solution,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle, UnstartedSoloPuzzle } from '../../components/solo-puzzle';
import { getBackendUrl } from '../../utils/backend';
import { CHECK_SOLUTION_RESULTS } from '../../utils/check-solution-result';
import { saveDailyResult } from '../../utils/daily-results';
import { formatLocalDate } from '../../utils/time';

type DailyPuzzle = {
  date: DailyDate;
  position: Position;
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
  return { date: data.date, position };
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

const submitDailySolution = async (
  date: DailyDate,
  solution: Solution,
): Promise<CheckSolutionResult> => {
  const result = await checkDailySolution({
    date,
    solution: encode_solution(solution),
  });
  if (result !== CHECK_SOLUTION_RESULTS.NotASolution) {
    saveDailyResult(date, solution.length);
  }
  return result;
};

export const Daily = () => {
  const [fetchError, setFetchError] = useState(false);
  const [puzzle, setPuzzle] = useState<DailyPuzzle>();

  useEffect(() => {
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
        checkSolution={(solution) => submitDailySolution(puzzle.date, solution)}
      />
    </>
  );
};
