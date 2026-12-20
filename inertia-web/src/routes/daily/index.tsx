import { useEffect, useState } from 'preact/hooks';
import {
  CheckSolutionResult,
  decode_position,
  encode_solution,
  Position,
  Solution,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { RenderWhen } from '../../components/utils/RenderWhen';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle } from '../../components/solo-puzzle';
import { getBackendUrl } from '../../utils/backend';
import { formatLocalDate } from '../../utils/time';

type DailyPuzzle = {
  date: string;
  position: Position;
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
  const data = await response.json();
  return data.result as CheckSolutionResult;
};

export const Daily = () => {
  const [fetchError, setFetchError] = useState(false);
  const [puzzle, setPuzzle] = useState<DailyPuzzle>();

  useEffect(() => {
    const getDailyPosition = async () => {
      const response = await fetch(getBackendUrl('daily'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: formatLocalDate(new Date()) }),
      });
      const data = await response.json();
      const position = decode_position(data.position);
      if (!position) {
        setFetchError(true);
        return;
      }
      setPuzzle({ date: data.date, position });
    };
    getDailyPosition().catch((err) => {
      console.error(err);
      setFetchError(true);
    });
  }, []);

  return (
    <>
      <AppControls />
      <RenderWhen when={fetchError}>
        <ErrorPage>Server error. Try again later.</ErrorPage>
      </RenderWhen>
      {puzzle && (
        <SoloPuzzle
          title={`Daily Puzzle - ${puzzle.date}`}
          share={{ title: 'Inertia Daily', subtitle: puzzle.date }}
          initialPosition={puzzle.position}
          checkSolution={(solution) =>
            checkDailySolution(puzzle.date, solution)
          }
        />
      )}
    </>
  );
};
