import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import {
  check_solution,
  decode_position,
  decode_solution,
  DifficultyBounds,
  get_difficulty,
  Position,
  Solution,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle } from '../../components/solo-puzzle';
import { ThemedButton } from '../../components/themed-form';
import { getBackendUrl } from '../../utils/backend';
import { parseDifficulty } from '../../utils/difficulty';
import { setUrlParam } from '../../utils/url-params';
import { Nullable } from '../../utils/types';

type PracticePuzzle = {
  encodedPosition: string;
  encodedSolution: string;
  position: Position;
  solution: Solution;
};

const parsePracticePuzzle = (
  encodedPosition: Nullable<string>,
  encodedSolution: Nullable<string>,
): PracticePuzzle | undefined => {
  if (!encodedPosition || !encodedSolution) {
    return undefined;
  }
  const position = decode_position(encodedPosition);
  const solution = decode_solution(encodedSolution);
  if (!position || !solution) {
    return undefined;
  }
  return { encodedPosition, encodedSolution, position, solution };
};

const fetchPracticePuzzle = async (
  bounds: DifficultyBounds,
): Promise<PracticePuzzle> => {
  const response = await fetch(getBackendUrl('practice'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bounds),
  });
  const data = await response.json();
  const puzzle = parsePracticePuzzle(data.position, data.solution);
  if (!puzzle) {
    throw new Error('Malformed practice puzzle response');
  }
  return puzzle;
};

export const Practice = () => {
  const urlParams = useMemo(
    () => new URLSearchParams(window.location.search),
    [],
  );
  const bounds: DifficultyBounds = useMemo(
    () => ({
      min_difficulty: parseDifficulty(urlParams.get('minDifficulty')) ?? null,
      max_difficulty: parseDifficulty(urlParams.get('maxDifficulty')) ?? null,
    }),
    [urlParams],
  );
  const [fetchError, setFetchError] = useState(false);
  const [puzzle, setPuzzle] = useState(() =>
    parsePracticePuzzle(urlParams.get('position'), urlParams.get('solution')),
  );

  const loadNewPuzzle = useCallback(() => {
    fetchPracticePuzzle(bounds)
      .then((newPuzzle) => {
        setUrlParam('position', [newPuzzle.encodedPosition]);
        setUrlParam('solution', [newPuzzle.encodedSolution]);
        setPuzzle(newPuzzle);
      })
      .catch((err) => {
        console.error(err);
        setFetchError(true);
      });
  }, [bounds]);

  const isPuzzleMissing = !puzzle;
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

  if (!puzzle) {
    return <AppControls />;
  }

  const { encodedPosition, encodedSolution, position, solution } = puzzle;
  const difficulty = get_difficulty(solution);

  return (
    <>
      <AppControls />
      <SoloPuzzle
        key={`${encodedPosition}:${encodedSolution}`}
        title="Practice Puzzle"
        resultsTitle={`Results - ${difficulty}`}
        explorerName={`Practice Puzzle - ${difficulty}`}
        initialPosition={position}
        checkSolution={(candidate) =>
          Promise.resolve(check_solution(position, solution, candidate))
        }
        revealedSolutions={[{ name: 'Best solution', solution }]}
        resultsActions={
          <ThemedButton onClick={loadNewPuzzle}>Next Puzzle</ThemedButton>
        }
      >
        <ThemedButton onClick={loadNewPuzzle}>Next Puzzle</ThemedButton>
      </SoloPuzzle>
    </>
  );
};
