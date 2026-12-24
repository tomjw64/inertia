import { useLocation } from 'preact-iso';
import ArrowBackIcon from '@material-symbols/svg-600/outlined/arrow_back.svg';
import style from './style.module.scss';
import { MenuLayout } from '../../components/menu-layout';
import { StarfieldControls } from '../../components/starfield-controls';
import { ThemedButton, ThemedFormLine } from '../../components/themed-form';

export const StarfieldSettingsPage = () => {
  const { route } = useLocation();
  return (
    <MenuLayout>
      <div className={style.header}>
        <div className={style.back}>
          <ThemedFormLine fill>
            <ThemedButton label="Back" onClick={() => route('/')}>
              <ArrowBackIcon />
            </ThemedButton>
          </ThemedFormLine>
        </div>
        <h2 className={style.title}>Starfield</h2>
      </div>
      <StarfieldControls />
    </MenuLayout>
  );
};
