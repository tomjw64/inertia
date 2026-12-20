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
    let date = NaiveDate::parse_from_str(input, FORMAT).ok()?;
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
  #[case("2026-03-01T10:00:00Z", "2026-3-1x", None)]
  #[case("2026-03-01T10:00:00Z", "", None)]
  fn test_parse_started(
    #[case] now: &str,
    #[case] input: &str,
    #[case] expected: Option<DailyDate>,
  ) {
    let now = DateTime::parse_from_rfc3339(now).unwrap().to_utc();
    assert_eq!(DailyDate::parse_started(input, now), expected);
  }

  #[test]
  fn test_seed() {
    assert_eq!(date(2026, 12, 20).seed(), 20261220);
  }
}
