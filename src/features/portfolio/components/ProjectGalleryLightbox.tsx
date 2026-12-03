import { Images } from "lucide-react";
import { createPortal } from "react-dom";
import { Button } from "@/shared/ui/Button";
import {
  useProjectGalleryLightbox,
  type ProjectGalleryLightboxProps,
} from "../hooks/useProjectGalleryLightbox";

export function ProjectGalleryLightbox(props: ProjectGalleryLightboxProps) {
  const {
    activeIndex,
    project: { photos },
  } = props;
  const {
    handleOpen,
    handleSelectPhoto,
    handleThumbnailWheel,
    selectedIndex,
    thumbnailContainer,
  } = useProjectGalleryLightbox(props);

  return (
    <>
      <Button
        href={photos[activeIndex]?.zoom.src ?? photos[0].zoom.src}
        aria-haspopup="dialog"
        variant="outline"
        size="small"
        className="h-9 gap-ui-gutter px-3! text-desktop-caption-semi-bold max-l:bg-transparent max-l:text-text-inverse max-l:inset-ring-0 max-l:not-disabled:hover:bg-background-base/15 l:order-3 l:shadow-xs"
        onClick={handleOpen}
      >
        <Images aria-hidden="true" className="size-3.5 l:text-text-accent" />
        ВСЕ ФОТО ({photos.length})
      </Button>
      {thumbnailContainer &&
        photos.length > 1 &&
        createPortal(
          <div
            className="flex w-max min-w-full justify-center gap-8px px-8px py-8px"
            onWheel={handleThumbnailWheel}
          >
            {photos.map(({ thumbnail, alt }, index) => (
              <Button
                key={index}
                size="small"
                variant="dark"
                aria-label={
                  alt ? `Фото ${index + 1}: ${alt}` : `Фото ${index + 1}`
                }
                aria-current={index === selectedIndex ? true : undefined}
                data-photo-index={index}
                onClick={() => handleSelectPhoto(index)}
                className="relative size-48px! shrink-0 overflow-hidden p-0! after:pointer-events-none after:absolute after:inset-0 after:rounded-ui-control after:inset-ring-1 after:inset-ring-white/25 aria-current:after:inset-ring-3 aria-current:after:inset-ring-white l:size-18!"
              >
                <img
                  src={thumbnail.src}
                  width={thumbnail.width}
                  height={thumbnail.height}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="size-full object-cover"
                />
              </Button>
            ))}
          </div>,
          thumbnailContainer,
        )}
    </>
  );
}
