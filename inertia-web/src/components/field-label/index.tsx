import { ComponentChildren } from 'preact';
import style from './style.module.scss';

export const FieldLabel = ({
  text,
  children,
}: {
  text: string;
  children?: ComponentChildren;
}) => (
  <div className={style.label}>
    <span className={style.text}>{text}</span>
    {children}
  </div>
);
