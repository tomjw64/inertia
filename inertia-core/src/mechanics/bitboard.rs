use crate::mechanics::ActorSquares;
use crate::mechanics::Square;
use core::fmt;
use std::ops::BitAnd;
use std::ops::BitAndAssign;
use std::ops::BitOr;
use std::ops::BitOrAssign;
use std::ops::Not;

#[cfg(feature = "web")]
use {tsify::declare, wasm_bindgen::prelude::wasm_bindgen};

#[cfg_attr(feature = "web", declare)]
pub type ExpandedBitBoard = [bool; 256];

#[derive(Copy, Clone, PartialEq, Eq)]
#[repr(C)]
pub struct BitBoard(pub(crate) [u16; 16]);

impl From<Square> for BitBoard {
  #[inline]
  fn from(square: Square) -> Self {
    let mut bitboard = BitBoard::ZERO;
    bitboard.set_square(square);
    bitboard
  }
}

impl From<ActorSquares> for BitBoard {
  #[inline]
  fn from(actor_squares: ActorSquares) -> Self {
    let mut bitboard = BitBoard::ZERO;
    for Square(index) in actor_squares.0 {
      bitboard.set_square(Square(index));
    }
    bitboard
  }
}

impl fmt::Debug for BitBoard {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    f.write_str("\n")?;
    for row in self.0 {
      let mut squares = format!("{:016b}", row)
        .chars()
        .map(|c| c.to_digit(10).unwrap().to_string())
        .collect::<Vec<_>>();
      squares.reverse();
      f.write_str("[")?;
      f.write_str(&squares.join(", "))?;
      f.write_str("]\n")?;
    }
    Ok(())
  }
}

impl BitBoard {
  pub const ZERO: Self = Self([0; 16]);
  pub const MAX: Self = Self([u16::MAX; 16]);

  pub const fn new(data: [u16; 16]) -> Self {
    Self(data)
  }

  #[inline]
  pub fn set_square(&mut self, square: Square) {
    let (row, col) = square.as_row_col();
    self.0[row as usize] |= 1 << col;
  }

  #[inline]
  pub fn get_row(&self, row: u8) -> u16 {
    self.0[row as usize]
  }

  #[inline]
  pub fn set_row(&mut self, row: u8, value: u16) {
    self.0[row as usize] = value;
  }

  #[inline]
  pub fn square(&self, square: Square) -> bool {
    let (row, col) = square.as_row_col();
    self.0[row as usize] & (1 << col) != 0
  }

  pub fn is_superset_of<Rhs>(&self, other: Rhs) -> bool
  where
    Rhs: AsRef<[u16; 16]>,
  {
    return *self | other == *self;
  }

  pub fn to_expanded(&self) -> ExpandedBitBoard {
    let mut bools = [false; 256];
    for (index, b) in bools.iter_mut().enumerate() {
      *b = self.square(Square(index as u8))
    }
    bools
  }
}

impl AsRef<[u16; 16]> for BitBoard {
  fn as_ref(&self) -> &[u16; 16] {
    &self.0
  }
}

impl Not for BitBoard {
  type Output = BitBoard;

  fn not(self) -> Self::Output {
    let mut result = [0u16; 16];
    for i in 0..16 {
      result[i] = !self.0[i];
    }
    Self(result)
  }
}

impl<Rhs> BitOr<Rhs> for BitBoard
where
  Rhs: AsRef<[u16; 16]>,
{
  type Output = BitBoard;

  fn bitor(self, rhs: Rhs) -> Self::Output {
    let rhs = rhs.as_ref();
    let mut result = [0u16; 16];
    for i in 0..16 {
      result[i] = self.0[i] | rhs[i];
    }
    Self(result)
  }
}

impl<Rhs> BitOrAssign<Rhs> for BitBoard
where
  Rhs: AsRef<[u16; 16]>,
{
  fn bitor_assign(&mut self, rhs: Rhs) {
    let rhs = rhs.as_ref();
    for i in 0..16 {
      self.0[i] |= rhs[i];
    }
  }
}

impl<Rhs> BitAndAssign<Rhs> for BitBoard
where
  Rhs: AsRef<[u16; 16]>,
{
  fn bitand_assign(&mut self, rhs: Rhs) {
    let rhs = rhs.as_ref();
    for i in 0..16 {
      self.0[i] &= rhs[i];
    }
  }
}

impl<Rhs> BitAnd<Rhs> for BitBoard
where
  Rhs: AsRef<[u16; 16]>,
{
  type Output = BitBoard;

  fn bitand(self, rhs: Rhs) -> Self::Output {
    let rhs = rhs.as_ref();
    let mut result = [0u16; 16];
    for i in 0..16 {
      result[i] = self.0[i] & rhs[i];
    }
    Self(result)
  }
}
