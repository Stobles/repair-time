import { readItems } from "@directus/sdk";
import { directus, getDirectusPublicUrl } from "@/shared/lib/directus/Directus";
import { getDirectusAssetUrl } from "@/shared/lib/utils/getDirectusAssetUrl";
import { heroSlides } from "../model/localHeroSlides";
import type { HeroSlide, HeroSlideFields } from "../types/heroSlide";

export async function getHeroSlides(): Promise<readonly HeroSlide[]> {
  if (!directus) return heroSlides;

  try {
    const slides = await directus.request(
      readItems("hero_slides", {
        fields: [
          "badge",
          "title",
          "description",
          "image_alt",
          "image_fit",
          "image_position",
          "mobile_image_fit",
          "mobile_image_position",
          { image: ["id", "width", "height"], mobile_image: ["id", "width", "height"] },
        ],
        filter: { status: { _eq: "published" } },
        sort: ["sort", "id"],
        limit: -1,
      }),
    );

    if (slides.length === 0) return heroSlides;
    return mapHeroSlides(slides, directus.url);
  } catch (error) {
    const cause =
      error instanceof Error
        ? error.message
        : "Check Directus access and schema.";
    throw new Error(`Failed to load Hero slides from Directus. ${cause}`);
  }
}

function mapHeroSlides(
  slides: readonly HeroSlideFields[],
  directusUrl: URL,
): HeroSlide[] {
  const publicUrl = getDirectusPublicUrl(directusUrl);

  function mapImage({ id, width, height }: HeroSlideFields["image"]) {
    return {
      src: getDirectusAssetUrl(directusUrl, id),
      publicSrc: getDirectusAssetUrl(publicUrl, id),
      width: width ?? undefined,
      height: height ?? undefined,
    };
  }

  return slides.map(
    ({
      badge, title, description, image, mobile_image, image_alt,
      image_fit, image_position, mobile_image_fit, mobile_image_position,
    }) => ({
      badge: badge?.trim(),
      title,
      description,
      image: mapImage(image),
      mobileImage: mobile_image ? mapImage(mobile_image) : undefined,
      imageFit: image_fit ?? undefined,
      imagePosition: image_position ?? undefined,
      mobileImageFit: mobile_image_fit ?? undefined,
      mobileImagePosition: mobile_image_position ?? undefined,
      alt: image_alt,
    }),
  );
}
