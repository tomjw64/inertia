import style from './style.module.scss';

const DOTLESS_I = '\u{131}';

export const GameTitle = () => (
  <h1 className={style.title} aria-label="Inertia">
    <span className={style.word} aria-hidden="true">
      Inert<span className={style.goalDotted}>{DOTLESS_I}</span>a
    </span>
  </h1>
);
