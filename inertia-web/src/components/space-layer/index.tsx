import classNames from 'classnames';
import { range } from 'es-toolkit';
import { ACTOR_COLORS } from '../../utils/actor-colors';
import { ACTOR_FLIP_ATTR } from '../../utils/actor-flip';
import { Actor, ActorCorners } from '../actor';
import { RenderWhen } from '../utils/RenderWhen';
import style from './style.module.scss';

export type ActorFormation = 'squares' | 'lineup' | 'adrift';

const GRID_PATH = range(17)
  .map((line) => `M${line} 0V16M0 ${line}H16`)
  .join('');

const STARS = [
  { x: 1.4, y: 2.1, radius: 0.06 },
  { x: 3.5, y: 0.9, radius: 0.05 },
  { x: 14.4, y: 2.8, radius: 0.06 },
  { x: 12.7, y: 1.4, radius: 0.05 },
  { x: 2.1, y: 7.1, radius: 0.05 },
  { x: 14.8, y: 7.8, radius: 0.06 },
  { x: 0.9, y: 12.2, radius: 0.06 },
  { x: 4.7, y: 14.4, radius: 0.05 },
  { x: 12.2, y: 13.9, radius: 0.06 },
  { x: 14.6, y: 12.2, radius: 0.05 },
  { x: 7.8, y: 1.9, radius: 0.05 },
  { x: 6.1, y: 4.2, radius: 0.04 },
  { x: 11.1, y: 5.6, radius: 0.05 },
  { x: 2.8, y: 10.1, radius: 0.04 },
  { x: 8.9, y: 15.1, radius: 0.05 },
  { x: 13.2, y: 10.1, radius: 0.04 },
];

const LABELS = [
  { formation: 'lineup', text: 'Ready to launch' },
  { formation: 'adrift', text: 'Paused' },
] as const;

export const SpaceLayer = ({ formation }: { formation?: ActorFormation }) => {
  if (formation == null) {
    return <></>;
  }

  const isInSpace = formation !== 'squares';
  return (
    <>
      <div className={classNames(style.backdrop, { [style.shown]: isInSpace })}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path className={style.grid} d={GRID_PATH} />
          {STARS.map(({ x, y, radius }) => (
            <circle className={style.star} cx={x} cy={y} r={radius} />
          ))}
        </svg>
        {LABELS.map((label) => (
          <div
            className={classNames(style.label, style[label.formation], {
              [style.shown]: label.formation === formation,
            })}
            aria-hidden={label.formation !== formation}
          >
            {label.text}
          </div>
        ))}
      </div>
      <RenderWhen when={isInSpace}>
        {ACTOR_COLORS.map((color) => (
          <Actor
            {...{ [ACTOR_FLIP_ATTR]: color }}
            key={color}
            color={color}
            selected={false}
            corners={ActorCorners.SQUARER}
            class={classNames(style.actor, style[formation], style[color])}
          />
        ))}
      </RenderWhen>
    </>
  );
};
