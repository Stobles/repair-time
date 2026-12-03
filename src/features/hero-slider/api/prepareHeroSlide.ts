import { getImage } from "astro:assets";
import office from "@/shared/assets/projects/office.webp";
import { getResponsiveImage } from "@/shared/lib/utils/getResponsiveImage";
import type { HeroSlide } from "../types/heroSlide";

const mobileMedia = "(width < 40rem)";
const mobileSizes = "calc(100vw - 40px)";
const mainSizes = `(min-width: 80rem) 690px, (width > 1024px) calc((100vw - 96px) * 7 / 12), (min-width: 40rem) min(683px, 100vw - 48px), ${mobileSizes}`;

export async function prepareHeroSlide(slide: HeroSlide) {
  const [main, mobile] = await Promise.all([
    getResponsiveImage(slide.image, [400, 640, 960, 1280, 1440]),
    slide.mobileImage && getResponsiveImage(slide.mobileImage, [400, 640, 960, 1200]),
  ]);

  return {
    ...slide,
    alt: slide.alt?.trim() || "Пример капитального ремонта",
    mainImage: { ...main, sizes: mainSizes, media: mobile ? "(width >= 40rem)" : undefined },
    mobileSource: mobile && { ...mobile, sizes: mobileSizes, media: mobileMedia },
  };
}

export type PreparedHeroSlide = Awaited<ReturnType<typeof prepareHeroSlide>>;

export async function getHeroSocialImage(slide?: PreparedHeroSlide) {
  const width = 1200;
  const height = 630;
  const image = slide?.image;
  const useHero = image && (image.width ?? 0) >= width && (image.height ?? 0) >= height &&
    !("optimize" in image && image.optimize === false);
  const source = useHero ? image : office;
  const result = await getImage({
    src: "format" in source ? source : source.src,
    width,
    height,
    fit: "cover",
    format: "jpeg",
    quality: 80,
  });

  return {
    src: result.src,
    alt: useHero ? slide.alt : "Светлый офис с остеклёнными перегородками",
    width,
    height,
  };
}
