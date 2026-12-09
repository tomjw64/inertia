import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { decode_position, Difficulty, Position } from 'inertia-core';
import { AppControls } from '../../components/room-controls';
import { ErrorPage } from '../../components/error-page';
import { SoloPuzzle } from '../../components/solo-puzzle';
import { ThemedButton } from '../../components/themed-form';
import { checkSolutionWithBackend, getBackendUrl } from '../../utils/backend';
import { parseDifficulty } from '../../utils/difficulty';

type PracticePuzzle = {
  difficulty: Difficulty;
  ordinal: number;
  position: Position;
};

const fetchPracticePuzzle = async (
  minDifficulty: Difficulty,
  maxDifficulty: Difficulty,
): Promise<PracticePuzzle> => {
  const params = new URLSearchParams({ minDifficulty, maxDifficulty });
  const response = await fetch(getBackendUrl(`practice?${params}`));
  const data = await response.json();
  const difficulty = parseDifficulty(data.difficulty);
  const position = decode_position(data.position);
  if (!difficulty || !position || typeof data.ordinal !== 'number') {
    throw new Error('Malformed practice puzzle response');
  }
  return { difficulty, ordinal: data.ordinal, position };
};

export const Practice = () => {
  const { minDifficulty, maxDifficulty } = useMemo(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return {
      minDifficulty:
        parseDifficulty(urlParams.get('minDifficulty')) ?? 'Easiest',
      maxDifficulty: parseDifficulty(urlParams.get('maxDifficulty')) ?? 'Hard',
    };
  }, []);
  const [fetchError, setFetchError] = useState(false);
  const [puzzle, setPuzzle] = useState<PracticePuzzle | null>(null);

  const loadNewPuzzle = useCallback(() => {
    fetchPracticePuzzle(minDifficulty, maxDifficulty)
      .then(setPuzzle)
      .catch((err) => {
        console.error(err);
        setFetchError(true);
      });
  }, [minDifficulty, maxDifficulty]);

  useEffect(loadNewPuzzle, [loadNewPuzzle]);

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

  const { difficulty, ordinal, position } = puzzle;

  return (
    <>
      <AppControls />
      <SoloPuzzle
        key={`${difficulty}/${ordinal}`}
        title={`Practice Puzzle - ${difficulty}`}
        shareTitle="Inertia Practice"
        shareSubtitle={`${difficulty} #${ordinal}`}
        initialPosition={position}
        checkSolution={(solution) =>
          checkSolutionWithBackend(
            `check-practice/${difficulty}/${ordinal}`,
            solution,
          )
        }
      >
        <ThemedButton onClick={loadNewPuzzle}>New Puzzle</ThemedButton>
      </SoloPuzzle>
    </>
  );
};
