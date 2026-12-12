import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import {
  check_solution,
  decode_position,
  decode_solution,
  Difficulty,
  get_difficulty,
  Position,
  Solution,
} from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle } from '../../components/solo-puzzle';
import { ThemedButton, ThemedLinkButton } from '../../components/themed-form';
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
  minDifficulty: Difficulty,
  maxDifficulty: Difficulty,
): Promise<PracticePuzzle> => {
  const params = new URLSearchParams({ minDifficulty, maxDifficulty });
  const response = await fetch(getBackendUrl(`practice?${params}`));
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
  const minDifficulty =
    parseDifficulty(urlParams.get('minDifficulty')) ?? 'Easiest';
  const maxDifficulty =
    parseDifficulty(urlParams.get('maxDifficulty')) ?? 'Hard';
  const [fetchError, setFetchError] = useState(false);
  const [puzzle, setPuzzle] = useState(() =>
    parsePracticePuzzle(urlParams.get('position'), urlParams.get('solution')),
  );

  const loadNewPuzzle = useCallback(() => {
    fetchPracticePuzzle(minDifficulty, maxDifficulty)
      .then((newPuzzle) => {
        setUrlParam('position', [newPuzzle.encodedPosition]);
        setUrlParam('solution', [newPuzzle.encodedSolution]);
        setPuzzle(newPuzzle);
      })
      .catch((err) => {
        console.error(err);
        setFetchError(true);
      });
  }, [minDifficulty, maxDifficulty]);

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
        title={`Practice Puzzle - ${difficulty}`}
        shareTitle="Inertia Practice"
        shareSubtitle={difficulty}
        initialPosition={position}
        checkSolution={(candidate) =>
          Promise.resolve(check_solution(position, solution, candidate))
        }
      >
        {({ hasFoundSolution }) => (
          <>
            <ThemedButton onClick={loadNewPuzzle}>New Puzzle</ThemedButton>
            <ThemedLinkButton
              path="/explore"
              search={{
                position: encodedPosition,
                solution: `${encodedSolution}:Best solution`,
              }}
              disabled={!hasFoundSolution}
            >
              Explore
            </ThemedLinkButton>
          </>
        )}
      </SoloPuzzle>
    </>
  );
};
