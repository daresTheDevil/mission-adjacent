/**
 * The ratchet check for `eslint-suppressions.json`. ESLint itself makes counts
 * go down (`--prune-suppressions`) but will happily write bigger ones if someone
 * reruns `--suppress-all`. This fails when any file/rule count is higher than
 * on the base branch.
 *
 * A renamed file is compared against its old path, so a move isn't growth.
 * Swapping one violation for another in the same file and rule is still
 * invisible. That's a limit of counting, and the adopting guide says so.
 */

/** The shape ESLint writes: relative file path, then rule ID, then a count. */
export type Suppressions = Record<string, Record<string, { count: number }>>;

export interface Growth {
  readonly file: string;
  readonly rule: string;
  readonly before: number;
  readonly after: number;
}

/** Throws on anything that isn't the shape above, rather than guessing. */
export function parseSuppressions(text: string, source: string): Suppressions {
  const data: unknown = JSON.parse(text);
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error(`${source}: expected an object of files`);
  }
  for (const [file, rules] of Object.entries(data)) {
    if (typeof rules !== 'object' || rules === null || Array.isArray(rules)) {
      throw new Error(`${source}: ${file} should map rule IDs to counts`);
    }
    for (const [rule, entry] of Object.entries(rules as Record<string, unknown>)) {
      const count = (entry as { count?: unknown } | null)?.count;
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
        throw new Error(`${source}: ${file} ${rule} has no usable count`);
      }
    }
  }
  return data as Suppressions;
}

/**
 * Every file/rule pair whose count went up. `renames` maps a new path to the
 * path it had on the base branch.
 */
export function findGrowth(
  base: Suppressions,
  current: Suppressions,
  renames: ReadonlyMap<string, string> = new Map(),
): Growth[] {
  const growth: Growth[] = [];
  for (const [file, rules] of Object.entries(current)) {
    const baseRules = base[renames.get(file) ?? file] ?? {};
    for (const [rule, { count }] of Object.entries(rules)) {
      const before = baseRules[rule]?.count ?? 0;
      if (count > before) {
        growth.push({ file, rule, before, after: count });
      }
    }
  }
  return growth;
}

/** Renames from `git diff --name-status -M`: lines like `R087\told\tnew`. */
export function parseRenames(nameStatus: string): Map<string, string> {
  const renames = new Map<string, string>();
  for (const line of nameStatus.split('\n')) {
    const [status, from, to] = line.split('\t');
    if (status?.startsWith('R') === true && from !== undefined && to !== undefined) {
      renames.set(to, from);
    }
  }
  return renames;
}
