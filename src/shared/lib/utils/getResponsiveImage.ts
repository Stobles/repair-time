import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";

export interface ResponsiveImage {
  src: string;
  srcset?: string;
  width?: number;
  height?: number;
}

export type ImageSource =
  | ImageMetadata
  | {
      src: string;
      width?: number;
      height?: number;
      publicSrc: string;
      optimize?: boolean;
    };

export async function getResponsiveImage(
  image: ImageSource,
  widths: readonly [number, ...number[]],
): Promise<ResponsiveImage> {
  const { width, height } = image;
  if (!width || !height || ("optimize" in image && image.optimize === false)) {
    return {
      src: "publicSrc" in image ? image.publicSrc : image.src,
      width,
      height,
    };
  }

  const candidates = Array.from(
    new Set(widths.map((target) => Math.min(target, width))),
  );
  const targetWidth = Math.max(...candidates);
  const targetHeight = Math.max(1, Math.round((height * targetWidth) / width));
  const result = await getImage({
    src: "format" in image ? image : image.src,
    width: targetWidth,
    height: targetHeight,
    widths: candidates.length > 1 ? candidates : undefined,
    format: "webp",
    quality: 80,
  });

  return {
    src: result.src,
    srcset: result.srcSet.attribute || undefined,
    width: targetWidth,
    height: targetHeight,
  };
}
