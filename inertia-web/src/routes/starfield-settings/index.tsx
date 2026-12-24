import { useLocation } from 'preact-iso';
import ArrowBackIcon from '@material-symbols/svg-600/outlined/arrow_back.svg';
import style from './style.module.scss';
import { MenuLayout } from '../../components/menu-layout';
import { PanelTitle } from '../../components/panel-title';
import { StarfieldControls } from '../../components/starfield-controls';
import { ThemedButton } from '../../components/themed-form';

export const StarfieldSettingsPage = () => {
  const { route } = useLocation();
  return (
    <MenuLayout>
      <div className={style.header}>
        <ThemedButton label="Back" onClick={() => route('/')}>
          <ArrowBackIcon />
        </ThemedButton>
        <PanelTitle>Starfield</PanelTitle>
      </div>
      <StarfieldControls />
    </MenuLayout>
  );
};
