import { ComponentChildren } from 'preact';
import style from './style.module.scss';
import { ThemedPanel } from '../themed-panel';

const GameTitle = () => (
  <h1 className={style.title} aria-label="Inertia">
    <span className={style.word} aria-hidden="true">
      Inert
      <span className={style.goalDotted}>
        <span className={style.stem}>i</span>
      </span>
      a
    </span>
  </h1>
);

export const MenuLayout = ({ children }: { children: ComponentChildren }) => (
  <div className={style.layout}>
    <GameTitle />
    <ThemedPanel>
      <div className={style.content}>{children}</div>
    </ThemedPanel>
  </div>
);
