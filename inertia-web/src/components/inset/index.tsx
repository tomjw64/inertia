import { ComponentChildren } from 'preact';
import style from './style.module.scss';

export const Inset = ({ children }: { children?: ComponentChildren }) => {
  return <div className={style.inset}>{children}</div>;
};
