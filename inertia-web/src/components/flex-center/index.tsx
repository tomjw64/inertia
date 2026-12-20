import { ComponentChildren } from 'preact';
import style from './style.module.scss';
import classNames from 'classnames';

type CommonProps = {
  wrap?: boolean;
  expand?: boolean;
  children?: ComponentChildren;
};
type AlignmentProps =
  | {
      justify?: string;
      column?: undefined;
      align?: undefined;
    }
  | {
      justify?: string;
      column: false;
      align?: undefined;
    }
  | {
      justify?: undefined;
      column: true;
      align?: string;
    };
type Props = CommonProps & AlignmentProps;

export const FlexCenter = ({
  children,
  column,
  wrap,
  justify,
  expand,
  align,
}: Props) => (
  <div
    className={classNames(style.wrapper, wrap ? style.wrap : style.nowrap, {
      [style.column]: column,
      [style.expand]: expand,
    })}
    style={{ justifyContent: justify, alignItems: align }}
  >
    {children}
  </div>
);
