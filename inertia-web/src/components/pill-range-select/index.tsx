import { TargetedPointerEvent } from 'preact';
import { useState } from 'preact/hooks';
import classNames from 'classnames';
import { clamp } from 'es-toolkit';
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
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const position = (event.clientX - left) / width;
    return clamp(Math.floor(position * options.length), 0, options.length - 1);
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
            '--start': selected.min / options.length,
            '--end': 1 - (selected.max + 1) / options.length,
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
