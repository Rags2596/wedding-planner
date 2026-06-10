/**
 * Shared helpers for the freeform canvas pages (seating floor plan,
 * inspiration board). Item positions are stored in a fixed *reference*
 * coordinate space (e.g. 880x620) and scaled uniformly to whatever width
 * the canvas actually renders at, so phones see the same layout smaller
 * instead of having items clipped by overflow:hidden.
 */

/** Uniform scale factor from reference space to the actual canvas width. */
export function canvasScale(refWidth: number, actualWidth: number): number {
  if (actualWidth <= 0 || refWidth <= 0) return 1;
  return actualWidth / refWidth;
}

/** Reference-space value -> on-screen pixels. */
export function toScreen(refValue: number, scale: number): number {
  return refValue * scale;
}

/** On-screen pixels -> reference-space value (for persisting drags). */
export function toRef(screenValue: number, scale: number): number {
  return screenValue / scale;
}

/**
 * Clamp a stored reference-space center point into the reference box,
 * keeping `margin` px of breathing room — rescues legacy data saved
 * off-canvas so every item is visible and selectable again.
 */
export function clampToRef(
  x: number,
  y: number,
  { refW, refH, margin }: { refW: number; refH: number; margin: number },
): { x: number; y: number } {
  return {
    x: Math.min(Math.max(x, margin), refW - margin),
    y: Math.min(Math.max(y, margin), refH - margin),
  };
}
