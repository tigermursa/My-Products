import { useState } from 'react';

interface ProductImageProps {
  src?: string | null;
  alt: string;
}

/**
 * Product photo with a branded fallback. Shows the image when there's a URL and
 * it loads; otherwise (or on error) renders a placeholder so cards with no
 * photo still look intentional. Always fills its (sized) parent.
 */
export default function ProductImage({ src, alt }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const hasImage = Boolean(src && src.trim()) && !failed;

  if (hasImage) {
    return (
      <img
        src={src ?? undefined}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-emerald-500/10 via-white/[0.015] to-indigo-500/10">
      <svg
        viewBox="0 0 24 24"
        className="h-12 w-12 text-white/20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
      <span className="text-[0.7rem] font-medium uppercase tracking-wider text-white/25">
        No photo
      </span>
    </div>
  );
}
