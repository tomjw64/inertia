import style from './style.module.scss';
import { StarfieldControls } from '../../components/starfield-controls';
import { ThemedLinkButton } from '../../components/themed-form';
import { FlexCenter } from '../../components/flex-center';

export const StarfieldSettingsPage = () => {
  return (
    <div class={style.room}>
      <FlexCenter column>
        <StarfieldControls />
        <ThemedLinkButton href="/">Back</ThemedLinkButton>
      </FlexCenter>
    </div>
  );
};
