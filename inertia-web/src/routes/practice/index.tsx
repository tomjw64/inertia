import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import {
  check_solution,
  decode_position,
  decode_solution,
  DifficultyBounds,
  get_difficulty,
  PracticeResponse,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle } from '../../components/solo-puzzle';
import { ThemedButton } from '../../components/themed-form';
import { getBackendUrl } from '../../utils/backend';
import { useUrlDifficultyBounds } from '../../utils/difficulty';
import { createSoloProgressStore } from '../../utils/solo-progress-store';

const parsePracticePuzzle = (
  encodedPosition: string | undefined,
  encodedSolution: string | undefined,
) => {
  if (encodedPosition == null || encodedSolution == null) {
    return undefined;
  }
  const position = decode_position(encodedPosition);
  const solution = decode_solution(encodedSolution);
  if (position == null || solution == null) {
    return undefined;
  }
  return { position, solution, store: createSoloProgressStore() };
};

const fetchPracticePuzzle = async (
  bounds: DifficultyBounds,
): Promise<PracticeResponse> => {
  const response = await fetch(getBackendUrl('practice'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bounds),
  });
  return response.json();
};

export const Practice = () => {
  const { path, query, route } = useLocation();
  const bounds = useUrlDifficultyBounds();
  const [fetchError, setFetchError] = useState(false);
  const puzzle = useMemo(
    () => parsePracticePuzzle(query.position, query.solution),
    [query.position, query.solution],
  );

  const loadNewPuzzle = useCallback(() => {
    fetchPracticePuzzle(bounds)
      .then(({ position, solution }) => {
        const search = new URLSearchParams({ ...query, position, solution });
        route(`${path}?${search}`, true);
      })
      .catch((err) => {
        console.error(err);
        setFetchError(true);
      });
  }, [bounds, path, query, route]);

  const isPuzzleMissing = puzzle == null;
  useEffect(() => {
    if (isPuzzleMissing) {
      loadNewPuzzle();
    }
  }, [isPuzzleMissing, loadNewPuzzle]);

  if (fetchError) {
    return (
      <>
        <AppControls />
        <ErrorPage>Server error. Try again later.</ErrorPage>
      </>
    );
  }

  if (puzzle == null) {
    return <AppControls />;
  }

  const { position, solution, store } = puzzle;
  const difficulty = get_difficulty(solution);
  const nextPuzzleButton = (
    <ThemedButton onClick={loadNewPuzzle}>Next Puzzle</ThemedButton>
  );

  return (
    <>
      <AppControls />
      <SoloPuzzle
        key={query.position}
        title="Practice Puzzle"
        resultsTitle={`Results - ${difficulty}`}
        explorerName={`Practice Puzzle - ${difficulty}`}
        share={{ title: 'Inertia Practice' }}
        initialPosition={position}
        store={store}
        checkSolution={(candidate) =>
          Promise.resolve(check_solution(position, solution, candidate))
        }
        revealedSolutions={[{ name: 'Best solution', solution }]}
        panelActions={nextPuzzleButton}
        resultsActions={nextPuzzleButton}
      />
    </>
  );
};
