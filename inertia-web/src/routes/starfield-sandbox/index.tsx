import style from './style.module.scss';
import { signal } from '@preact/signals';
import { StarfieldProps } from '../../components/starfield';
import { StarfieldControls } from '../../components/starfield-controls';

export const sandboxStarfieldSettings = signal<Required<StarfieldProps>>({
  numStars: 1000,
  speed: 4,
  isPaused: false,
});

export const StarfieldSandbox = () => {
  return (
    <div class={style.room}>
      <StarfieldControls settings={sandboxStarfieldSettings} />
    </div>
  );
};
