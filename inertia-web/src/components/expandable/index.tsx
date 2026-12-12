import { ComponentChildren } from 'preact';
import classnames from 'classnames';
import style from './style.module.scss';

export const Expandable = ({
  expanded,
  transformOrigin,
  children,
}: {
  expanded: boolean;
  transformOrigin?: string;
  children?: ComponentChildren;
}) => {
  return (
    <div className={classnames(style.wrapper, { [style.expanded]: expanded })}>
      <div className={style.inner} style={{ transformOrigin }}>
        {children}
      </div>
    </div>
  );
};
