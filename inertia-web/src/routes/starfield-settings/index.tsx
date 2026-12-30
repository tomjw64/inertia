import ArrowBackIcon from '@material-symbols/svg-600/outlined/arrow_back.svg';
import { useLocation } from 'preact-iso';
import style from './style.module.scss';
import { MenuLayout } from '../../components/menu-layout';
import { StarfieldControls } from '../../components/starfield-controls';
import { ThemedButton } from '../../components/themed-form';
import { RenderWhen } from '../../components/utils/RenderWhen';
import { usePrefersReducedMotion } from '../../utils/hooks/use-prefers-reduced-motion';

export const StarfieldSettingsPage = () => {
  const { route } = useLocation();
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <MenuLayout>
      <div className={style.header}>
        <ThemedButton ariaLabel="Back" onClick={() => route('/')}>
          <ArrowBackIcon />
        </ThemedButton>
        <h2 className={style.title}>Starfield</h2>
      </div>
      <RenderWhen when={prefersReducedMotion}>
        <p className={style.reducedMotionNote}>
          The starfield is off because your device prefers reduced motion.
        </p>
      </RenderWhen>
      <StarfieldControls />
    </MenuLayout>
  );
};
