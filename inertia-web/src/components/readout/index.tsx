import { ComponentChildren } from 'preact';
import style from './style.module.scss';

export const Readout = ({ children }: { children: ComponentChildren }) => {
  return <div className={style.readout}>{children}</div>;
};
