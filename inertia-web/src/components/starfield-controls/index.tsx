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

  return (
    <div>
      <div class={style.sliders}>
        <label>Star Speed</label>
        <input
          type="range"
          {...STAR_SPEED_RANGE}
          value={starSpeed}
          onInput={(e) =>
            updateSettings({ speed: parseFloat(e.currentTarget.value) })
          }
        />
        <div class={style.sliderValue}>[{starSpeed.toFixed(1)}]</div>
        <label>Number of Stars</label>
        <input
          type="range"
          {...NUM_STARS_RANGE}
          value={numStars}
          onInput={(e) =>
            updateSettings({ numStars: parseInt(e.currentTarget.value) })
          }
        />
        <div class={style.sliderValue}>[{numStars}]</div>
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
        <ThemedButton onClick={onBack}>Back</ThemedButton>
      </FlexCenter>
    </div>
  );
};
