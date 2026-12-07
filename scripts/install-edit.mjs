// Edits the target repo's package.json and pnpm-workspace.yaml for install.sh.
// It only adds or replaces the keys it's given, and fails on a shape it can't
// merge rather than guess.
//
//   node install-edit.mjs dev-dependencies <package.json> name=spec...
//   node install-edit.mjs overrides <pnpm-workspace.yaml> name=spec...
//   node install-edit.mjs package-overrides <package.json> name=spec...
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const [command, file, ...pairs] = process.argv.slice(2);
if (file === undefined || pairs.length === 0) {
  fail('usage: install-edit.mjs dev-dependencies|overrides|package-overrides <file> name=spec...');
}
const entries = pairs.map(parsePair);
// Some Windows editors start a file with a byte order mark, and JSON.parse
// refuses it. It comes off for the edit and goes back on for the write.
const BOM = '\uFEFF';
const raw = existsSync(file) ? readFileSync(file, 'utf8') : '';
const bom = raw.startsWith(BOM) ? BOM : '';
const before = raw.slice(bom.length);

if (command === 'dev-dependencies') {
  writeFileSync(file, bom + setDevDependencies(before, entries));
} else if (command === 'overrides') {
  writeFileSync(file, bom + setOverrides(before, entries));
} else if (command === 'package-overrides') {
  writeFileSync(file, bom + setPackageOverrides(before, entries));
} else {
  fail(`unknown command ${command}`);
}

function fail(message) {
  console.error(`install-edit: ${message}`);
  process.exit(1);
}

function parsePair(pair) {
  const at = pair.indexOf('=');
  if (at < 1) {
    fail(`expected name=spec, got ${pair}`);
  }
  return [pair.slice(0, at), pair.slice(at + 1)];
}

function setDevDependencies(text, entries) {
  if (text === '') {
    fail(`${file} doesn't exist`);
  }
  const pkg = JSON.parse(text);
  const indent = /^[ \t]+(?=")/m.exec(text)?.[0] ?? '  ';
  const deps = pkg.devDependencies ?? {};
  const wasSorted = isSorted(Object.keys(deps));
  for (const [name, spec] of entries) {
    deps[name] = spec;
  }
  pkg.devDependencies = wasSorted ? Object.fromEntries(Object.entries(deps).sort(([a], [b]) => compare(a, b))) : deps;
  return `${JSON.stringify(pkg, null, indent)}\n`;
}

// For pnpm 10 repos that keep overrides in package.json. pnpm 10 ignores the
// ones in pnpm-workspace.yaml when package.json has any.
function setPackageOverrides(text, entries) {
  if (text === '') {
    fail(`${file} doesn't exist`);
  }
  const pkg = JSON.parse(text);
  const indent = /^[ \t]+(?=")/m.exec(text)?.[0] ?? '  ';
  pkg.pnpm ??= {};
  pkg.pnpm.overrides ??= {};
  for (const [name, spec] of entries) {
    pkg.pnpm.overrides[name] = spec;
  }
  return `${JSON.stringify(pkg, null, indent)}\n`;
}

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isSorted(keys) {
  return keys.every((key, i) => i === 0 || compare(keys[i - 1], key) <= 0);
}

// Line-based, not a YAML parser. pnpm's overrides are one flat mapping, so
// "the indented lines after `overrides:`" is the whole block.
function setOverrides(text, entries) {
  const lines = text === '' ? [] : text.replace(/\n$/, '').split('\n');
  const start = lines.findIndex((line) => /^overrides\s*:/.test(line));
  if (start === -1) {
    const gap = lines.length > 0 && lines.at(-1) !== '' ? [''] : [];
    return [...lines, ...gap, 'overrides:', ...render(entries, '  '), ''].join('\n');
  }
  if (!/^overrides\s*:\s*(#.*)?$/.test(lines[start])) {
    fail(`${file}: overrides isn't written one key per line. Change it to that and rerun`);
  }
  let end = start + 1;
  while (end < lines.length && inBlock(lines, end)) {
    end++;
  }
  const body = lines.slice(start + 1, end);
  const first = body.find((line) => !isBlankOrComment(line));
  const indent = first === undefined ? '  ' : /^\s+/.exec(first)[0];
  const ours = new Set(entries.map(([name]) => name));
  const kept = body.filter((line) => !ours.has(keyOf(line)));
  return [...lines.slice(0, start + 1), ...kept, ...render(entries, indent), ...lines.slice(end), ''].join('\n');
}

// A blank line or a comment at column 0 doesn't end the block. The next line
// with a key on it does, unless it's indented.
function inBlock(lines, at) {
  const next = lines.slice(at).find((line) => !isBlankOrComment(line));
  return next !== undefined && /^\s/.test(next);
}

function isBlankOrComment(line) {
  const text = line.trim();
  return text === '' || text.startsWith('#');
}

function keyOf(line) {
  return /^\s+(['"]?)([^'":]+)\1\s*:/.exec(line)?.[2];
}

function render(entries, indent) {
  return entries.map(([name, spec]) => `${indent}${quote(name)}: ${quote(spec)}`);
}

function quote(value) {
  return `'${value.replaceAll("'", "''")}'`;
}
