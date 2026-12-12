import classNames from 'classnames';
import style from './style.module.scss';

type Props =
  | {
      vertical: true;
      text?: never;
      narrow?: never;
    }
  | {
      vertical?: false;
      text?: string;
      narrow?: boolean;
    };

export const Divider = ({ text, narrow, vertical }: Props) => {
  if (vertical) {
    return <div className={style.vertical} />;
  }
  return (
    <div
      className={classNames(style.divider, {
        [style.withText]: !!text,
        [style.narrow]: narrow,
      })}
    >
      {text}
    </div>
  );
};
