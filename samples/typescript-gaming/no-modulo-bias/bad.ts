/* global assert */
// A 1-to-100 draw from 32 random bits by %. 2^32 isn't a multiple of 100, so
// the low numbers come up a little more often. The asserts keep assertion
// density quiet.
import { randomBytes } from "node:crypto";

export function drawPercent() {
  const bits = randomBytes(4).readUInt32BE(0);
  assert(Number.isInteger(bits));
  assert(bits >= 0);
  return (bits % 100) + 1;
}
