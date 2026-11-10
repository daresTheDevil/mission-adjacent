/* global assert */
// The same draw from the platform CSPRNG. Node documents randomInt as avoiding
// modulo bias, so this needs no % either.
import { randomInt } from "node:crypto";

export function reelStop(stops) {
  assert(Number.isInteger(stops));
  assert(stops > 0);
  return randomInt(stops);
}
