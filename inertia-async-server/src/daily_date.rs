use chrono::DateTime;
use chrono::Datelike;
use chrono::FixedOffset;
use chrono::NaiveDate;
use chrono::Utc;
use chrono_tz::US;

const FORMAT: &str = "%Y-%m-%d";
const LATEST_UTC_OFFSET_SECONDS: i32 = 14 * 60 * 60;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct DailyDate(NaiveDate);

impl DailyDate {
  pub fn today_in_pacific() -> Self {
    Self(Utc::now().with_timezone(&US::Pacific).date_naive())
  }

  pub fn parse_started(input: &str, now: DateTime<Utc>) -> Option<Self> {
    let date = parse_full_date(input)?;
    let latest_offset = FixedOffset::east_opt(LATEST_UTC_OFFSET_SECONDS)?;
    let latest_started_date = now.with_timezone(&latest_offset).date_naive();
    (date <= latest_started_date).then_some(Self(date))
  }

  pub fn seed(self) -> u64 {
    self.0.year() as u64 * 10000
      + self.0.month() as u64 * 100
      + self.0.day() as u64
  }

  pub fn format(self) -> String {
    self.0.format(FORMAT).to_string()
  }
}

fn parse_full_date(input: &str) -> Option<NaiveDate> {
  if !is_yyyy_mm_dd(input) {
    return None;
  }
  NaiveDate::parse_from_str(input, FORMAT).ok()
}

fn is_yyyy_mm_dd(input: &str) -> bool {
  input.len() == 10
    && input.bytes().enumerate().all(|(index, byte)| match index {
      4 | 7 => byte == b'-',
      _ => byte.is_ascii_digit(),
    })
}

#[cfg(test)]
mod tests {
  use super::*;
  use pretty_assertions::assert_eq;
  use rstest::rstest;

  fn date(year: i32, month: u32, day: u32) -> DailyDate {
    DailyDate(NaiveDate::from_ymd_opt(year, month, day).unwrap())
  }

  #[rstest]
  #[case("2026-03-01T09:59:59Z", "2026-03-01", Some(date(2026, 3, 1)))]
  #[case("2026-03-01T09:59:59Z", "2026-03-02", None)]
  #[case("2026-03-01T10:00:00Z", "2026-03-02", Some(date(2026, 3, 2)))]
  #[case("2026-03-01T10:00:00Z", "2026-03-03", None)]
  #[case("2026-03-01T10:00:00Z", "2019-07-04", Some(date(2019, 7, 4)))]
  fn test_parse_started(
    #[case] now: &str,
    #[case] input: &str,
    #[case] expected: Option<DailyDate>,
  ) {
    let now = DateTime::parse_from_rfc3339(now).unwrap().to_utc();
    assert_eq!(DailyDate::parse_started(input, now), expected);
  }

  #[rstest]
  #[case("2026-03-01", Some(date(2026, 3, 1)))]
  #[case("0001-01-01", Some(date(1, 1, 1)))]
  #[case("2026-02-30", None)]
  #[case("2026-3-1", None)]
  #[case("+2026-03-01", None)]
  #[case("+10000-01-01", None)]
  #[case("-0001-01-01", None)]
  #[case(" 2026-03-01", None)]
  #[case("20260301", None)]
  #[case("2026-03-01T00:00:00Z", None)]
  #[case("", None)]
  fn test_parse_full_date(
    #[case] input: &str,
    #[case] expected: Option<DailyDate>,
  ) {
    assert_eq!(parse_full_date(input).map(DailyDate), expected);
  }

  #[test]
  fn test_seed() {
    assert_eq!(date(2026, 12, 20).seed(), 20261220);
  }
}
