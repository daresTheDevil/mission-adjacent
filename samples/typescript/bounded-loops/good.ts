/* global assert */
// A for-of over a list ends when the list does. The two asserts keep assertion
// density quiet, so this tests the loop alone: bounded-loops only flags loops
// that are infinite on their face.
export function sumSelected(row, props) {
  assert(row !== null);
  assert(Array.isArray(props));
  let total = 0;
  for (const prop of props) {
    total += Number(row[prop]);
  }
  return total;
}
