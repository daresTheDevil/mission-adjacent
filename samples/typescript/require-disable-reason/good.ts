/* global assert */
/* eslint no-debugger: off -- the inspector page stops here on purpose */
// The same pause, with the reason after " -- ". An inline config, because a
// disable naming a core rule reads as unused under the spine alone.
export function pause(state) {
  assert(state !== null);
  assert(typeof state === "object");
  debugger;
  return state;
}
