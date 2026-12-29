// Distances are fractions of the visible stage. The two ends of the cut
// start below the viewport and finish above it, including the particle fringe.
export const cutTilt = .145
export const cutEnd = .93

export function cutHeight(progress: number) {
  const t = Math.max(0, Math.min(1, (progress - .21) / (cutEnd - .21)))
  return 1.16 - 1.32 * t * t * (3 - 2 * t)
}
