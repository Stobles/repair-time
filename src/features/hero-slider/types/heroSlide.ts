import type { DirectusSchema } from "@/shared/lib/directus/DirectusSchema";
import type { ImageFit, ImagePosition } from "@/shared/lib/utils/getResponsiveImageClasses";
import type { ImageSource } from "@/shared/lib/utils/getResponsiveImage";

export interface HeroSlide {
  badge?: string;
  title: string;
  description: string;
  image: ImageSource;
  mobileImage?: ImageSource;
  imageFit?: ImageFit;
  imagePosition?: ImagePosition;
  mobileImageFit?: ImageFit;
  mobileImagePosition?: ImagePosition;
  alt: string;
}

type DirectusFile = DirectusSchema["directus_files"][number];
type HeroImageFields = Pick<DirectusFile, "id" | "width" | "height">;

export type HeroSlideFields = Pick<
  DirectusSchema["hero_slides"][number],
  | "badge" | "title" | "description" | "image_alt"
  | "image_fit" | "image_position" | "mobile_image_fit" | "mobile_image_position"
> & {
  image: HeroImageFields;
  mobile_image: HeroImageFields | null;
};
