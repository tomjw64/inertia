import classNames from 'classnames';
import style from './style.module.scss';

export type MeterTone = 'muted' | 'red' | 'yellow' | 'green' | 'blue';

export type MeterProps = {
  labels: string[];
  level: number;
  tone: MeterTone;
};

export const Meter = ({ labels, level, tone }: MeterProps) => (
  <div className={style.meter}>
    <div className={style.row}>
      {labels.map((label, idx) => (
        <div
          key={label}
          className={classNames(style.segment, {
            [style[tone]!]: idx <= level,
          })}
        />
      ))}
    </div>
    <div className={style.row}>
      {labels.map((label, idx) => (
        <span
          key={label}
          className={classNames(style.label, {
            [style.currentLevelLabel]: idx === level,
          })}
        >
          {label}
        </span>
      ))}
    </div>
  </div>
);
