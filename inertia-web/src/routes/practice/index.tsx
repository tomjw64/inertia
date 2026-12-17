import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import {
  B64EncodedCompressedSolvedPosition,
  check_solution,
  decode_position,
  decode_solution,
  DifficultyBounds,
  get_difficulty,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle, UnstartedSoloPuzzle } from '../../components/solo-puzzle';
import { ThemedButton } from '../../components/themed-form';
import { getBackendUrl } from '../../utils/backend';
import { useUrlDifficultyBounds } from '../../utils/difficulty';

const PRACTICE_TITLE = 'Practice Puzzle';

const parseSolvedPosition = (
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
  return { position, solution };
};

const fetchPracticePuzzle = async (
  bounds: DifficultyBounds,
): Promise<B64EncodedCompressedSolvedPosition> => {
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
  const [isNextPuzzleRequested, setIsNextPuzzleRequested] = useState(false);
  const puzzle = useMemo(
    () => parseSolvedPosition(query.position, query.solution),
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

  const loadNextPuzzle = () => {
    setIsNextPuzzleRequested(true);
    loadNewPuzzle();
  };
  const nextPuzzleButton = (
    <ThemedButton onClick={loadNextPuzzle}>Next Puzzle</ThemedButton>
  );

  if (puzzle == null) {
    return (
      <>
        <AppControls />
        <UnstartedSoloPuzzle title={PRACTICE_TITLE} />
      </>
    );
  }

  const { position, solution } = puzzle;
  const difficulty = get_difficulty(solution);

  return (
    <>
      <AppControls />
      <SoloPuzzle
        key={query.position}
        autoStart={isNextPuzzleRequested}
        title={PRACTICE_TITLE}
        resultsTitle={`Results - ${difficulty}`}
        explorerName={`Practice Puzzle - ${difficulty}`}
        share={{ title: 'Inertia Practice' }}
        initialPosition={position}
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
