import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { workspaceRoot } from './content/files.ts';

/**
 * Build-time extraction of the 18 `tech-stack-icons` glyphs this site uses.
 * Only the `dark` variant is emitted (the `light` variant of github/openai/vercel
 * is near-black and invisible on the `#080808` background). Nothing outside this
 * script may import the whole package — the generated `.generated/stack-icons.ts`
 * module is the only artifact the browser graph is allowed to consume.
 */
export const STACK_ICON_IDS = [
  'react',
  'tailwindcss',
  'flutter',
  'js',
  'typescript',
  'firebase',
  'git',
  'github',
  'vitejs',
  'vercel',
  'python',
  'html5',
  'css3',
  'nodejs',
  'claude',
  'openai',
  'gemini',
  'angular',
] as const;

export type StackIconName = (typeof STACK_ICON_IDS)[number];

/**
 * Colored logos the case-study page shows above each technology name. They are
 * written as plain files under `.generated/media/stack/` and loaded with `<img>`
 * so they cost no JavaScript bytes. Every id must exist in `icons.json`.
 */
export const STACK_FILE_IDS = [
  'react',
  'reactnative',
  'nodejs',
  'firebase',
  'tailwindcss',
  'angular',
  'ionic',
  'capacitor',
  'cloudinary',
  'vitejs',
  'typescript',
  'gsap',
  'python',
  'fastapi',
] as const;

export const STACK_FILE_PATHS = STACK_FILE_IDS.map((id) => `stack/${id}.svg`);

export type PackageIcon = { svg: { dark: string; light?: string; grayscale?: string } };

/** The subset of an `icons.json` record this build consumes; absent ids throw. */
export type PackageIcons = Partial<Record<StackIconName, PackageIcon>>;

/** A fully populated package record covering every id in `STACK_ICON_IDS`. */
export type LoadedPackageIcons = Record<StackIconName, PackageIcon>;

/** Pulls `svg.dark` for each required id present in `icons`, in `STACK_ICON_IDS` order. */
export function extractStackIcons(icons: PackageIcons): Record<StackIconName, string> {
  const stack: Partial<Record<StackIconName, string>> = {};
  const missing: string[] = [];
  for (const id of STACK_ICON_IDS) {
    const dark = icons[id]?.svg?.dark;
    if (dark) stack[id] = dark;
    else missing.push(id);
  }
  if (Object.keys(stack).length === 0)
    throw new Error(`tech-stack-icons yields no usable icons; missing ids: ${missing.join(', ')}`);
  return stack as Record<StackIconName, string>;
}

/**
 * Prefix every internal id of one icon's SVG — and every reference to it — with
 * that icon's key, so the 18 glyphs inlined into the single document built by
 * `StackIcon.tsx` cannot collide: duplicate ids are document-scoped and
 * `url(#…)` resolves first-definition-wins (flutter's leading `b`/`c` hijacked
 * vitejs/python/gemini's primary paint). Matches are exact-quoted/parenthesized
 * (`id="a"` cannot hit `id="ab"`, `url(#a)` cannot hit `url(#ab)`), so the
 * package's 1–2 char ids are safe. `href="#a"` also rewrites
 * `xlink:href="#a"` (gemini's `<use xlink:href="#d">`).
 */
export function namespaceStackIconIds(iconId: string, svg: string): string {
  const ids = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  let out = svg;
  for (const id of ids) {
    const scoped = `${iconId}-${id}`;
    out = out
      .replaceAll(`id="${id}"`, `id="${scoped}"`)
      .replaceAll(`url(#${id})`, `url(#${scoped})`)
      .replaceAll(`href="#${id}"`, `href="#${scoped}"`);
  }
  return out;
}

/**
 * Writes `.generated/stack-icons.ts` from the installed package's `icons.json`.
 * Hook sites must call this AFTER `generatePublicContent()`, which wipes
 * `.generated/` at the start of every content pass.
 */
export async function generateStackIcons({
  outputRoot = join(workspaceRoot, '.generated'),
}: { outputRoot?: string } = {}) {
  if (resolve(outputRoot) !== join(workspaceRoot, '.generated'))
    throw new Error('Stack icon generation root must belong to this build workspace');
  const require = createRequire(import.meta.url);
  const manifest = require.resolve('tech-stack-icons/package.json');
  const icons = JSON.parse(
    await readFile(join(manifest, '..', 'icons.json'), 'utf8'),
  ) as PackageIcons;
  // Full-completeness gate: the build stops if any required id or its dark SVG is absent,
  // naming every missing id (extractStackIcons alone tolerates partial fixtures by contract).
  const missing = STACK_ICON_IDS.filter((id) => !icons[id]?.svg?.dark);
  if (missing.length > 0)
    throw new Error(`tech-stack-icons is missing required ids: ${missing.join(', ')}`);
  const stack = extractStackIcons(icons);
  const records = icons as Record<string, PackageIcon | undefined>;
  const missingFiles = STACK_FILE_IDS.filter((id) => !records[id]?.svg?.dark);
  if (missingFiles.length > 0)
    throw new Error(`tech-stack-icons is missing file ids: ${missingFiles.join(', ')}`);
  // Namespaced here (serialization) so extractStackIcons keeps its raw-extraction contract.
  const entries = STACK_ICON_IDS.map(
    (id) => `  ${JSON.stringify(id)}: ${JSON.stringify(namespaceStackIconIds(id, stack[id]))},`,
  ).join('\n');
  const source = `// Generated — do not edit. Refresh with \`npm run content:generate\`.
// Dark-variant SVGs extracted from tech-stack-icons by scripts/generate-stack-icons.ts.
export const STACK_SVG = {
${entries}
} as const;

export type StackIconName = keyof typeof STACK_SVG;
`;
  await mkdir(outputRoot, { recursive: true });
  const target = join(outputRoot, 'stack-icons.ts');
  await writeFile(target, source);
  await mkdir(join(outputRoot, 'media/stack'), { recursive: true });
  for (const id of STACK_FILE_IDS)
    await writeFile(join(outputRoot, `media/stack/${id}.svg`), records[id]!.svg.dark);
  return target;
}
