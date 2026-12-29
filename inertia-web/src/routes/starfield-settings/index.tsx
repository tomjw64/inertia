import ArrowBackIcon from '@material-symbols/svg-600/outlined/arrow_back.svg';
import { useLocation } from 'preact-iso';
import style from './style.module.scss';
import { MenuLayout } from '../../components/menu-layout';
import { StarfieldControls } from '../../components/starfield-controls';
import { ThemedButton } from '../../components/themed-form';

export const StarfieldSettingsPage = () => {
  const { route } = useLocation();
  return (
    <MenuLayout>
      <div className={style.header}>
        <ThemedButton ariaLabel="Back" onClick={() => route('/')}>
          <ArrowBackIcon />
        </ThemedButton>
        <h2 className={style.title}>Starfield</h2>
      </div>
      <StarfieldControls />
    </MenuLayout>
  );
};
