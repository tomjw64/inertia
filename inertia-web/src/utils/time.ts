const MAX_DISPLAYED_MILLIS = 100 * 60 * 1000 - 10;

const pad = (num: number, length: number) =>
  num.toString().padStart(length, '0');

export const mmssccFormat = (millis: number) => {
  const cappedMillis = Math.min(millis, MAX_DISPLAYED_MILLIS);
  const centisTotal = Math.floor(cappedMillis / 10);
  const secondsTotal = Math.floor(cappedMillis / 1000);
  const minutes = Math.floor(secondsTotal / 60);

  const seconds = pad(secondsTotal % 60, 2);
  const centis = pad(centisTotal % 100, 2);
  return `${minutes}:${seconds}.${centis}`;
};

export const formatLocalDate = (date: Date) =>
  [
    pad(date.getFullYear(), 4),
    pad(date.getMonth() + 1, 2),
    pad(date.getDate(), 2),
  ].join('-');

export const millisUntilTomorrow = (now: Date) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() -
  now.getTime();

export const formatDuration = (millis: number) => {
  const minutesTotal = Math.ceil(millis / 60_000);
  const hours = Math.floor(minutesTotal / 60);
  const minutes = minutesTotal % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
};
