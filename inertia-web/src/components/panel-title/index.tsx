import { ComponentChildren } from 'preact';
import classNames from 'classnames';
import style from './style.module.scss';

export const PanelTitle = ({ children }: { children?: ComponentChildren }) => {
  return <div className={style.title}>{children}</div>;
};

export const EditablePanelTitle = ({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) => {
  return (
    <input
      className={classNames(style.title, style.editable)}
      value={value}
      placeholder={placeholder}
      onInput={(event) => onChange(event.currentTarget.value)}
    />
  );
};
