import { useLocation } from 'preact-iso';
import style from './style.module.scss';
import { StarfieldControls } from '../../components/starfield-controls';

export const StarfieldSettingsPage = () => {
  const { route } = useLocation();
  return (
    <div class={style.room}>
      <StarfieldControls onBack={() => route('/')} />
    </div>
  );
};
