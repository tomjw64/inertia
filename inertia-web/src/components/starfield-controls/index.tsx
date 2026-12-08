import { TargetedEvent } from 'preact';
import { useStarfieldSettings } from '../starfield/settings';
import { FlexCenter } from '../flex-center';
import { ThemedButton } from '../themed-form';
import {
  NUM_STARS_RANGE,
  STAR_SPEED_RANGE,
} from '../../utils/starfield-settings';

export const StarfieldControls = ({ onBack }: { onBack: () => void }) => {
  const { settings, updateSettings } = useStarfieldSettings();
  const { numStars, speed: starSpeed, isPaused } = settings.value;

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
          {...STAR_SPEED_RANGE}
          value={starSpeed}
          onInput={handleStarSpeedChange}
        />
        <div>[{starSpeed}]</div>
      </FlexCenter>
      <FlexCenter>
        <label>Number of Stars</label>
        <input
          type="range"
          {...NUM_STARS_RANGE}
          value={numStars}
          onInput={handleNumStarsChange}
        />
        <div>[{numStars}]</div>
      </FlexCenter>
      <FlexCenter>
        <ThemedButton onClick={handlePauseToggle}>
          {isPaused ? 'Resume' : 'Pause'}
        </ThemedButton>
        <ThemedButton onClick={onBack}>Back</ThemedButton>
      </FlexCenter>
    </div>
  );
};
