import { getImage } from "astro:assets";
import { canTransformDirectusImage, getDirectusAssetUrl } from "@/shared/lib/utils/getDirectusAssetUrl";
import { getResponsiveImage, type ResponsiveImage } from "@/shared/lib/utils/getResponsiveImage";
import type { LocalProjectPhoto, ProjectPhoto } from "../model/PortfolioProjects";
import presets from "../model/photoPresets.json";

interface PortfolioFile {
  id: string;
  type: string;
  width: number | null;
  height: number | null;
  description: string;
}

function withGallerySources(zoom: ResponsiveImage, gallery: ResponsiveImage): ResponsiveImage {
  if (!zoom.width || !gallery.width) return zoom;
  if (zoom.width === gallery.width) return { ...zoom, srcset: gallery.srcset };

  const sources = gallery.srcset ?? `${gallery.src} ${gallery.width}w`;
  return { ...zoom, srcset: `${sources}, ${zoom.src} ${zoom.width}w` };
}

export function getDirectusPortfolioPhoto(url: URL, file: PortfolioFile): ProjectPhoto {
  const { id, width, height, type, description: alt } = file;
  if (!width || !height || !canTransformDirectusImage(type)) {
    const image = { src: getDirectusAssetUrl(url, id), width: width ?? undefined, height: height ?? undefined };
    return { image, thumbnail: image, zoom: image, alt };
  }

  const { thumbnail, gallery, zoom } = presets;
  const candidates = [];
  let galleryWidth = width;
  for (const preset of gallery) {
    galleryWidth = Math.min(width, preset.width);
    candidates.push(`${getDirectusAssetUrl(url, id, preset.key)} ${galleryWidth}w`);
    if (preset.width >= width) break;
  }

  const scaledHeight = (targetWidth: number) => Math.max(1, Math.round(height * targetWidth / width));
  const image = {
    src: getDirectusAssetUrl(url, id, gallery[0].key),
    srcset: candidates.length > 1 ? candidates.join(", ") : undefined,
    width: galleryWidth,
    height: scaledHeight(galleryWidth),
  };
  const zoomWidth = Math.min(width, zoom.width);

  return {
    alt,
    image,
    thumbnail: {
      src: getDirectusAssetUrl(url, id, thumbnail.key),
      width: Math.min(width, thumbnail.width),
      height: Math.min(height, thumbnail.height),
    },
    zoom: withGallerySources({
      src: getDirectusAssetUrl(url, id, zoom.key),
      width: zoomWidth,
      height: scaledHeight(zoomWidth),
    }, image),
  };
}

export async function getLocalPortfolioPhoto({ image, alt }: LocalProjectPhoto): Promise<ProjectPhoto> {
  const { gallery, thumbnail, zoom, encoding } = presets;
  const [first, ...rest] = gallery;
  const thumbnailSize = Math.min(image.width, image.height, thumbnail.width);
  const [preview, galleryImage, zoomImage] = await Promise.all([
    getImage({
      src: image,
      width: thumbnailSize,
      height: thumbnailSize,
      fit: "cover",
      format: encoding.format,
      quality: encoding.quality,
    }),
    getResponsiveImage(image, [first.width, ...rest.map(({ width }) => width)]),
    getResponsiveImage(image, [zoom.width]),
  ]);

  return {
    alt, image: galleryImage, zoom: withGallerySources(zoomImage, galleryImage),
    thumbnail: { src: preview.src, width: thumbnailSize, height: thumbnailSize },
  };
}
