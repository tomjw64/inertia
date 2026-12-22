#![cfg_attr(nightly, feature(hint_prefetch))]

pub mod board_generators;
pub mod daily_date;
pub mod mechanics;
pub mod message;
pub mod solvers;
pub mod state;

#[cfg(feature = "web")]
pub mod wasm;
