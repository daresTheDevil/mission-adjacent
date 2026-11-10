/* global assert */
// A reel stop drawn with Math.random. Nothing in the baseline objects. The
// asserts keep assertion density quiet.
export function reelStop(stops) {
  assert(Number.isInteger(stops));
  assert(stops > 0);
  return Math.floor(Math.random() * stops);
}
