import classNames from 'classnames';
import style from './style.module.scss';

type Props =
  | {
      vertical: true;
      text?: never;
      compact?: never;
    }
  | {
      vertical?: false;
      text?: string;
      compact?: boolean;
    };

export const Divider = ({ text, compact, vertical }: Props) => {
  if (vertical) {
    return <div className={style.vertical} />;
  }
  return (
    <div
      className={classNames(style.divider, {
        [style.withText]: !!text,
        [style.compact]: compact,
      })}
    >
      {text}
    </div>
  );
};
