use chrono::DateTime;
use chrono::Datelike;
use chrono::NaiveDate;
use chrono::TimeDelta;
use chrono::Utc;
use serde::Deserialize;
use serde::Serialize;
use thiserror::Error;

const FORMAT: &str = "%Y-%m-%d";
const LATEST_UTC_OFFSET: TimeDelta = TimeDelta::hours(14);

#[derive(Debug, Error)]
#[error("Expected a real date in the form yyyy-mm-dd")]
pub struct InvalidDateError;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
#[serde(try_from = "String")]
pub struct RequestedDate(NaiveDate);

impl TryFrom<String> for RequestedDate {
  type Error = InvalidDateError;

  fn try_from(input: String) -> Result<Self, Self::Error> {
    if !is_yyyy_mm_dd(&input) {
      return Err(InvalidDateError);
    }
    NaiveDate::parse_from_str(&input, FORMAT)
      .map(Self)
      .map_err(|_err| InvalidDateError)
  }
}

impl RequestedDate {
  pub fn started_by(self, now: DateTime<Utc>) -> Option<DailyDate> {
    let latest_started_date = (now + LATEST_UTC_OFFSET).date_naive();
    (self.0 <= latest_started_date).then_some(DailyDate(self.0))
  }
}

fn is_yyyy_mm_dd(input: &str) -> bool {
  input.len() == 10
    && input.bytes().enumerate().all(|(index, byte)| match index {
      4 | 7 => byte == b'-',
      _ => byte.is_ascii_digit(),
    })
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(into = "String")]
pub struct DailyDate(NaiveDate);

impl From<DailyDate> for String {
  fn from(date: DailyDate) -> Self {
    date.0.format(FORMAT).to_string()
  }
}

impl DailyDate {
  pub fn seed(self) -> u64 {
    self.0.year() as u64 * 10000
      + self.0.month() as u64 * 100
      + self.0.day() as u64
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
  #[case(r#""2026-03-01""#, Some(naive_date(2026, 3, 1)))]
  #[case(r#""0001-01-01""#, Some(naive_date(1, 1, 1)))]
  #[case(r#""2026-02-30""#, None)]
  #[case(r#""+026-03-01""#, None)]
  #[case(r#"" 2026-3-01""#, None)]
  #[case(r#""2026-3-1""#, None)]
  #[case(r#""-0001-01-01""#, None)]
  #[case(r#""2026-03-01T00:00:00Z""#, None)]
  #[case(r#""""#, None)]
  #[case("20260301", None)]
  fn test_requested_date_deserialize(
    #[case] json: &str,
    #[case] expected: Option<NaiveDate>,
  ) {
    assert_eq!(
      serde_json::from_str::<RequestedDate>(json).ok(),
      expected.map(RequestedDate)
    );
  }

  #[rstest]
  #[case("2026-03-01T09:59:59Z", naive_date(2026, 3, 1), true)]
  #[case("2026-03-01T09:59:59Z", naive_date(2026, 3, 2), false)]
  #[case("2026-03-01T10:00:00Z", naive_date(2026, 3, 2), true)]
  #[case("2026-03-01T10:00:00Z", naive_date(2026, 3, 3), false)]
  #[case("2026-03-01T10:00:00Z", naive_date(2019, 7, 4), true)]
  fn test_requested_date_started_by(
    #[case] now: &str,
    #[case] date: NaiveDate,
    #[case] is_started: bool,
  ) {
    let now = DateTime::parse_from_rfc3339(now).unwrap().to_utc();
    assert_eq!(
      RequestedDate(date).started_by(now),
      is_started.then_some(DailyDate(date))
    );
  }

  #[test]
  fn test_seed() {
    assert_eq!(DailyDate(naive_date(2026, 12, 20)).seed(), 20261220);
  }
}
