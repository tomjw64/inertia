import { Signal } from '@preact/signals';
import { ComponentChildren } from 'preact';
import { Timer } from '../timer';
import { Inset } from '../inset';
import { Divider } from '../divider';
import style from './style.module.scss';

const Stat = ({
  label,
  children,
}: {
  label: string;
  children: ComponentChildren;
}) => (
  <>
    <span className={style.label}>{label}</span>
    {children}
  </>
);

const NumberStat = ({
  label,
  value,
}: {
  label: string;
  value: ComponentChildren;
}) => (
  <Stat label={label}>
    <span className={style.value}>{value}</span>
  </Stat>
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
      <Stat label="Time">
        <div className={style.time}>
          <Timer time={time} paused={paused} />
        </div>
      </Stat>
      <div className={style.rule}>
        <Divider vertical />
      </div>
      <NumberStat label="Moves" value={moves} />
      <NumberStat label="Best" value={best ?? '-'} />
      <NumberStat label="Tries" value={tries} />
    </div>
  </Inset>
);
