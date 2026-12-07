import { TargetedEvent } from 'preact';
import { StarfieldSettings, useStarfieldSettings } from '../starfield/settings';
import { FlexCenter } from '../flex-center';
import { ThemedButton } from '../themed-form';

export const StarfieldControls = () => {
  const settings = useStarfieldSettings();
  const { numStars, speed: starSpeed, isPaused } = settings.value;

  const updateSettings = (update: Partial<StarfieldSettings>) => {
    settings.value = { ...settings.value, ...update };
  };

  const handleStarSpeedChange = (e: TargetedEvent<HTMLInputElement>) => {
    updateSettings({ speed: parseFloat(e.currentTarget.value) });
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
          step="0.1"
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
