import { ComponentChildren } from 'preact';
import style from './style.module.scss';
import { FlexCenter } from '../flex-center';
import { FullScreen } from '../full-screen';
import { GameTitle } from '../game-title';
import { ThemedPanel } from '../themed-panel';

export const MenuLayout = ({ children }: { children: ComponentChildren }) => (
  <FullScreen>
    <FlexCenter expand>
      <div className={style.menu}>
        <GameTitle />
        <ThemedPanel>
          <div className={style.content}>{children}</div>
        </ThemedPanel>
      </div>
    </FlexCenter>
  </FullScreen>
);
