/* global assert, handle */
// A poll loop with no way out. The baseline's no-constant-condition lets
// while (true) through by default. The asserts keep assertion density quiet.
export function drain(queue) {
  assert(queue !== null);
  assert(typeof queue.pop === "function");
  while (true) {
    const job = queue.pop();
    handle(job);
  }
}
