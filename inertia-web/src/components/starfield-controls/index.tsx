import { useStarfieldSettings } from '../starfield/settings';
import { FlexCenter } from '../flex-center';
import { GrooveSlider } from '../groove-slider';
import { ThemedButton, ThemedFormLabel } from '../themed-form';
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
    <div>
      <div className={style.sliders}>
        <div>
          <ThemedFormLabel above>Speed</ThemedFormLabel>
          <GrooveSlider
            ariaLabel="Speed"
            value={speed}
            max={STAR_SPEED_RANGE.max}
            step={STAR_SPEED_RANGE.step}
            format={(value) => value.toFixed(1)}
            onChange={(speed) => updateSettings({ speed })}
          />
        </div>
        <div>
          <ThemedFormLabel above>Stars</ThemedFormLabel>
          <GrooveSlider
            ariaLabel="Stars"
            value={numStars}
            max={NUM_STARS_RANGE.max}
            step={NUM_STARS_RANGE.step}
            format={(value) => value.toLocaleString('en-US')}
            onChange={(numStars) => updateSettings({ numStars })}
          />
        </div>
      </div>
      <FlexCenter>
        <ThemedButton onClick={() => updateSettings({ isPaused: !isPaused })}>
          {isPaused ? 'Resume' : 'Pause'}
        </ThemedButton>
        <ThemedButton
          onClick={() => updateSettings({ isPartyTime: !isPartyTime })}
        >
          {isPartyTime ? 'End Party' : 'Party Time'}
        </ThemedButton>
        <ThemedButton
          onClick={() => updateSettings(DEFAULT_STARFIELD_SETTINGS)}
        >
          Reset
        </ThemedButton>
      </FlexCenter>
    </div>
  );
};
