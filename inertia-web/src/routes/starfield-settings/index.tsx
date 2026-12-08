import style from './style.module.scss';
import { StarfieldControls } from '../../components/starfield-controls';
import { ThemedLinkButton } from '../../components/themed-form';

export const StarfieldSettingsPage = () => {
  return (
    <div class={style.room}>
      <StarfieldControls
        actions={<ThemedLinkButton href="/">Back</ThemedLinkButton>}
      />
    </div>
  );
};
