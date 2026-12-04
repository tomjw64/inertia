import { ComponentChildren, Ref } from 'preact';
import style from './style.module.scss';

export const Popup = ({
  children,
  elementRef,
}: {
  children: ComponentChildren;
  elementRef: Ref<HTMLDivElement>;
}) => {
  return (
    <div ref={elementRef} className={style.popup}>
      {children}
    </div>
  );
};
