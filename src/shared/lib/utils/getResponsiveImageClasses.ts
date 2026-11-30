export type ImageFit = "auto" | "cover" | "contain";
export type ImagePosition = "center" | "left" | "right" | "top" | "bottom";

interface ImageDimensions {
  width?: number;
  height?: number;
}

interface ResponsiveImageOptions {
  image: ImageDimensions;
  mobileImage?: ImageDimensions;
  imageFit?: ImageFit;
  mobileImageFit?: ImageFit;
  imagePosition?: ImagePosition;
  mobileImagePosition?: ImagePosition;
  tabletContainMaxAspectRatio?: number;
}

const positionClasses = {
  center: { main: "sm:object-center", mobile: "max-sm:object-center" },
  left: { main: "sm:object-left", mobile: "max-sm:object-left" },
  right: { main: "sm:object-right", mobile: "max-sm:object-right" },
  top: { main: "sm:object-top", mobile: "max-sm:object-top" },
  bottom: { main: "sm:object-bottom", mobile: "max-sm:object-bottom" },
} satisfies Record<ImagePosition, { main: string; mobile: string }>;

function getImageAspectRatio({ width, height }: ImageDimensions): number | undefined {
  return width && height ? width / height : undefined;
}

function shouldContain(fit: ImageFit, aspectRatio: number | undefined): boolean {
  return (
    fit === "contain" ||
    (fit === "auto" &&
      aspectRatio !== undefined &&
      (aspectRatio < 1 || aspectRatio > 2))
  );
}

export function getResponsiveImageClasses({
  image,
  mobileImage = image,
  imageFit = "auto",
  mobileImageFit = imageFit,
  imagePosition = "center",
  mobileImagePosition = imagePosition,
  tabletContainMaxAspectRatio,
}: ResponsiveImageOptions): string {
  const imageAspectRatio = getImageAspectRatio(image);
  const mobileAspectRatio = getImageAspectRatio(mobileImage);
  const containMain = shouldContain(imageFit, imageAspectRatio);
  const containOnTablet = !containMain && imageFit === "auto" &&
    imageAspectRatio !== undefined && tabletContainMaxAspectRatio !== undefined &&
    imageAspectRatio <= tabletContainMaxAspectRatio;

  return [
    "object-cover",
    shouldContain(mobileImageFit, mobileAspectRatio) && "max-sm:object-contain",
    containMain && "sm:object-contain",
    containOnTablet && "sm:max-l:object-contain",
    positionClasses[imagePosition]?.main,
    positionClasses[mobileImagePosition]?.mobile,
  ].filter(Boolean).join(" ");
}
