use chrono::DateTime;
use chrono::Datelike;
use chrono::NaiveDate;
use chrono::TimeDelta;
use chrono::Utc;
use serde::Deserialize;
use serde::Serialize;

#[cfg(feature = "web")]
use {tsify::Tsify, wasm_bindgen::prelude::wasm_bindgen};

const MIN_UTC_OFFSET: TimeDelta = TimeDelta::hours(-12);
const MAX_UTC_OFFSET: TimeDelta = TimeDelta::hours(14);

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "web", derive(Tsify))]
pub struct DailyDate(
  #[cfg_attr(feature = "web", tsify(type = "string"))] NaiveDate,
);

impl DailyDate {
  pub fn new(requested: NaiveDate, now: DateTime<Utc>) -> Self {
    let earliest_date = (now + MIN_UTC_OFFSET).date_naive();
    let latest_date = (now + MAX_UTC_OFFSET).date_naive();
    Self(requested.clamp(earliest_date, latest_date))
  }

  pub fn as_date_int(self) -> i64 {
    i64::from(self.0.year()) * 10000
      + i64::from(self.0.month()) * 100
      + i64::from(self.0.day())
  }
}

#[cfg(test)]
mod tests {
  use super::*;
  use pretty_assertions::assert_eq;
  use rstest::rstest;

  fn naive_date(year: i32, month: u32, day: u32) -> NaiveDate {
    NaiveDate::from_ymd_opt(year, month, day).unwrap()
  }

  #[rstest]
  #[case(
    "2026-03-01T09:59:59Z",
    naive_date(2026, 3, 2),
    naive_date(2026, 3, 1)
  )]
  #[case(
    "2026-03-01T10:00:00Z",
    naive_date(2026, 3, 2),
    naive_date(2026, 3, 2)
  )]
  #[case(
    "2026-03-01T11:59:59Z",
    naive_date(2026, 2, 28),
    naive_date(2026, 2, 28)
  )]
  #[case(
    "2026-03-01T12:00:00Z",
    naive_date(2026, 2, 28),
    naive_date(2026, 3, 1)
  )]
  fn test_daily_date_new(
    #[case] now: &str,
    #[case] requested: NaiveDate,
    #[case] expected: NaiveDate,
  ) {
    let now = DateTime::parse_from_rfc3339(now).unwrap().to_utc();
    assert_eq!(DailyDate::new(requested, now), DailyDate(expected));
  }

  #[test]
  fn test_as_date_int() {
    assert_eq!(DailyDate(naive_date(2026, 12, 20)).as_date_int(), 20261220);
  }
}
