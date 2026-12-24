import { ComponentChildren } from 'preact';
import classNames from 'classnames';
import ChevronRightIcon from '@material-symbols/svg-600/outlined/chevron_right.svg';
import style from './style.module.scss';
import { Popover } from '../popover';
import { RenderWhen } from '../utils/RenderWhen';

export const MenuSection = ({
  title,
  children,
}: {
  title: string;
  children: ComponentChildren;
}) => (
  <section>
    <h2 className={style.heading}>{title}</h2>
    <MenuList>{children}</MenuList>
  </section>
);

export const MenuList = ({ children }: { children: ComponentChildren }) => (
  <div className={style.list}>{children}</div>
);

export const MenuRowPair = ({ children }: { children: ComponentChildren }) => (
  <div className={style.pair}>{children}</div>
);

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
  <div className={style.item}>
    <a className={style.row} href={path}>
      <MenuRowContent {...content} />
    </a>
  </div>
);

export const MenuPopoverRow = ({
  isOpen,
  onOpen,
  onClose,
  children,
  ...content
}: MenuRowProps & {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ComponentChildren;
}) => (
  <div
    className={classNames(style.item, { [style.open]: isOpen })}
    onKeyDown={(event) => {
      if (!isOpen || event.key !== 'Escape') {
        return;
      }
      event.currentTarget.querySelector('button')?.focus();
      onClose();
    }}
  >
    <button
      className={style.row}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      onClick={isOpen ? onClose : onOpen}
    >
      <MenuRowContent {...content} />
    </button>
    <RenderWhen when={isOpen}>
      <Popover label={content.name}>{children}</Popover>
    </RenderWhen>
  </div>
);
