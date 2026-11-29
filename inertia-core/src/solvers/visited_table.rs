use crate::mechanics::ActorSquares;
use crate::mechanics::Square;
use crate::solvers::zobrist_hash;

#[derive(Copy, Clone)]
#[repr(transparent)]
pub struct VisitedEntry(u64);

impl VisitedEntry {
  pub const EMPTY: Self = Self(0);
  const EMPTY_KEY: u32 = Self::EMPTY.key();

  pub fn new(
    actor_squares: ActorSquares,
    from: Square,
    to: Square,
    depth: u16,
  ) -> Self {
    Self(
      (Self::key_of(actor_squares) as u64) << 32
        | (from.0 as u64) << 24
        | (to.0 as u64) << 16
        | depth as u64,
    )
  }

  fn key_of(actor_squares: ActorSquares) -> u32 {
    actor_squares.as_sorted_u32()
  }

  const fn key(self) -> u32 {
    (self.0 >> 32) as u32
  }

  fn is_empty(self) -> bool {
    self.key() == Self::EMPTY_KEY
  }

  pub fn from(self) -> Square {
    Square((self.0 >> 24) as u8)
  }

  pub fn to(self) -> Square {
    Square((self.0 >> 16) as u8)
  }

  pub fn depth(self) -> u16 {
    self.0 as u16
  }
}

#[derive(Copy, Clone)]
pub struct PendingVisit {
  index: usize,
  entry: VisitedEntry,
}

impl PendingVisit {
  pub const EMPTY: Self = Self {
    index: 0,
    entry: VisitedEntry::EMPTY,
  };
}

const GROUP_LEN: usize = 8;

#[derive(Copy, Clone)]
#[repr(align(64))]
struct Group([VisitedEntry; GROUP_LEN]);

impl Group {
  pub const EMPTY: Self = Self([VisitedEntry::EMPTY; GROUP_LEN]);

  #[inline]
  fn match_mask(&self, key: u32) -> u32 {
    let mut mask = 0;
    for (i, &slot) in self.0.iter().enumerate() {
      mask |= ((slot.key() == key) as u32) << i;
    }
    mask
  }

  #[inline]
  fn empty_mask(&self) -> u32 {
    self.match_mask(VisitedEntry::EMPTY_KEY)
  }
}

#[derive(Copy, Clone)]
struct SlotIndex {
  group: usize,
  slot: usize,
}

enum Probe {
  Occupied(SlotIndex),
  Vacant(SlotIndex),
}

pub struct VisitedTable {
  groups: Box<[Group]>,
  shift: u32,
  len: usize,
}

impl VisitedTable {
  pub fn with_initial_capacity_bits(bits: u32) -> Self {
    let group_bits = bits.saturating_sub(GROUP_LEN.trailing_zeros()).max(1);
    Self {
      groups: vec![Group::EMPTY; 1 << group_bits].into_boxed_slice(),
      shift: 64 - group_bits,
      len: 0,
    }
  }

  #[inline]
  pub fn prepare(&self, hash: u64, entry: VisitedEntry) -> PendingVisit {
    let index = (hash >> self.shift) as usize;
    #[cfg(nightly)]
    std::hint::prefetch_read(&self.groups[index], std::hint::Locality::L1);
    PendingVisit { index, entry }
  }

  #[inline]
  pub fn visit(&mut self, pending: PendingVisit) -> bool {
    let PendingVisit { index, entry } = pending;
    match self.probe(index, entry.key()) {
      Probe::Occupied(index) => {
        let slot = self.slot_mut(index);
        if slot.depth() <= entry.depth() {
          return false;
        }
        *slot = entry;
      }
      Probe::Vacant(index) => {
        *self.slot_mut(index) = entry;
        self.len += 1;
      }
    }
    true
  }

  #[inline]
  pub fn get(&self, actor_squares: ActorSquares) -> Option<VisitedEntry> {
    let index = (zobrist_hash(actor_squares.as_bytes()) >> self.shift) as usize;
    match self.probe(index, VisitedEntry::key_of(actor_squares)) {
      Probe::Occupied(index) => Some(self.slot(index)),
      Probe::Vacant(_) => None,
    }
  }

  #[inline(always)]
  fn probe(&self, index: usize, key: u32) -> Probe {
    let mask = self.groups.len() - 1;
    let mut group = index & mask;
    loop {
      let g = &self.groups[group];
      let matches = g.match_mask(key);
      if matches != 0 {
        let slot = matches.trailing_zeros() as usize;
        return Probe::Occupied(SlotIndex { group, slot });
      }
      let empty = g.empty_mask();
      if empty != 0 {
        let slot = empty.trailing_zeros() as usize;
        return Probe::Vacant(SlotIndex { group, slot });
      }
      group = (group + 1) & mask;
    }
  }

  #[inline(always)]
  fn probe_vacant(&self, index: usize) -> SlotIndex {
    let mask = self.groups.len() - 1;
    let mut group = index & mask;
    loop {
      let empty = self.groups[group].empty_mask();
      if empty != 0 {
        let slot = empty.trailing_zeros() as usize;
        return SlotIndex { group, slot };
      }
      group = (group + 1) & mask;
    }
  }

  #[inline(always)]
  fn slot(&self, index: SlotIndex) -> VisitedEntry {
    self.groups[index.group].0[index.slot]
  }

  #[inline(always)]
  fn slot_mut(&mut self, index: SlotIndex) -> &mut VisitedEntry {
    &mut self.groups[index.group].0[index.slot]
  }

  #[inline]
  pub fn reserve(&mut self, additional: usize) {
    if (self.len + additional) * 8 > self.groups.len() * GROUP_LEN * 5 {
      self.grow();
    }
  }

  #[cold]
  fn grow(&mut self) {
    let new_len = self.groups.len() * 2;
    let old = std::mem::replace(
      &mut self.groups,
      vec![Group::EMPTY; new_len].into_boxed_slice(),
    );
    self.shift -= 1;
    for group in old.iter() {
      for &entry in &group.0 {
        if entry.is_empty() {
          break;
        }
        let hash = zobrist_hash(entry.key().to_le_bytes());
        let index = (hash >> self.shift) as usize;
        let index = self.probe_vacant(index);
        *self.slot_mut(index) = entry;
      }
    }
  }
}
