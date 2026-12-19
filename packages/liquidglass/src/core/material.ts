// Materials for panels, like Apple's thin, regular and thick: the page backdrop (--lg-backdrop) blurred
// and veiled in the page colour (--lg-page). The CSS frost shown before the glass draws uses the same
// numbers (see .lg-surface[data-material] in liquidglass.css): change them together.
import type { RGB } from './renderer.ts';

export type Material = 'thin' | 'regular' | 'thick';

/** How much each material blurs the backdrop (px) and how much of the page colour lies over it (0 to 1). */
export const MATERIALS: Readonly<Record<Material, { blur: number; veil: number }>> = {
  thin: { blur: 12, veil: 0.35 },
  regular: { blur: 28, veil: 0.6 },
  thick: { blur: 40, veil: 0.86 },
};

/**
 * The blur (px) and veil ([r, g, b, a], 0 to 1) a material draws the backdrop with, on a page of colour
 * `page`. Null when `material` is not one of the materials, so the surface keeps --lg-backdrop-blur/-veil.
 */
export function materialFrost(material: string | null, page: RGB): { blur: number; veil: [number, number, number, number] } | null {
  const preset = material && Object.hasOwn(MATERIALS, material) ? MATERIALS[material as Material] : null;
  if (!preset) return null;
  return { blur: preset.blur, veil: [page[0], page[1], page[2], preset.veil] };
}
