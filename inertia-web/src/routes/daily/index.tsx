import { useEffect, useState } from 'preact/hooks';
import {
  B64EncodedCompressedPosition,
  CheckSolutionResult,
  decode_position,
  encode_solution,
  Position,
  Solution,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { MessagePage } from '../../components/message-page';
import { SoloPuzzle } from '../../components/solo-puzzle';
import { getBackendUrl } from '../../utils/backend';
import { formatLocalDate } from '../../utils/time';

type DailyResponse = {
  date: string;
  position: B64EncodedCompressedPosition;
};

type CheckDailyResponse = {
  result: CheckSolutionResult;
};

type DailyPuzzle = {
  date: string;
  position: Position;
};

const fetchDailyPuzzle = async (date: string): Promise<DailyPuzzle> => {
  const response = await fetch(getBackendUrl('daily'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date }),
  });
  const data = (await response.json()) as DailyResponse;
  const position = decode_position(data.position);
  if (!position) {
    throw new Error('Failed to decode daily position');
  }
  return { date: data.date, position };
};

const checkDailySolution = async (
  date: string,
  solution: Solution,
): Promise<CheckSolutionResult> => {
  const response = await fetch(getBackendUrl('check-daily'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, solution: encode_solution(solution) }),
  });
  const data = (await response.json()) as CheckDailyResponse;
  return data.result;
};

export const Daily = () => {
  const [fetchError, setFetchError] = useState(false);
  const [puzzle, setPuzzle] = useState<DailyPuzzle>();

  useEffect(() => {
    fetchDailyPuzzle(formatLocalDate(new Date()))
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
        <MessagePage>Server error. Try again later.</MessagePage>
      </>
    );
  }

  if (puzzle == null) {
    return (
      <>
        <AppControls />
        <MessagePage>Loading puzzle...</MessagePage>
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
        checkSolution={(solution) => checkDailySolution(puzzle.date, solution)}
      />
    </>
  );
};
