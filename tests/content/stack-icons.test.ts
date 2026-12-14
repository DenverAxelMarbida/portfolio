import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { STACK_SVG } from '../../.generated/stack-icons';
import {
  extractStackIcons,
  namespaceStackIconIds,
  STACK_ICON_IDS,
  type LoadedPackageIcons,
} from '../../scripts/generate-stack-icons.ts';

describe('stack icon extraction', () => {
  test('extracts only the dark variant of every required id', () => {
    const fixture = {
      react: {
        svg: {
          light: '<svg data-v="light"></svg>',
          dark: '<svg data-v="dark"></svg>',
          grayscale: '<svg data-v="gray"></svg>',
        },
      },
    };
    const out = extractStackIcons(fixture);
    expect(out.react).toBe('<svg data-v="dark"></svg>');
    expect(Object.keys(out)).toEqual([...STACK_ICON_IDS].filter((id) => id === 'react'));
  });

  test('throws naming every missing id', () => {
    expect(() => extractStackIcons({})).toThrow(/react/);
  });

  test('the installed package provides every id, visible on a dark background', async () => {
    const require = createRequire(import.meta.url);
    const pkg = require.resolve('tech-stack-icons/package.json');
    const icons = JSON.parse(
      await readFile(join(pkg, '..', 'icons.json'), 'utf8'),
    ) as LoadedPackageIcons;
    expect(() => extractStackIcons(icons)).not.toThrow();
    expect(icons.github.svg.dark).toContain('#fff');
    expect(icons.openai.svg.dark).toContain('#fff');
  });
});

describe('stack icon id namespacing', () => {
  test('every internal id across all 18 generated SVGs is globally unique', () => {
    // All 18 SVGs are inlined into ONE document by StackIcon.tsx; duplicate ids are
    // document-scoped and url(#…) resolves first-definition-wins across them.
    const seen = new Map<string, string>();
    for (const [icon, svg] of Object.entries(STACK_SVG)) {
      for (const match of svg.matchAll(/\bid="([^"]+)"/g)) {
        const id = match[1];
        if (!id) continue;
        expect(
          seen.get(id),
          `id="${id}" in ${icon} collides with id="${id}" in ${seen.get(id)} — url(#${id}) would resolve to the first definition`,
        ).toBeUndefined();
        seen.set(id, icon);
      }
    }
    expect(Object.keys(STACK_SVG)).toHaveLength(STACK_ICON_IDS.length);
    expect(seen.size).toBeGreaterThan(0);
  });

  test('namespaceStackIconIds rewrites ids and every reference form, leaving other attributes alone', () => {
    const svg =
      '<svg width="24" data-tag="bolt"><defs>' +
      '<clipPath id="a"><rect clip-path="url(#a)"/></clipPath>' +
      '<linearGradient id="b"><stop stop-color="url(#c)"/></linearGradient>' +
      '<mask id="c"/><pattern id="d"/>' +
      '</defs><path fill="url(#b)" d="M0 0"/>' +
      '<use href="#d" xlink:href="#d"/>' +
      '<image xlink:href="data:image/png;base64,AA==" width="2"/></svg>';
    const out = namespaceStackIconIds('vitejs', svg);
    // Definitions and all three reference forms are prefixed consistently…
    expect(out).toContain('id="vitejs-a"');
    expect(out).toContain('id="vitejs-b"');
    expect(out).toContain('id="vitejs-c"');
    expect(out).toContain('id="vitejs-d"');
    expect(out).toContain('clip-path="url(#vitejs-a)"');
    expect(out).toContain('fill="url(#vitejs-b)"');
    expect(out).toContain('stop-color="url(#vitejs-c)"');
    expect(out).toContain('href="#vitejs-d"');
    expect(out).toContain('xlink:href="#vitejs-d"');
    // …and no bare reference survives.
    expect(out).not.toContain('url(#b)');
    expect(out).not.toContain('id="a"');
    expect(out).not.toContain('href="#d"');
    // Unrelated attributes (width, path data, data-*, the raster data URI) stay intact.
    expect(out).toContain('width="24"');
    expect(out).toContain('d="M0 0"');
    expect(out).toContain('data-tag="bolt"');
    expect(out).toContain('data:image/png;base64,AA==');
  });
});
