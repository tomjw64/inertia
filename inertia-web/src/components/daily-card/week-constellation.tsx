import classNames from 'classnames';
import style from './style.module.scss';
import { SPARKLE_PATH } from '../svg/sparkle';
import { DailyResults } from '../../utils/daily-results';
import { formatLocalDate } from '../../utils/time';

type Point = { x: number; y: number };
type Star = Point & { day: string; label: Point };

// The Big Dipper, plotted from the coordinates of its stars.
const MONDAY = { day: 'Monday', x: 24, y: 99, label: { x: 24, y: 85 } };
const TUESDAY = { day: 'Tuesday', x: 81, y: 65, label: { x: 81, y: 51 } };
const WEDNESDAY = { day: 'Wednesday', x: 123, y: 70, label: { x: 123, y: 56 } };
const THURSDAY = { day: 'Thursday', x: 175, y: 72, label: { x: 175, y: 58 } };
const FRIDAY = { day: 'Friday', x: 201, y: 107, label: { x: 182, y: 113 } };
const SATURDAY = { day: 'Saturday', x: 273, y: 80, label: { x: 291, y: 87 } };
const SUNDAY = { day: 'Sunday', x: 265, y: 28, label: { x: 283, y: 32 } };

const WEEK: Star[] = [
  MONDAY,
  TUESDAY,
  WEDNESDAY,
  THURSDAY,
  FRIDAY,
  SATURDAY,
  SUNDAY,
];

const HANDLE_AND_BOWL: [Star, Star][] = [
  [MONDAY, TUESDAY],
  [TUESDAY, WEDNESDAY],
  [WEDNESDAY, THURSDAY],
  [THURSDAY, FRIDAY],
  [FRIDAY, SATURDAY],
  [SATURDAY, SUNDAY],
];

const getMondayBasedWeekday = (date: Date) => (date.getDay() + 6) % 7;

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const Line = ({ from, to, lit }: { from: Star; to: Star; lit: boolean }) => (
  <line
    className={classNames(style.line, { [style.lit]: lit })}
    x1={from.x}
    y1={from.y}
    x2={to.x}
    y2={to.y}
  />
);

export const WeekConstellation = ({
  now,
  results,
}: {
  now: Date;
  results: DailyResults;
}) => {
  const todayIndex = getMondayBasedWeekday(now);
  const solvedStars = WEEK.filter(
    (_, index) =>
      results[formatLocalDate(addDays(now, index - todayIndex))] != null,
  );
  const isSolved = (star: Star) => solvedStars.includes(star);
  const solvedDays = solvedStars.map(({ day }) => day).join(', ');

  return (
    <svg
      className={style.constellation}
      viewBox="0 0 306 118"
      role="img"
      aria-label={`Solved this week: ${solvedDays || 'none yet'}`}
    >
      {HANDLE_AND_BOWL.map(([from, to]) => (
        <Line
          key={from.day}
          from={from}
          to={to}
          lit={isSolved(from) && isSolved(to)}
        />
      ))}
      <Line from={SUNDAY} to={THURSDAY} lit={WEEK.every(isSolved)} />
      {WEEK.map((star, index) => (
        <g
          key={star.day}
          className={classNames(style.day, {
            [style.today]: index === todayIndex,
            [style.lit]: isSolved(star),
          })}
        >
          {isSolved(star) ? (
            <path
              transform={`translate(${star.x - 12} ${star.y - 12})`}
              d={SPARKLE_PATH}
            />
          ) : (
            <circle
              cx={star.x}
              cy={star.y}
              r={index === todayIndex ? 6 : 3.5}
            />
          )}
          <text {...star.label}>{star.day[0]}</text>
        </g>
      ))}
    </svg>
  );
};
