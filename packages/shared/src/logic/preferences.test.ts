import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseStringArray,
  parseThemePreference,
  recordRecentId,
  recordRecentTerm,
  resolveThemePreference,
  serializeStringArray,
  toggleId,
} from './preferences.ts';

test('parseThemePreference accepts current values and migrates legacy web values', () => {
  assert.equal(parseThemePreference('system'), 'system');
  assert.equal(parseThemePreference('light'), 'light');
  assert.equal(parseThemePreference('dark'), 'dark');
  assert.equal(parseThemePreference('daylight'), 'light');
  assert.equal(parseThemePreference('night'), 'dark');
  assert.equal(parseThemePreference(null), 'system');
  assert.equal(parseThemePreference('unexpected'), 'system');
});

test('resolveThemePreference follows the system scheme only for system preference', () => {
  assert.equal(resolveThemePreference('system', 'dark'), 'dark');
  assert.equal(resolveThemePreference('system', 'light'), 'light');
  assert.equal(resolveThemePreference('system', null), 'dark');
  assert.equal(resolveThemePreference('light', 'dark'), 'light');
  assert.equal(resolveThemePreference('dark', 'light'), 'dark');
});

test('parseStringArray tolerates corrupt or non-string data', () => {
  assert.deepEqual(parseStringArray(null), []);
  assert.deepEqual(parseStringArray('not json'), []);
  assert.deepEqual(parseStringArray('{"a":1}'), []);
  assert.deepEqual(parseStringArray('["a", 2, "", "b"]'), ['a', 'b']);
  assert.deepEqual(parseStringArray(serializeStringArray(['x', 'y'])), ['x', 'y']);
});

test('toggleId adds and removes ids without mutating the input', () => {
  const initial = ['a'];
  assert.deepEqual(toggleId(initial, 'b'), ['a', 'b']);
  assert.deepEqual(toggleId(initial, 'a'), []);
  assert.deepEqual(initial, ['a']);
});

test('recordRecentTerm trims, dedupes case-insensitively and caps length', () => {
  assert.deepEqual(recordRecentTerm([], '  '), []);
  assert.deepEqual(recordRecentTerm([], 'a'), []);
  assert.deepEqual(recordRecentTerm(['Juja', 'Ngong'], 'juja'), ['juja', 'Ngong']);
  assert.deepEqual(
    recordRecentTerm(['a1', 'b2', 'c3'], 'd4', 3),
    ['d4', 'a1', 'b2']
  );
});

test('recordRecentId moves an existing id to the front and caps length', () => {
  assert.deepEqual(recordRecentId(['r1', 'r2'], 'r2'), ['r2', 'r1']);
  assert.deepEqual(recordRecentId(['r1', 'r2'], ''), ['r1', 'r2']);
  assert.deepEqual(recordRecentId(['r1', 'r2', 'r3'], 'r4', 3), ['r4', 'r1', 'r2']);
});
