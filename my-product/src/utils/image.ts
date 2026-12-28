/** Cloudinary URL helpers — request right-sized variants instead of originals. */

export type ImageVariant = 'card' | 'detail';

const WIDTHS: Record<ImageVariant, number> = { card: 400, detail: 1200 };

/**
 * Insert a transformation into a Cloudinary delivery URL:
 * w_<width>,q_auto,f_auto. Non-Cloudinary URLs are returned unchanged.
 */
export function cloudinaryUrl(url: string | null | undefined, variant: ImageVariant): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  if (url.includes('/upload/w_')) return url; // already transformed
  return url.replace('/upload/', `/upload/w_${WIDTHS[variant]},q_auto,f_auto/`);
}

/** srcSet for card images (400w / 800w). Empty for non-Cloudinary URLs. */
export function cardSrcSet(url: string | null | undefined): string | undefined {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return undefined;
  const at = (w: number) => url.replace('/upload/', `/upload/w_${w},q_auto,f_auto/`);
  return `${at(400)} 400w, ${at(800)} 800w`;
}
