import { Solution } from 'inertia-core';
import classnames from 'classnames';
import { FlexCenter } from '../flex-center';
import { Expandable } from '../expandable';
import { Inset } from '../inset';
import style from './style.module.scss';
import FlagCircleIcon from '@material-symbols/svg-600/outlined/flag_circle.svg';
import { getActorColor } from '../../utils/actor-colors';
import ArrowCircleUpIcon from '@material-symbols/svg-600/outlined/arrow_circle_up.svg';
import { DIRECTIONS } from '../../utils/direction';
import ArrowCircleDownIcon from '@material-symbols/svg-600/outlined/arrow_circle_down.svg';
import ArrowCircleLeftIcon from '@material-symbols/svg-600/outlined/arrow_circle_left.svg';
import ArrowCircleRightIcon from '@material-symbols/svg-600/outlined/arrow_circle_right.svg';

const DIRECTION_TO_COMPONENT = {
  [DIRECTIONS.Up]: <ArrowCircleUpIcon />,
  [DIRECTIONS.Down]: <ArrowCircleDownIcon />,
  [DIRECTIONS.Left]: <ArrowCircleLeftIcon />,
  [DIRECTIONS.Right]: <ArrowCircleRightIcon />,
};

export const SolutionTray = ({
  solution,
  expanded,
  selectedStep,
  onSelectStep,
}: {
  solution: Solution;
  expanded: boolean;
  selectedStep?: number;
  onSelectStep?: (idx: number) => void;
}) => {
  return (
    <div className={style.solutionTrayContainer}>
      <Expandable expanded={expanded} transformOrigin="top left">
        <Inset>
          <FlexCenter wrap justify="start">
            <div
              className={classnames(style.stepIcon, style.neutral, {
                [style.selected]: selectedStep === -1,
              })}
              onClick={() => {
                onSelectStep?.(-1);
              }}
            >
              <FlagCircleIcon />
            </div>
            {solution.map((step, idx) => {
              return (
                <div
                  className={classnames(
                    style.stepIcon,
                    style[getActorColor(step.actor)],
                    {
                      [style.selected]: selectedStep === idx,
                      [style.selectable]: !!onSelectStep,
                    },
                  )}
                  key={idx}
                  onClick={() => {
                    onSelectStep?.(idx);
                  }}
                >
                  {DIRECTION_TO_COMPONENT[step.direction]}
                </div>
              );
            })}
          </FlexCenter>
        </Inset>
      </Expandable>
    </div>
  );
};
