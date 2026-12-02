"use client";

import type { ImageLoaderProps } from "next/image";

/**
 * Sizes CMS photos with Directus's asset transforms, so each screen loads the
 * width it needs. Every `next/image` with a remote src is a Directus asset
 * (`lib/cms.ts`); local images are used as they are.
 */
export default function directusLoader({ src, width, quality }: ImageLoaderProps) {
  if (!/^https?:\/\//.test(src)) return src;
  const url = new URL(src);
  url.searchParams.set("width", String(width));
  url.searchParams.set("quality", String(quality ?? 75));
  url.searchParams.set("format", "webp");
  url.searchParams.set("withoutEnlargement", "true");
  return url.toString();
}
