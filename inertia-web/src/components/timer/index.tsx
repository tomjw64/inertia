import { Signal, useComputed } from '@preact/signals';
import style from './style.module.scss';
import { mmssccFormat } from '../../utils/time';
import classNames from 'classnames';

export const Timer = ({ time, paused }: { time: Signal; paused?: boolean }) => {
  const timeFormatted = useComputed(() => mmssccFormat(time.value));

  return (
    <div className={classNames(style.timer, { [style.paused]: paused })}>
      {timeFormatted}
    </div>
  );
};
