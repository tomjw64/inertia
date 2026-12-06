import { ComponentChildren } from 'preact';
import style from './style.module.scss';
import { Sparkle } from '../svg/sparkle';

export const UpdateTag = ({ children }: { children?: ComponentChildren }) => {
  return (
    <div className={style.updateTag}>
      <span className={style.star}>
        <Sparkle />
      </span>
      {children}
    </div>
  );
};
