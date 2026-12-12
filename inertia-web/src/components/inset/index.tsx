import { ComponentChildren } from 'preact';
import classNames from 'classnames';
import style from './style.module.scss';

export const Inset = ({
  children,
  compact,
}: {
  children?: ComponentChildren;
  compact?: boolean;
}) => {
  return (
    <div className={classNames(style.inset, { [style.compact]: compact })}>
      {children}
    </div>
  );
};
