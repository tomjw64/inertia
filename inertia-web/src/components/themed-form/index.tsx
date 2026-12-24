import {
  ComponentChildren,
  InputHTMLAttributes,
  MouseEventHandler,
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
  fill = false,
}: {
  children?: ComponentChildren;
  disabled?: boolean;
  fill?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  path: string;
  search?: Record<string, string>;
}) => {
  if (disabled) {
    return (
      <ThemedButton disabled fill={fill}>
        {children}
      </ThemedButton>
    );
  }
  return (
    <a
      className={classNames(style.button, { [style.fill]: fill })}
      onClick={onClick}
      href={toHref(path, search)}
    >
      {children}
    </a>
  );
};

export const ThemedButton = ({
  children,
  onClick,
  disabled = false,
  fill = false,
  label,
}: {
  children?: ComponentChildren;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  fill?: boolean;
  label?: string;
}) => {
  return (
    <button
      className={classNames(style.button, { [style.fill]: fill })}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
    >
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
  label,
}: {
  value?: InputHTMLAttributes['value'];
  onInput?: InputHTMLAttributes['onInput'];
  numeric?: boolean;
  autofocus?: boolean;
  size?: 'short' | 'medium' | 'long' | 'fill';
  placeholder?: string;
  label?: string;
}) => {
  const numericProps: InputHTMLAttributes = numeric
    ? {
        type: 'number',
        pattern: '[0-9]*',
        inputmode: 'numeric',
        onKeyPress: (event: KeyboardEvent) => {
          if (/^\D$/.test(event.key)) {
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
      aria-label={label}
      {...numericProps}
    />
  );
};
