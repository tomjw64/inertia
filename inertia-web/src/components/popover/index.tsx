import { ComponentChildren } from 'preact';
import style from './style.module.scss';
import { focusOnMount } from '../../utils/focus-on-mount';

export const PopoverShade = ({ onClick }: { onClick: () => void }) => (
  <div className={style.shade} onClick={onClick} />
);

export const Popover = ({
  label,
  children,
}: {
  label: string;
  children: ComponentChildren;
}) => (
  <div
    ref={focusOnMount}
    className={style.popover}
    role="dialog"
    aria-label={label}
    tabIndex={-1}
  >
    {children}
  </div>
);
