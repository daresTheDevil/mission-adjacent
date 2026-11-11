/**
 * Which sample folders a Go config needs. golangci-lint says which linters are
 * on. The sub-rules inside gosec, revive and govet come from the YAML, parsed
 * by hand, so a reshaped file fails here instead of quietly needing nothing.
 * gocritic's come from the ruleguard rules file.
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

/** The rule functions in a ruleguard rules file. */
export function ruleguardRules(rules: string): string[] {
  const names = [...rules.matchAll(/^func ([A-Za-z]\w*)\(m dsl\.Matcher\) \{$/gm)].flatMap((match) => match[1] ?? []);
  return nonEmpty('ruleguard rules', names);
}

// Any other gocritic check would run with no sample, and without disable-all
// its default checks would too.
function onlyRuleguard(yaml: string): void {
  const block = /^(\s+)gocritic:\n\1\s+enabled-checks:\n((?:[ \t]+(?:#.*|- .*)\n)+)\1\s+disable-all: true$/m.exec(yaml);
  const checks = (block?.[2] ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '));
  if (checks.length !== 1 || checks[0] !== '- ruleguard') {
    throw new Error('gocritic enabled-checks: only ruleguard, followed by disable-all: true');
  }
}

export function reviveRules(yaml: string): string[] {
  return [...yaml.matchAll(/^\s+- name: ([a-z-]+)$/gm)].flatMap((match) => match[1] ?? []);
}

/**
 * One folder per linter, except gosec and revive, which get one per rule. govet
 * gets one for its default analyzers plus one per analyzer the config adds.
 * gocritic gets one per rule in `rules`, the ruleguard file, as `ruleguard-<rule>`.
 */
export function requiredFolders(enabled: readonly string[], yaml: string, rules: string): string[] {
  return enabled.flatMap((linter) => {
    switch (linter) {
      case 'gosec':
        return nonEmpty('gosec includes', gosecRules(yaml)).map((rule) => `gosec-${rule}`);
      case 'revive':
        return nonEmpty('revive rules', reviveRules(yaml)).map((rule) => `revive-${rule}`);
      case 'govet':
        return ['govet', ...govetExtras(yaml).map((analyzer) => `govet-${analyzer}`)];
      case 'gocritic':
        onlyRuleguard(yaml);
        return ruleguardRules(rules).map((rule) => `ruleguard-${rule}`);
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
