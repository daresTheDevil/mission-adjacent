/**
 * Which sample folders a Go config needs. golangci-lint says which linters are
 * on. The sub-rules inside gosec, revive and govet come from the YAML, parsed
 * by hand, so a reshaped file fails here instead of quietly needing nothing.
 */

/** The `- <item>` lines in the list under `<parent>:` then `<key>:`, comments skipped. */
function listUnder(yaml: string, parent: string, key: string, item: RegExp): string[] {
  const block = new RegExp(`^(\\s+)${parent}:\\n\\1\\s+${key}:\\n((?:[ \\t]+(?:#.*|- .*)\\n)+)`, 'm').exec(yaml);
  const lines = block?.[2];
  if (lines === undefined) {
    return [];
  }
  return lines
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '))
    .map((line) => {
      const value = line.slice(2).trim();
      if (!item.test(value)) {
        throw new Error(`${parent}.${key}: unexpected entry '${value}'`);
      }
      return value;
    });
}

export function gosecRules(yaml: string): string[] {
  return listUnder(yaml, 'gosec', 'includes', /^G\d{3}$/);
}

export function govetExtras(yaml: string): string[] {
  return listUnder(yaml, 'govet', 'enable', /^[a-z]+$/);
}

export function reviveRules(yaml: string): string[] {
  return [...yaml.matchAll(/^\s+- name: ([a-z-]+)$/gm)].flatMap((match) => match[1] ?? []);
}

/**
 * One folder per linter, except gosec and revive, which get one per rule. govet
 * gets one for its default analyzers plus one per analyzer the config adds.
 */
export function requiredFolders(enabled: readonly string[], yaml: string): string[] {
  return enabled.flatMap((linter) => {
    switch (linter) {
      case 'gosec':
        return nonEmpty('gosec includes', gosecRules(yaml)).map((rule) => `gosec-${rule}`);
      case 'revive':
        return nonEmpty('revive rules', reviveRules(yaml)).map((rule) => `revive-${rule}`);
      case 'govet':
        return ['govet', ...govetExtras(yaml).map((analyzer) => `govet-${analyzer}`)];
      default:
        return [linter];
    }
  });
}

// gosec with no includes runs every rule it has, and revive with no rules runs
// its defaults. Either would need samples nobody listed.
function nonEmpty(what: string, list: string[]): string[] {
  if (list.length === 0) {
    throw new Error(`${what}: none found. List them explicitly`);
  }
  return list;
}
