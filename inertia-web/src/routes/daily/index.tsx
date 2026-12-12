import { useEffect, useState } from 'preact/hooks';
import {
  CheckSolutionResult,
  decode_position,
  encode_solution,
  Solution,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { RenderWhen } from '../../components/utils/RenderWhen';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle } from '../../components/solo-puzzle';
import { defaultPosition } from '../../utils/board';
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

export const Daily = () => {
  const [fetchError, setFetchError] = useState(false);
  const [date, setDate] = useState('');
  const [initialPosition, setInitialPosition] = useState(defaultPosition());

  useEffect(() => {
    const getDailyPosition = async () => {
      const response = await fetch(getBackendUrl('daily'));
      const data = await response.json();
      const decodedResponsePosition = decode_position(data.position);
      if (!decodedResponsePosition) {
        setFetchError(true);
        return;
      }
      setDate(data.date);
      setInitialPosition(decodedResponsePosition);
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
      <RenderWhen when={!fetchError}>
        <SoloPuzzle
          key={date}
          title={`Daily Puzzle - ${date}`}
          shareTitle="Inertia Daily"
          shareSubtitle={date}
          initialPosition={initialPosition}
          checkSolution={checkDailySolution}
        />
      </RenderWhen>
    </>
  );
};
