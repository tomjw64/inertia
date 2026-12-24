import { clamp, range } from 'es-toolkit';
import style from './style.module.scss';
import { FieldLabel } from '../field-label';

const NOTCHES = 1000;
const NUM_MARKS = 20;

const KEY_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

// Squaring gives small values most of the travel and keeps zero reachable.
const toFraction = (position: number) => position ** 2;
const toPosition = (fraction: number) => Math.sqrt(fraction);

const MARKS = range(NUM_MARKS + 1).map((index) => ({
  position: toPosition(index / NUM_MARKS),
  isMajor: index % 5 === 0,
}));

export const GrooveSlider = ({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}) => {
  const position = toPosition((value - min) / (max - min));

  const change = (next: number) => {
    const stepped = Math.round(next / step) * step;
    onChange(clamp(parseFloat(stepped.toFixed(4)), min, max));
  };

  return (
    <div>
      <FieldLabel text={label} />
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
          aria-label={label}
          aria-valuetext={format(value)}
          min={0}
          max={NOTCHES}
          value={Math.round(position * NOTCHES)}
          onInput={(event) =>
            change(
              min +
                toFraction(event.currentTarget.valueAsNumber / NOTCHES) *
                  (max - min),
            )
          }
          onKeyDown={(event) => {
            const direction = KEY_STEPS[event.key];
            if (direction == null) {
              return;
            }
            event.preventDefault();
            change(value + direction * step);
          }}
        />
      </div>
    </div>
  );
};
