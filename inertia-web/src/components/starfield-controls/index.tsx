import { TargetedEvent } from 'preact';
import { Signal } from '@preact/signals';
import { StarfieldProps } from '../starfield';
import { FlexCenter } from '../flex-center';
import { ThemedButton } from '../themed-form';

type StarfieldControlsProps = {
  settings: Signal<Required<StarfieldProps>>;
};

export const StarfieldControls = ({ settings }: StarfieldControlsProps) => {
  const { numStars, speed: starSpeed, isPaused } = settings.value;

  const updateSettings = (update: Partial<StarfieldProps>) => {
    settings.value = { ...settings.value, ...update };
  };

  const handleStarSpeedChange = (e: TargetedEvent<HTMLInputElement>) => {
    updateSettings({ speed: parseInt(e.currentTarget.value) });
  };

  const handleNumStarsChange = (e: TargetedEvent<HTMLInputElement>) => {
    updateSettings({ numStars: parseInt(e.currentTarget.value) });
  };

  const handlePauseToggle = () => {
    updateSettings({ isPaused: !isPaused });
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
