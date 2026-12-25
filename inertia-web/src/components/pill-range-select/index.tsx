import { TargetedPointerEvent } from 'preact';
import { useState } from 'preact/hooks';
import classNames from 'classnames';
import style from './style.module.scss';
import { FieldLabel } from '../field-label';

export type Range<T> = { min: T; max: T };

type Drag = { anchor: number; latest: number };

const spanOf = (a: number, b: number): Range<number> => ({
  min: Math.min(a, b),
  max: Math.max(a, b),
});

const describeRange = <T extends string>({ min, max }: Range<T>) =>
  min === max ? `${min} only` : `${min} to ${max}`;

// Browsers hide text while its font loads, so the weights that the labels animate
// through must be ready before the first selection.
[500, 600].forEach((weight) =>
  document.fonts.load(`${weight} 1em 'Chakra Petch'`),
);

// CSS anchor positioning can replace this once Firefox animates `anchor()`.
const publishSegmentEdges = (track: HTMLDivElement | null) => {
  if (track == null) {
    return;
  }
  const segments = Array.from(track.querySelectorAll('button'));
  const observer = new ResizeObserver(() =>
    segments.forEach(({ offsetLeft, offsetWidth }, index) => {
      track.style.setProperty(`--left-${index}`, `${offsetLeft}px`);
      track.style.setProperty(
        `--right-${index}`,
        `${offsetLeft + offsetWidth}px`,
      );
    }),
  );
  segments.forEach((segment) => observer.observe(segment));
  return () => observer.disconnect();
};

export const PillRangeSelect = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: Range<T>;
  onChange: (value: Range<T>) => void;
}) => {
  const [drag, setDrag] = useState<Drag>();
  const selected = {
    min: options.indexOf(value.min),
    max: options.indexOf(value.max),
  };

  const select = ({ min, max }: Range<number>) =>
    onChange({
      min: options[min] ?? value.min,
      max: options[max] ?? value.max,
    });

  const pick = (index: number) =>
    select(
      selected.min === selected.max
        ? spanOf(selected.min, index)
        : spanOf(index, index),
    );

  const indexAt = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const segments = Array.from(event.currentTarget.querySelectorAll('button'));
    const index = segments.findIndex(
      (segment) => event.clientX < segment.getBoundingClientRect().right,
    );
    return index === -1 ? segments.length - 1 : index;
  };

  const startDrag = (event: TargetedPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const index = indexAt(event);
    setDrag({ anchor: index, latest: index });
    pick(index);
  };

  const continueDrag = (event: TargetedPointerEvent<HTMLDivElement>) => {
    const index = indexAt(event);
    if (drag == null || drag.latest === index) {
      return;
    }
    setDrag({ ...drag, latest: index });
    select(spanOf(drag.anchor, index));
  };

  const endDrag = () => setDrag(undefined);

  return (
    <div>
      <FieldLabel text={label}>{describeRange(value)}</FieldLabel>
      <div
        ref={publishSegmentEdges}
        className={style.track}
        role="group"
        aria-label={label}
        onPointerDown={startDrag}
        onPointerMove={continueDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <span
          className={style.thumb}
          style={{
            left: `var(--left-${selected.min})`,
            right: `calc(100% - var(--right-${selected.max}))`,
          }}
        />
        {options.map((option, index) => {
          const isSelected = index >= selected.min && index <= selected.max;
          return (
            <button
              key={option}
              className={classNames(style.option, {
                [style.selected]: isSelected,
              })}
              data-label={option}
              aria-pressed={isSelected}
              onClick={(event) => {
                const isFromKeyboard = event.detail === 0;
                if (isFromKeyboard) {
                  pick(index);
                }
              }}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
};
