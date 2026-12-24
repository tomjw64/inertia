import classNames from 'classnames';
import { SVGAttributes } from 'preact';
import { useId } from 'preact/hooks';
import { ActorColor } from '../../utils/actor-colors';
import style from './style.module.scss';

export const ActorCorners = {
  ROUND: 'round',
  SQUARER: 'squarer',
  SQUARE: 'square',
} as const;

export type ActorCorners = (typeof ActorCorners)[keyof typeof ActorCorners];

const OUTLINES: Record<ActorCorners, string> = {
  [ActorCorners.ROUND]:
    'M31 3H69A28 28 0 0 1 97 31V69A28 28 0 0 1 69 97H31A28 28 0 0 1 3 69V31A28 28 0 0 1 31 3Z',
  [ActorCorners.SQUARER]:
    'M31 3H69A28 28 0 0 1 97 31V87A10 10 0 0 1 87 97H13A10 10 0 0 1 3 87V31A28 28 0 0 1 31 3Z',
  [ActorCorners.SQUARE]:
    'M31 3H69A28 28 0 0 1 97 31V94A3 3 0 0 1 94 97H6A3 3 0 0 1 3 94V31A28 28 0 0 1 31 3Z',
};

const SHOULDERS =
  'M0 79.6H3C9 74 16 70 26 69H74C84 70 91 74 97 79.6H100V100H0Z';
const ARMS = 'M15 71C17 81 21 89 27.5 96M85 71C83 81 79 89 72.5 96';
const SPARKLE =
  'M36 34.5C36.625 39.5 38.5 41.375 43.5 42C38.5 42.625 36.625 44.5 36 49.5C35.375 44.5 33.5 42.625 28.5 42C33.5 41.375 35.375 39.5 36 34.5Z';

type ActorProps = Omit<SVGAttributes<SVGSVGElement>, 'color' | 'className'> & {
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
  const clipId = useId();
  const outline = OUTLINES[corners];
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
      <clipPath id={clipId}>
        <path d={outline} />
      </clipPath>
      <g clip-path={`url(#${clipId})`}>
        <rect class={style.pack} width="100" height="100" />
        <path class={style.suit} stroke-width="5" d={SHOULDERS} />
      </g>
      <path class={style.line} stroke-width="3" d={ARMS} />
      <rect
        class={style.suit}
        stroke-width="5"
        x="13.5"
        y="12.5"
        width="73"
        height="73"
        rx="34"
      />
      <rect
        class={style.lamp}
        stroke-width="3"
        x="43"
        y="18"
        width="14"
        height="7"
        rx="3.5"
      />
      <rect
        class={style.visor}
        x="21"
        y="29.5"
        width="58"
        height="40.5"
        rx="20.25"
      />
      <path class={style.sparkle} d={SPARKLE} />
      <path class={style.rim} stroke-width="6" d={outline} />
    </svg>
  );
};
