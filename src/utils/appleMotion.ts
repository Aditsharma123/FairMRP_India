import type { Transition } from 'motion/react';

// Apple-calibrated spring curves (snappy, fluid settling with zero overshoot wobble)
export const APPLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.85,
};

export const APPLE_SHEET_SPRING: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 30,
  mass: 0.9,
};

export const APPLE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
