import { describe, expect, it } from 'vitest';
import { findIcons, ICON_GROUPS, ICONS, type IconDef } from './icons.ts';

const names = Object.keys(ICONS);

describe('ICONS', () => {
  it('gives every icon a body, a group from ICON_GROUPS and at least 3 lowercase tags', () => {
    for (const [name, def] of Object.entries(ICONS) as [string, IconDef][]) {
      expect(def.body.trim(), name).not.toBe('');
      expect(ICON_GROUPS, name).toContain(def.group);
      expect(def.tags?.length ?? 0, name).toBeGreaterThanOrEqual(3);
      for (const tag of def.tags ?? []) expect(tag, name).toBe(tag.toLowerCase());
    }
  });
  it('has unique names and no empty group', () => {
    expect(new Set(names).size).toBe(names.length);
    for (const group of ICON_GROUPS) expect(Object.values(ICONS).some((d) => d.group === group), group).toBe(true);
  });
});

describe('findIcons', () => {
  it('gives every icon, in set order, for an empty query', () => {
    expect(findIcons('')).toEqual(names);
    expect(findIcons('  ', 3)).toEqual(names.slice(0, 3));
  });
  it('puts an exact name before a name prefix and a tag', () => {
    expect(findIcons('up')[0]).toBe('up');
    expect(findIcons('Lock')[0]).toBe('lock');
    expect(findIcons('arrow')[0]).toBe('arrow-up');
  });
  it('finds icons by what they mean', () => {
    expect(findIcons('delete')[0]).toBe('trash');
    expect(findIcons('gear')[0]).toBe('settings');
    expect(findIcons('del')[0]).toBe('trash');
  });
  it('ranks an exact tag, then tag prefixes in set order, then a match inside a word', () => {
    // ticket: 'pass'; lock: 'password'; check-circle: 'passed'; compass: inside the name.
    expect(findIcons('pass')).toEqual(['ticket', 'lock', 'check-circle', 'compass']);
  });
  it('puts names before group matches', () => {
    expect(findIcons('time').slice(0, 2)).toEqual(['timer', 'clock']);
  });
  it('matches a group name after names and tags', () => {
    const found = findIcons('media');
    expect(found.length).toBeGreaterThan(5);
    expect(found.every((n) => (ICONS[n] as IconDef).group === 'Media')).toBe(true);
  });
  it('needs every word to match', () => {
    expect(findIcons('volume up')[0]).toBe('sound');
    expect(findIcons('volume up')).not.toContain('volume');
    expect(findIcons('arrow down')).toEqual(expect.arrayContaining(['arrow-down', 'download']));
    expect(findIcons('arrow down')).not.toContain('arrow-up');
  });
  it('finds nothing for nonsense', () => {
    expect(findIcons('qwzx')).toEqual([]);
    expect(findIcons('trash qwzx')).toEqual([]);
  });
  it('keeps to the limit', () => {
    expect(findIcons('a', 4)).toHaveLength(4);
  });
});
