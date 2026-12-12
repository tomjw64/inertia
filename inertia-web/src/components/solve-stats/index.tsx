import { Signal } from '@preact/signals';
import { ComponentChildren } from 'preact';
import classNames from 'classnames';
import { Timer } from '../timer';
import { Inset } from '../inset';
import { Divider } from '../divider';
import style from './style.module.scss';

const Stat = ({
  label,
  children,
  className,
}: {
  label: string;
  children: ComponentChildren;
  className?: string;
}) => (
  <div className={classNames(style.stat, className)}>
    <span className={style.label}>{label}</span>
    <div className={style.value}>{children}</div>
  </div>
);

export const SolveStats = ({
  time,
  paused,
  moves,
  best,
  tries,
}: {
  time: Signal<number>;
  paused: boolean;
  moves: number;
  best?: number;
  tries: number;
}) => (
  <Inset>
    <div className={style.stats}>
      <Stat label="Time" className={style.time}>
        <Timer time={time} paused={paused} />
      </Stat>
      <div className={style.rule}>
        <Divider vertical />
      </div>
      <Stat label="Moves">{moves}</Stat>
      <Stat label="Best">{best ?? '-'}</Stat>
      <Stat label="Tries">{tries}</Stat>
    </div>
  </Inset>
);
