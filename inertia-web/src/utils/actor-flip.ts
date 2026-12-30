import { getActorIndex, ActorColor } from './actor-colors';
import { getPrefersReducedMotion } from './hooks/use-prefers-reduced-motion';

export const ACTOR_FLIP_ATTR = 'data-animate-actor-flip-key';

export const ACTOR_IN_SPACE_ATTR = 'data-actor-in-space';

export const ACTOR_FLIP_ANIMATE_DURATION = 0.2;

const SLIDE = {
  duration: ACTOR_FLIP_ANIMATE_DURATION * 1000,
  easing: 'ease-in-out',
};
const FLIGHT_MILLIS = 350;
const FLIGHT = {
  duration: FLIGHT_MILLIS,
  easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
};
const FLIGHT_STAGGER_MILLIS = 40;

// Position, size and transform are separate here because CSS tracks them
// separately. The flip animates changes to all three with a single transform.
export type ActorPose = {
  x: number;
  y: number;
  size: number;
  transform: DOMMatrix;
  isInSpace: boolean;
};

// Position and size come from layout and exclude the transform. The position is
// the center because rotating and scaling move the corners but not the center.
export const getActorPose = (actor: Element, board: DOMRect): ActorPose => {
  const { width, transform } = getComputedStyle(actor);
  const matrix = new DOMMatrix(transform);
  const rect = actor.getBoundingClientRect();
  return {
    x: rect.x + rect.width / 2 - matrix.e - board.x,
    y: rect.y + rect.height / 2 - matrix.f - board.y,
    size: parseFloat(width),
    transform: matrix,
    isInSpace: actor.hasAttribute(ACTOR_IN_SPACE_ATTR),
  };
};

// Makes an actor that is laid out at `last` look the way that it did at `first`.
// Read from the bottom up: restore the old size, the old transform and the old
// position, then cancel the transform that CSS applies to the new layout.
const getFlipMatrix = (first: ActorPose, last: ActorPose) =>
  last.transform
    .inverse()
    .multiply(new DOMMatrix().translate(first.x - last.x, first.y - last.y))
    .multiply(first.transform)
    .scale(first.size / last.size);

export const animateActorFlip = async (
  actor: Element,
  color: ActorColor,
  first: ActorPose,
  last: ActorPose,
) => {
  const matrix = getFlipMatrix(first, last);
  const isFlight = first.isInSpace !== last.isInSpace;
  const isMoved = Math.abs(matrix.e) >= 1 || Math.abs(matrix.f) >= 1;

  if (!isFlight && !isMoved) {
    return;
  }
  if (isFlight && getPrefersReducedMotion()) {
    return;
  }

  const timing = isFlight
    ? { ...FLIGHT, delay: getActorIndex(color) * FLIGHT_STAGGER_MILLIS }
    : SLIDE;
  // Adding keeps the CSS drift running underneath. Filling backwards holds the old
  // look until a delayed flight starts.
  await actor.animate(
    { transform: [matrix.toString(), 'none'] },
    { ...timing, fill: 'backwards', composite: 'add' },
  ).finished;
};
