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
import {
  SoloPuzzle,
  SoloPuzzleProps,
  IdleSoloPuzzle,
} from '../../components/solo-puzzle';
import { ThemedButton } from '../../components/themed-form';
import { getBackendUrl } from '../../utils/backend';
import { useUrlDifficultyBounds } from '../../utils/difficulty';
import { getIsDocumentVisible } from '../../utils/hooks/use-is-document-visible';
import { createSoloProgressStore } from '../../utils/solo-progress-store';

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
): Promise<PracticeResponse> => {
  const response = await fetch(getBackendUrl('practice'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bounds),
  });
  return response.json();
};

const createPracticeStore = (autoStart: boolean) => {
  const store = createSoloProgressStore();
  if (autoStart && getIsDocumentVisible()) {
    store.dispatch({ type: 'play' });
  }
  return store;
};

const InMemorySoloPuzzle = ({
  autoStart,
  ...props
}: Omit<SoloPuzzleProps, 'store'> & { autoStart: boolean }) => {
  const [store] = useState(() => createPracticeStore(autoStart));
  return <SoloPuzzle {...props} store={store} />;
};

export const Practice = () => {
  const { path, query, route } = useLocation();
  const bounds = useUrlDifficultyBounds();
  const [fetchError, setFetchError] = useState(false);
  const [hasEverRequestedNextPuzzle, setHasEverRequestedNextPuzzle] =
    useState(false);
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

  if (puzzle == null) {
    return (
      <>
        <AppControls />
        <IdleSoloPuzzle title={PRACTICE_TITLE} />
      </>
    );
  }

  const { position, solution } = puzzle;
  const difficulty = get_difficulty(solution);
  const loadNextPuzzle = () => {
    setHasEverRequestedNextPuzzle(true);
    loadNewPuzzle();
  };
  const nextPuzzleButton = (
    <ThemedButton onClick={loadNextPuzzle}>Next Puzzle</ThemedButton>
  );

  return (
    <>
      <AppControls />
      <InMemorySoloPuzzle
        key={query.position}
        autoStart={hasEverRequestedNextPuzzle}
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
