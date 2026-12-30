import classNames from 'classnames';
import { ACTOR_COLORS } from '../../utils/actor-colors';
import { ACTOR_FLIP_ATTR, ACTOR_IN_SPACE_ATTR } from '../../utils/actor-flip';
import { Actor, ActorCorners } from '../actor';
import { RenderWhen } from '../utils/RenderWhen';
import style from './style.module.scss';

export type ActorFormation = 'squares' | 'lineup' | 'adrift';

const LABELS = [
  { formation: 'lineup', text: 'Ready to launch' },
  { formation: 'adrift', text: 'Paused' },
] as const;

export const SpaceLayer = ({ formation }: { formation?: ActorFormation }) => {
  if (formation == null) {
    return <></>;
  }

  return (
    <>
      {LABELS.map((label) => (
        <div
          key={label.formation}
          className={classNames(style.label, style[label.formation], {
            [style.visible]: label.formation === formation,
          })}
          aria-hidden={label.formation !== formation}
        >
          {label.text}
        </div>
      ))}
      <RenderWhen when={formation !== 'squares'}>
        {ACTOR_COLORS.map((color) => (
          <Actor
            {...{ [ACTOR_FLIP_ATTR]: color, [ACTOR_IN_SPACE_ATTR]: true }}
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
