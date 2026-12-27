import { ComponentChildren } from 'preact';
import style from './style.module.scss';
import { FlexCenter } from '../flex-center';
import { FullScreen } from '../full-screen';
import { ThemedPanel } from '../themed-panel';

export const MenuLayout = ({ children }: { children: ComponentChildren }) => (
  <FullScreen>
    <FlexCenter expand>
      <div className={style.menu}>
        <ThemedPanel>
          <div className={style.content}>{children}</div>
        </ThemedPanel>
      </div>
    </FlexCenter>
  </FullScreen>
);
