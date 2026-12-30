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

const closeOnPressOutside = (details: HTMLDetailsElement | null) => {
  if (details == null) {
    return;
  }
  const listener = (event: PointerEvent) => {
    if (!event.composedPath().includes(details)) {
      details.open = false;
    }
  };
  document.addEventListener('pointerdown', listener);
  return () => document.removeEventListener('pointerdown', listener);
};

type MenuRowProps = {
  icon: ComponentChildren;
  name: string;
  description: string;
};

const MenuRow = ({ icon, name, description }: MenuRowProps) => (
  <span className={style.row}>
    <span className={style.icon}>{icon}</span>
    <span className={style.text}>
      <span className={style.name}>{name}</span>
      <span className={style.description}>{description}</span>
    </span>
    <ChevronRightIcon className={style.arrow} />
  </span>
);

export const MenuLinkRow = ({
  path,
  ...row
}: MenuRowProps & { path: string }) => (
  <a className={style.trigger} href={path}>
    <MenuRow {...row} />
  </a>
);

export const MenuPopoverRow = ({
  above = false,
  children,
  ...row
}: MenuRowProps & {
  above?: boolean;
  children: ComponentChildren;
}) => (
  <details
    ref={closeOnPressOutside}
    className={classNames(style.item, { [style.above]: above })}
    onKeyDown={closeOnEscape}
    onFocusOut={closeWhenFocusMovesOutside}
  >
    <summary className={style.trigger}>
      <MenuRow {...row} />
    </summary>
    <div className={style.popover} tabIndex={-1}>
      {children}
    </div>
  </details>
);
