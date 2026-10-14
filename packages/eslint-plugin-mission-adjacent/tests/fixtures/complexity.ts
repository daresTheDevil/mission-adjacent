/**
 * The two fixtures both complexity rules are tested against. Synthetic. The
 * pattern comes from a real app and none of the code does.
 *
 *   | fixture | cyclomatic | cognitive |
 *   |---------|------------|-----------|
 *   | flat    | 21         | 10        |
 *   | nested  | 18         | 50        |
 *
 * Cyclomatic flags both and can't tell them apart. Cognitive flags only the
 * nested one. That gap is why there are two rules.
 */

/**
 * A flat field mapper. Every `a || b || ""` adds to cyclomatic complexity, and
 * there's no nesting and nothing interacts. Read one line and you've read them
 * all.
 *
 * Cyclomatic: 20 `||` operators (two per field, ten fields) + 1 = 21.
 */
export const FLAT = `
function mapRecord(r) {
  return {
    id: r.id || r.recordId || "",
    first: r.first || r.firstName || "",
    middle: r.middle || r.middleName || "",
    last: r.last || r.lastName || "",
    email: r.email || r.emailAddress || "",
    phone: r.phone || r.phoneNumber || "",
    street: r.street || r.addressLine1 || "",
    city: r.city || r.addressCity || "",
    state: r.state || r.addressState || "",
    zip: r.zip || r.addressZip || "",
  };
}
`;

/**
 * Conditionals inside loops inside conditionals, where later branches depend
 * on earlier ones. Hard to test and hard to hold in your head. This is what a
 * complexity limit is for.
 *
 * Cyclomatic: 1 + the if, for, while, case, && and ternary points = 18.
 */
export const NESTED = `
function classify(items, mode) {
  let score = 0;
  for (const item of items) {
    if (item.active && item.weight > 0) {
      if (mode === 'strict') {
        for (const tag of item.tags) {
          if (tag.kind === 'a') {
            score += tag.value > 10 ? 2 : 1;
          } else if (tag.kind === 'b') {
            while (tag.depth > 0) {
              score += tag.depth % 2 === 0 ? 1 : 3;
              tag.depth -= 1;
            }
          } else {
            switch (tag.code) {
              case 'x': score += 1; break;
              case 'y': score += 2; break;
              case 'z': score += 3; break;
              default: score += 0;
            }
          }
        }
      } else if (mode === 'loose' || mode === 'lenient') {
        score += item.weight > 5 && item.active ? 5 : 1;
      }
    }
  }
  return score;
}
`;
