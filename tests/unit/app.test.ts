import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { strings } from '../../src/i18n/strings';
import { checkDetails, createWorkspace, isWorkspace, type WorkspaceDetails } from '../../src/model/workspace';

const details = (change: Partial<WorkspaceDetails> = {}): WorkspaceDetails => ({
  name: 'شركة المثال',
  currency: 'SAR',
  fiscalYearStart: 1,
  entities: [{ id: '1', code: '01', name: 'الرياض' }],
  ...change,
});

describe('workspace details', () => {
  it('accepts a complete form', () => expect(checkDetails(details())).toBeNull());
  it('reports each problem', () => {
    expect(checkDetails(details({ name: '  ' }))).toBe('name-missing');
    expect(checkDetails(details({ entities: [] }))).toBe('entity-missing');
    expect(checkDetails(details({ entities: [{ id: '1', code: '01', name: '' }] }))).toBe('entity-incomplete');
    expect(
      checkDetails(
        details({
          entities: [
            { id: '1', code: 'JED', name: 'جدة' },
            { id: '2', code: ' jed ', name: 'جدة 2' },
          ],
        }),
      ),
    ).toBe('entity-duplicate');
  });
  it('recognises its own records only', () => {
    const workspace = createWorkspace(details());
    expect(isWorkspace(JSON.parse(JSON.stringify(workspace)))).toBe(true);
    for (const bad of [null, {}, { ...workspace, schema: 2 }, { ...workspace, entities: [null] }]) {
      expect(isWorkspace(bad)).toBe(false);
    }
  });
});

describe('translations', () => {
  const entries = Object.entries(strings);
  it('use the same placeholders in both languages', () => {
    const names = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [key, { ar, en }] of entries) expect(names(ar), key).toEqual(names(en));
  });
  it('are never empty', () => {
    for (const [key, { ar, en }] of entries) expect(ar.trim() && en.trim(), key).toBeTruthy();
  });
});

describe('theme', () => {
  const sources = readdirSync('src', { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.(css|tsx?)$/.test(f.name))
    .map((f) => join(f.parentPath, f.name));

  it('is the only file with colours', () => {
    const colour = /#[0-9a-f]{3,8}\b(?=[;"'\s])|\b(?:rgba?|hsla?|oklch)\(/i;
    const offenders = sources.filter((f) => !f.endsWith('theme.css') && colour.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  const css = readFileSync('src/theme.css', 'utf8');
  const palette = (block: string) =>
    Object.fromEntries([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!]));
  const [light, dark, device] = [...css.matchAll(/:root[^{]*\{([^}]*)\}/g)].map((m) => palette(m[1]!));

  it('has identical dark values for the setting and the device preference', () => {
    expect(Object.keys(dark!)).toEqual(Object.keys(light!));
    expect(device).toEqual(dark);
  });

  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };
  const pairs: [string, string][] = [
    ['ink', 'bg'],
    ['ink', 'surface'],
    ['ink', 'accent-soft'],
    ['ink', 'warn-soft'],
    ['ink-muted', 'bg'],
    ['ink-muted', 'surface'],
    ['accent', 'surface'],
    ['accent', 'bg'],
    ['on-accent', 'accent'],
    ['on-accent', 'accent-hover'],
    ['warn', 'surface'],
    ['warn', 'warn-soft'],
    ['danger', 'surface'],
    ['danger', 'danger-soft'],
    ['rail-ink', 'rail'],
    ['rail-ink', 'rail-active'],
    ['rail-muted', 'rail'],
  ];
  it.each(pairs)('%s is readable on %s in light and dark', (text, background) => {
    for (const theme of [light!, dark!]) {
      expect(contrast(theme[text]!, theme[background]!)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
