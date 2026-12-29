import classNames from 'classnames';
import style from './style.module.scss';

type Props =
  | {
      vertical: true;
      text?: never;
    }
  | {
      vertical?: false;
      text?: string;
    };

export const Divider = ({ text, vertical }: Props) => {
  if (vertical) {
    return <div className={style.vertical} />;
  }
  return (
    <div
      className={classNames(style.divider, {
        [style.withText]: !!text,
      })}
    >
      {text}
    </div>
  );
};
