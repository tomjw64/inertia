import PlayArrowIcon from '@material-symbols/svg-600/outlined/play_arrow.svg';
import style from './style.module.scss';
import { ThemedLinkButton } from '../themed-form';

const STARS = [
  { cx: 8, cy: 58, r: 0.8 },
  { cx: 150, cy: 10, r: 1 },
  { cx: 176, cy: 52, r: 0.8 },
  { cx: 198, cy: 26, r: 1.1 },
  { cx: 226, cy: 60, r: 0.7 },
  { cx: 238, cy: 8, r: 0.9 },
  { cx: 312, cy: 62, r: 1 },
];

const formatLongDate = (date: Date) =>
  date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

export const DailyCard = () => (
  <div className={style.card}>
    <svg
      className={style.stars}
      viewBox="0 0 320 70"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {STARS.map((star) => (
        <circle key={star.cx} {...star} />
      ))}
    </svg>
    <div className={style.text}>
      <div className={style.name}>Daily Puzzle</div>
      <div className={style.date}>{formatLongDate(new Date())}</div>
    </div>
    <ThemedLinkButton path="/daily">
      <PlayArrowIcon />
      Play
    </ThemedLinkButton>
  </div>
);
