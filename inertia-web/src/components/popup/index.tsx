import { ComponentChildren, Ref } from 'preact';
import style from './style.module.scss';

export const Popup = ({
  children,
  ref,
}: {
  children: ComponentChildren;
  ref: Ref<HTMLDivElement>;
}) => {
  return (
    <div ref={ref} className={style.popup}>
      {children}
    </div>
  );
};
