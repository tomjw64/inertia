import { clamp, range } from 'es-toolkit';
import style from './style.module.scss';

const NUM_MARKS = 20;

const KEY_DIRECTIONS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

// Squaring the position gives small values most of the travel.
const toFraction = (position: number) => position ** 2;
const toPosition = (fraction: number) => Math.sqrt(fraction);

const MARKS = range(NUM_MARKS + 1).map((index) => ({
  position: toPosition(index / NUM_MARKS),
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
  const position = toPosition(value / max);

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
          change(toFraction(event.currentTarget.valueAsNumber) * max)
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
