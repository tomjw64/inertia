import classNames from 'classnames';
import { SVGAttributes } from 'preact';
import { ActorColor } from '../../utils/actor-colors';
import style from './style.module.scss';

export enum ActorCorners {
  ROUND = 'round',
  SQUARER = 'squarer',
  SQUARE = 'square',
}

const BOTTOM_CORNER_RADIUS: Record<ActorCorners, number> = {
  [ActorCorners.ROUND]: 28,
  [ActorCorners.SQUARER]: 10,
  [ActorCorners.SQUARE]: 3,
};

const SHOULDER_EDGE = 79.6;
const SPARKLE_PATH =
  'M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z';

const bottomEdge = (radius: number, endX: number, endY: number) => {
  const arc = `A${radius} ${radius} 0 0 1`;
  return `${arc} ${97 - radius} 97H${3 + radius}${arc} ${endX} ${endY}`;
};

const outlinePath = (radius: number) => {
  const corner = 97 - radius;
  return `M31 3H69A28 28 0 0 1 97 31V${corner}${bottomEdge(radius, 3, corner)}V31A28 28 0 0 1 31 3Z`;
};

const shouldersPath = (radius: number) => {
  const corner = 97 - radius;
  const inset =
    SHOULDER_EDGE <= corner
      ? 0
      : radius - Math.sqrt(radius ** 2 - (SHOULDER_EDGE - corner) ** 2);
  const [left, right] = [3 + inset, 97 - inset];
  const top = `M${left} ${SHOULDER_EDGE}C9 74 16 70 26 69H74C84 70 91 74 ${right} ${SHOULDER_EDGE}`;
  if (inset > 0) {
    return `${top}${bottomEdge(radius, left, SHOULDER_EDGE)}Z`;
  }
  return `${top}V${corner}${bottomEdge(radius, 3, corner)}Z`;
};

const PATHS = Object.fromEntries(
  Object.values(ActorCorners).map((corners) => {
    const radius = BOTTOM_CORNER_RADIUS[corners];
    return [
      corners,
      { outline: outlinePath(radius), shoulders: shouldersPath(radius) },
    ];
  }),
) as Record<ActorCorners, { outline: string; shoulders: string }>;

type ActorProps = Omit<
  SVGAttributes<SVGSVGElement>,
  'color' | 'className' | 'role' | 'aria-label'
> & {
  color: ActorColor;
  selected: boolean;
  corners: ActorCorners;
};

export const Actor = ({
  color,
  selected,
  corners,
  class: className,
  ...svgProps
}: ActorProps) => {
  const { outline, shoulders } = PATHS[corners];
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={`${color} astronaut`}
      class={classNames(className, style.actor, style[color], {
        [style.selected]: selected,
      })}
      {...svgProps}
    >
      <path class={style.pack} d={outline} />
      <path
        class={style.suit}
        d={shoulders}
        stroke="#222"
        stroke-width="5"
        stroke-linejoin="round"
      />
      <g fill="none" stroke="#222" stroke-width="3.5" stroke-linecap="round">
        <path d="M15 71C17 81 21 89 27.5 96" />
        <path d="M85 71C83 81 79 89 72.5 96" />
      </g>
      <g transform="translate(11 10) scale(0.78)">
        <rect
          class={style.suit}
          x="3"
          y="3"
          width="94"
          height="94"
          rx="44"
          stroke="#222"
          stroke-width="6"
        />
        <rect
          x="41"
          y="10"
          width="18"
          height="9"
          rx="4.5"
          fill="#fff6b0"
          stroke="#222"
          stroke-width="3.5"
        />
        <rect x="16" y="26" width="68" height="44" rx="22" fill="#222" />
        <path
          transform="translate(24 31) scale(0.75)"
          fill="#fff"
          d={SPARKLE_PATH}
        />
        <rect class={style.pack} x="38" y="78" width="24" height="7" rx="3.5" />
      </g>
      <path
        class={style.rim}
        d={outline}
        fill="none"
        stroke-width="6"
        stroke-linejoin="round"
      />
    </svg>
  );
};
