import style from './style.module.scss';
import { StarfieldControls } from '../../components/starfield-controls';

export const StarfieldSandbox = () => {
  return (
    <div class={style.room}>
      <StarfieldControls />
    </div>
  );
};
