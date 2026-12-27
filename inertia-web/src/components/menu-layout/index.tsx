import { ComponentChildren } from 'preact';
import style from './style.module.scss';
import { GameTitle } from '../game-title';
import { ThemedPanel } from '../themed-panel';

export const MenuLayout = ({ children }: { children: ComponentChildren }) => (
  <div className={style.layout}>
    <GameTitle />
    <ThemedPanel>
      <div className={style.content}>{children}</div>
    </ThemedPanel>
  </div>
);
