/* global assert */
// A tree walk with no base case. Assertion density fires here too, so the
// check is that no-unbounded-recursion is among the rules, not the only one.
export function walk(node) {
  assert(node !== null);
  const left = walk(node.left);
  const right = walk(node.right);
  return left + right;
}
