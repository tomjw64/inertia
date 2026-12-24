//! The `message`, `state`, and `daily_date` modules define the API that the
//! server and the web client share. They live in this crate because TypeScript
//! is only reliably generated for types that are defined in the crate that
//! `wasm-pack` builds. The linker can silently drop the TypeScript declarations
//! of types that are defined in a dependency.

#![cfg_attr(nightly, feature(hint_prefetch))]

pub mod board_generators;
pub mod daily_date;
pub mod mechanics;
pub mod message;
pub mod solvers;
pub mod state;

#[cfg(feature = "web")]
pub mod wasm;
