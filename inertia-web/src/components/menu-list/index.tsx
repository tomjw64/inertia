import {
  ComponentChildren,
  TargetedFocusEvent,
  TargetedKeyboardEvent,
} from 'preact';
import classNames from 'classnames';
import ChevronRightIcon from '@material-symbols/svg-600/outlined/chevron_right.svg';
import style from './style.module.scss';

export const MenuList = ({ children }: { children: ComponentChildren }) => (
  <div className={style.list}>{children}</div>
);

export const MenuRowPair = ({ children }: { children: ComponentChildren }) => (
  <div className={style.pair}>{children}</div>
);

const closeOnEscape = (event: TargetedKeyboardEvent<HTMLDetailsElement>) => {
  if (event.key !== 'Escape') {
    return;
  }
  event.currentTarget.open = false;
  event.currentTarget.querySelector('summary')?.focus();
};

const closeWhenFocusMovesOutside = ({
  currentTarget,
  relatedTarget,
}: TargetedFocusEvent<HTMLDetailsElement>) => {
  if (relatedTarget instanceof Node && !currentTarget.contains(relatedTarget)) {
    currentTarget.open = false;
  }
};

export const MenuPopoverRow = ({
  above = false,
  icon,
  name,
  description,
  children,
}: {
  above?: boolean;
  icon: ComponentChildren;
  name: string;
  description: string;
  children: ComponentChildren;
}) => (
  <details
    className={classNames(style.item, { [style.above]: above })}
    onKeyDown={closeOnEscape}
    onFocusOut={closeWhenFocusMovesOutside}
  >
    <summary className={style.row}>
      <span className={style.icon}>{icon}</span>
      <span className={style.text}>
        <span className={style.name}>{name}</span>
        <span className={style.description}>{description}</span>
      </span>
      <ChevronRightIcon className={style.arrow} />
    </summary>
    <div className={style.popover} tabIndex={-1}>
      {children}
    </div>
  </details>
);
