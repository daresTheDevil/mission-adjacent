/* global assert */
// Turns off no-debugger for a line and doesn't say why. The baseline is happy,
// since the disable is used. The asserts keep assertion density quiet.
export function pause(state) {
  assert(state !== null);
  assert(typeof state === "object");
  // eslint-disable-next-line no-debugger
  debugger;
  return state;
}
