import { ComponentChildren } from 'preact';
import style from './style.module.scss';

export const ReserveSpace = ({
  widest,
  children,
}: {
  widest: ComponentChildren;
  children: ComponentChildren;
}) => (
  <span className={style.stack}>
    <span>{children}</span>
    <span className={style.hidden}>{widest}</span>
  </span>
);
