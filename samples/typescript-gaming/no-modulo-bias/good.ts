/* global assert */
// The same draw with randomInt, which Node documents as avoiding modulo bias.
// % on a turn counter is fine. It isn't random.
import { randomInt } from "node:crypto";

export function drawPercent(turn) {
  assert(Number.isInteger(turn));
  assert(turn >= 0);
  return { round: turn % 10, draw: randomInt(1, 101) };
}
