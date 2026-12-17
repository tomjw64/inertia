import { useEffect, useState } from 'preact/hooks';
import {
  CheckSolutionResult,
  decode_position,
  encode_solution,
  Position,
  Solution,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle, UnstartedSoloPuzzle } from '../../components/solo-puzzle';
import { getBackendUrl } from '../../utils/backend';

const checkDailySolution = async (
  solution: Solution,
): Promise<CheckSolutionResult> => {
  const response = await fetch(getBackendUrl('check-daily'), {
    method: 'PUT',
    body: encode_solution(solution),
  });
  const data = await response.json();
  return data.result as CheckSolutionResult;
};

type DailyPuzzle = { date: string; position: Position };

export const Daily = () => {
  const [fetchError, setFetchError] = useState(false);
  const [puzzle, setPuzzle] = useState<DailyPuzzle>();

  useEffect(() => {
    const getDailyPosition = async () => {
      const response = await fetch(getBackendUrl('daily'));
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
        checkSolution={checkDailySolution}
      />
    </>
  );
};
