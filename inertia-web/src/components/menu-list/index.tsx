import {
  ComponentChildren,
  TargetedFocusEvent,
  TargetedKeyboardEvent,
  TargetedMouseEvent,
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

const closeFromInside = (event: TargetedMouseEvent<HTMLElement>) =>
  event.currentTarget.closest('details')?.removeAttribute('open');

const closeWhenFocusMovesOutside = ({
  currentTarget,
  relatedTarget,
}: TargetedFocusEvent<HTMLDetailsElement>) => {
  if (relatedTarget instanceof Node && !currentTarget.contains(relatedTarget)) {
    currentTarget.open = false;
  }
};

type MenuRowProps = {
  icon: ComponentChildren;
  name: string;
  description: string;
};

const MenuRowContent = ({ icon, name, description }: MenuRowProps) => (
  <>
    <span className={style.icon}>{icon}</span>
    <span className={style.text}>
      <span className={style.name}>{name}</span>
      <span className={style.description}>{description}</span>
    </span>
    <ChevronRightIcon className={style.arrow} />
  </>
);

export const MenuLinkRow = ({
  path,
  ...content
}: MenuRowProps & { path: string }) => (
  <a className={style.row} href={path}>
    <MenuRowContent {...content} />
  </a>
);

export const MenuPopoverRow = ({
  above = false,
  children,
  ...content
}: MenuRowProps & {
  above?: boolean;
  children: ComponentChildren;
}) => (
  <details
    className={classNames(style.item, { [style.above]: above })}
    onKeyDown={closeOnEscape}
    onFocusOut={closeWhenFocusMovesOutside}
  >
    <summary className={style.row}>
      <MenuRowContent {...content} />
    </summary>
    <div className={style.shade} onClick={closeFromInside} />
    <div className={style.popover} tabIndex={-1}>
      {children}
    </div>
  </details>
);
