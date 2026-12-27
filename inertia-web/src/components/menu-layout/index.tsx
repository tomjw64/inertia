import { ComponentChildren } from 'preact';
import style from './style.module.scss';
import { ThemedPanel } from '../themed-panel';

export const MenuLayout = ({ children }: { children: ComponentChildren }) => (
  <div className={style.layout}>
    <ThemedPanel>
      <div className={style.content}>{children}</div>
    </ThemedPanel>
  </div>
);
