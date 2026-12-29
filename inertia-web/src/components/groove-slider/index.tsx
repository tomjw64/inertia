import { clamp, range } from 'es-toolkit';
import style from './style.module.scss';

const NUM_MARKS = 20;

const KEY_DIRECTIONS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

// A position is a fraction of the track. Squaring it gives small values most of the travel.
const positionToValue = (position: number, max: number) => position ** 2 * max;
const valueToPosition = (value: number, max: number) => Math.sqrt(value / max);

const MARKS = range(NUM_MARKS + 1).map((index) => ({
  position: valueToPosition(index, NUM_MARKS),
  isMajor: index % 5 === 0,
}));

export const GrooveSlider = ({
  ariaLabel,
  value,
  max,
  step,
  format,
  onChange,
}: {
  ariaLabel: string;
  value: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}) => {
  const position = valueToPosition(value, max);

  const change = (next: number) =>
    onChange(clamp(Math.round(next / step) * step, 0, max));

  return (
    <div className={style.groove}>
      {MARKS.map(({ position, isMajor }) => (
        <span
          key={position}
          className={isMajor ? style.majorMark : style.mark}
          style={{ '--position': position }}
        />
      ))}
      <span className={style.handle} style={{ '--position': position }}>
        {format(value)}
      </span>
      <input
        className={style.input}
        type="range"
        aria-label={ariaLabel}
        aria-valuetext={format(value)}
        max={1}
        step={0.001}
        value={position}
        onInput={(event) =>
          change(positionToValue(event.currentTarget.valueAsNumber, max))
        }
        onKeyDown={(event) => {
          const direction = KEY_DIRECTIONS[event.key];
          if (direction == null) {
            return;
          }
          event.preventDefault();
          change(value + direction * step);
        }}
      />
    </div>
  );
};
