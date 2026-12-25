import {
  ComponentChildren,
  InputHTMLAttributes,
  MouseEventHandler,
  SelectHTMLAttributes,
} from 'preact';
import style from './style.module.scss';
import classNames from 'classnames';

export const ThemedFormLine = ({
  children,
}: {
  children?: ComponentChildren;
}) => {
  return <div className={style.formLine}>{children}</div>;
};

export const ThemedFormLabel = ({
  children,
}: {
  children?: ComponentChildren;
}) => {
  return <div className={style.label}>{children}</div>;
};

const toHref = (path: string, search: Record<string, string>) => {
  const query = new URLSearchParams(search).toString();
  return query ? `${path}?${query}` : path;
};

export const ThemedLinkButton = ({
  children,
  path,
  search = {},
  onClick,
  disabled = false,
}: {
  children?: ComponentChildren;
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  path: string;
  search?: Record<string, string>;
}) => {
  if (disabled) {
    return <ThemedButton disabled>{children}</ThemedButton>;
  }
  return (
    <a className={style.button} onClick={onClick} href={toHref(path, search)}>
      {children}
    </a>
  );
};

export const ThemedButton = ({
  children,
  onClick,
  disabled = false,
}: {
  children?: ComponentChildren;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
}) => {
  return (
    <button className={style.button} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
};

export const ThemedInput = ({
  value,
  onInput,
  numeric,
  size = 'medium',
  autofocus = false,
  placeholder,
}: {
  value?: InputHTMLAttributes['value'];
  onInput?: InputHTMLAttributes['onInput'];
  numeric?: boolean;
  autofocus?: boolean;
  size?: 'short' | 'medium' | 'long';
  placeholder?: string;
}) => {
  const numericProps: InputHTMLAttributes = numeric
    ? {
        type: 'number',
        pattern: '[0-9]*',
        inputmode: 'numeric',
        onKeyPress: (event: KeyboardEvent) => {
          if (!/[0-9]/.test(event.key)) {
            event.preventDefault();
          }
        },
      }
    : {};
  return (
    <input
      autoFocus={autofocus}
      autofocus={autofocus}
      className={classNames(style.input, style[size])}
      value={value}
      onInput={onInput}
      placeholder={placeholder}
      {...numericProps}
    />
  );
};

export type SelectOption<T> = {
  text: string;
  value: T;
};
export const ThemedSelect = <T extends SelectHTMLAttributes['value']>({
  options,
  value,
  onChange,
}: {
  options: SelectOption<T>[];
  value: T;
  onChange: (selected: T) => void;
}) => {
  return (
    <select
      className={style.select}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value as T)}
    >
      {options.map(({ text, value }) => (
        <option value={value}>{text}</option>
      ))}
    </select>
  );
};
