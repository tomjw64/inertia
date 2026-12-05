import { TargetedEvent } from 'preact';
import { StateSetter } from '../../utils/types';
import { FlexCenter } from '../flex-center';
import { ThemedButton } from '../themed-form';

type StarfieldControlsProps = {
  numStars: number;
  setNumStars: StateSetter<number>;
  starSpeed: number;
  setStarSpeed: StateSetter<number>;
  isPaused: boolean;
  setIsPaused: StateSetter<boolean>;
};

export const StarfieldControls = ({
  numStars,
  setNumStars,
  starSpeed,
  setStarSpeed,
  isPaused,
  setIsPaused,
}: StarfieldControlsProps) => {
  const handleStarSpeedChange = (e: TargetedEvent<HTMLInputElement>) => {
    setStarSpeed(parseInt(e.currentTarget.value));
  };

  const handleNumStarsChange = (e: TargetedEvent<HTMLInputElement>) => {
    setNumStars(parseInt(e.currentTarget.value));
  };

  const handlePauseToggle = () => {
    setIsPaused((wasPaused) => !wasPaused);
  };

  return (
    <div>
      <FlexCenter>
        <label>Star Speed</label>
        <input
          type="range"
          min="0"
          max="20"
          value={starSpeed}
          step="1"
          onChange={handleStarSpeedChange}
        />
        <div>[{starSpeed}]</div>
      </FlexCenter>
      <FlexCenter>
        <label>Number of Stars</label>
        <input
          type="range"
          min="0"
          max="10000"
          value={numStars}
          step="100"
          onChange={handleNumStarsChange}
        />
        <div>[{numStars}]</div>
      </FlexCenter>
      <FlexCenter>
        <ThemedButton onClick={handlePauseToggle}>
          {isPaused ? 'Resume' : 'Pause'}
        </ThemedButton>
      </FlexCenter>
    </div>
  );
};
