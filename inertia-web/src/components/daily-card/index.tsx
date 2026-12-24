import classNames from 'classnames';
import CheckIcon from '@material-symbols/svg-600/outlined/check.svg';
import PlayArrowIcon from '@material-symbols/svg-600/outlined/play_arrow.svg';
import style from './style.module.scss';
import { WeekConstellation } from './week-constellation';
import { DailyResults } from '../../utils/daily-results';
import {
  formatDuration,
  formatLocalDate,
  millisUntilTomorrow,
} from '../../utils/time';

const BACKGROUND_STARS = [
  { cx: 8, cy: 66, r: 0.8 },
  { cx: 52, cy: 158, r: 0.8 },
  { cx: 150, cy: 8, r: 1 },
  { cx: 196, cy: 24, r: 1.1 },
  { cx: 250, cy: 160, r: 0.8 },
  { cx: 252, cy: 34, r: 0.7 },
  { cx: 286, cy: 14, r: 0.9 },
  { cx: 312, cy: 124, r: 1 },
  { cx: 214, cy: 10, r: 0.7 },
];

const BackgroundStars = () => (
  <svg
    className={style.backgroundStars}
    viewBox="0 0 320 170"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    {BACKGROUND_STARS.map((star) => (
      <circle key={`${star.cx},${star.cy}`} {...star} />
    ))}
  </svg>
);

const formatLongDate = (date: Date) =>
  date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

export const DailyCard = ({
  now,
  results,
}: {
  now: Date;
  results: DailyResults;
}) => {
  const moves = results[formatLocalDate(now)];
  const isSolved = moves != null;

  return (
    <a className={style.card} href="/daily">
      <BackgroundStars />
      <span className={style.name}>Daily Puzzle</span>
      {isSolved ? (
        <span className={style.status}>
          <span className={style.result}>
            Solved in {moves} {moves === 1 ? 'move' : 'moves'}
          </span>
          Next in {formatDuration(millisUntilTomorrow(now))}
        </span>
      ) : (
        <span className={style.status}>{formatLongDate(now)}</span>
      )}
      <span className={classNames(style.action, { [style.solved]: isSolved })}>
        {isSolved ? <CheckIcon /> : <PlayArrowIcon />}
        {isSolved ? 'Solved' : 'Play'}
      </span>
      <WeekConstellation now={now} results={results} />
    </a>
  );
};
