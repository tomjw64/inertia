import { TargetedEvent } from 'preact';
import { useStarfieldSettings } from '../starfield/settings';
import { FlexCenter } from '../flex-center';
import { ThemedButton } from '../themed-form';
import style from './style.module.scss';
import {
  DEFAULT_STARFIELD_SETTINGS,
  NUM_STARS_RANGE,
  STAR_SPEED_RANGE,
} from '../../utils/starfield-settings';

export const StarfieldControls = ({ onBack }: { onBack: () => void }) => {
  const { settings, updateSettings } = useStarfieldSettings();
  const { numStars, speed: starSpeed, isPaused, isPartyTime } = settings.value;

  const handleStarSpeedChange = (e: TargetedEvent<HTMLInputElement>) => {
    updateSettings({ speed: parseFloat(e.currentTarget.value) });
  };

  const handleNumStarsChange = (e: TargetedEvent<HTMLInputElement>) => {
    updateSettings({ numStars: parseInt(e.currentTarget.value) });
  };

  const handlePauseToggle = () => {
    updateSettings({ isPaused: !isPaused });
  };

  const handlePartyTimeToggle = () => {
    updateSettings({ isPartyTime: !isPartyTime });
  };

  const handleReset = () => {
    updateSettings(DEFAULT_STARFIELD_SETTINGS);
  };

  return (
    <div>
      <div class={style.sliders}>
        <label>Star Speed</label>
        <input
          type="range"
          {...STAR_SPEED_RANGE}
          value={starSpeed}
          onInput={handleStarSpeedChange}
        />
        <div class={style.sliderValue}>[{starSpeed.toFixed(1)}]</div>
        <label>Number of Stars</label>
        <input
          type="range"
          {...NUM_STARS_RANGE}
          value={numStars}
          onInput={handleNumStarsChange}
        />
        <div class={style.sliderValue}>[{numStars}]</div>
      </div>
      <FlexCenter>
        <ThemedButton onClick={handlePauseToggle}>
          {isPaused ? 'Resume' : 'Pause'}
        </ThemedButton>
        <ThemedButton onClick={handlePartyTimeToggle}>
          {isPartyTime ? 'End Party' : 'Party Time'}
        </ThemedButton>
        <ThemedButton onClick={handleReset}>Reset</ThemedButton>
        <ThemedButton onClick={onBack}>Back</ThemedButton>
      </FlexCenter>
    </div>
  );
};
