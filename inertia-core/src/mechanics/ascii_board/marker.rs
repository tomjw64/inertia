use strum::Display;

/// Something that stands on a square. It displays as the key of its field.
#[derive(Copy, Clone, Debug, Display, PartialEq, Eq, Hash)]
pub enum Marker {
  #[strum(to_string = "actor-{0}")]
  Actor(u8),
  #[strum(to_string = "goal")]
  Goal,
}

impl Marker {
  pub(super) const ALL: [Self; 5] = [
    Self::Actor(0),
    Self::Actor(1),
    Self::Actor(2),
    Self::Actor(3),
    Self::Goal,
  ];
}
