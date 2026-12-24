import { useStarfieldSettings } from '../starfield/settings';
import { GrooveSlider } from '../groove-slider';
import { ThemedButton, ThemedFormLine } from '../themed-form';
import style from './style.module.scss';
import {
  DEFAULT_STARFIELD_SETTINGS,
  NUM_STARS_RANGE,
  STAR_SPEED_RANGE,
} from '../../utils/starfield-settings';

export const StarfieldControls = () => {
  const { settings, updateSettings } = useStarfieldSettings();
  const { numStars, speed, isPaused, isPartyTime } = settings.value;

  return (
    <div className={style.controls}>
      <GrooveSlider
        label="Speed"
        {...STAR_SPEED_RANGE}
        value={speed}
        format={(value) => value.toFixed(1)}
        onChange={(speed) => updateSettings({ speed, isPaused: false })}
      />
      <GrooveSlider
        label="Stars"
        {...NUM_STARS_RANGE}
        value={numStars}
        format={(value) => value.toLocaleString('en-US')}
        onChange={(numStars) => updateSettings({ numStars })}
      />
      <div className={style.buttons}>
        <ThemedFormLine fill>
          <ThemedButton onClick={() => updateSettings({ isPaused: !isPaused })}>
            {isPaused ? 'Resume' : 'Pause'}
          </ThemedButton>
        </ThemedFormLine>
        <ThemedFormLine fill>
          <ThemedButton
            onClick={() => updateSettings({ isPartyTime: !isPartyTime })}
          >
            {isPartyTime ? 'End Party' : 'Party Time'}
          </ThemedButton>
        </ThemedFormLine>
      </div>
      <button
        className={style.reset}
        onClick={() => updateSettings(DEFAULT_STARFIELD_SETTINGS)}
      >
        Reset
      </button>
    </div>
  );
};
