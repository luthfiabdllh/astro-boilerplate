import { icons, type IconNode } from 'lucide';

/** `shield-check` → `ShieldCheck` (lucide's export names). */
export function toIconKey(name: string): string {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/** Whether `name` (kebab-case, as on lucide.dev) is a Lucide icon. */
export function isIconName(name: string): boolean {
  return toIconKey(name) in icons;
}

/** The SVG elements of an icon, rendered at build time by `Icon.astro`. */
export function iconNode(name: string): IconNode {
  const node = (icons as Record<string, IconNode>)[toIconKey(name)];
  if (!node) throw new Error(`Unknown Lucide icon "${name}" — see https://lucide.dev/icons`);
  return node;
}
