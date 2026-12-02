import { getImage } from "astro:assets";
import { canTransformDirectusImage, getDirectusAssetUrl } from "@/shared/lib/utils/getDirectusAssetUrl";
import { getResponsiveImage } from "@/shared/lib/utils/getResponsiveImage";
import type { LocalProjectPhoto, ProjectPhoto } from "../model/PortfolioProjects";
import presets from "../model/photoPresets.json";

interface PortfolioFile {
  id: string;
  type: string;
  width: number | null;
  height: number | null;
  description: string;
}

export function getDirectusPortfolioPhoto(url: URL, file: PortfolioFile): ProjectPhoto {
  const { id, width, height, type, description: alt } = file;
  if (!width || !height || !canTransformDirectusImage(type)) {
    const image = { src: getDirectusAssetUrl(url, id), width: width ?? undefined, height: height ?? undefined };
    return { image, thumbnail: image, zoom: image, alt };
  }

  const { thumbnail, gallery, zoom } = presets;
  const candidates = [];
  for (const preset of gallery) {
    candidates.push(`${getDirectusAssetUrl(url, id, preset.key)} ${Math.min(width, preset.width)}w`);
    if (preset.width >= width) break;
  }

  return {
    alt,
    image: {
      src: getDirectusAssetUrl(url, id, gallery[0].key),
      srcset: candidates.length > 1 ? candidates.join(", ") : undefined,
      width,
      height,
    },
    thumbnail: {
      src: getDirectusAssetUrl(url, id, thumbnail.key),
      width: Math.min(width, thumbnail.width),
      height: Math.min(height, thumbnail.height),
    },
    zoom: { src: getDirectusAssetUrl(url, id, zoom.key), width, height },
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
    alt, image: galleryImage, zoom: zoomImage,
    thumbnail: { src: preview.src, width: thumbnailSize, height: thumbnailSize },
  };
}
