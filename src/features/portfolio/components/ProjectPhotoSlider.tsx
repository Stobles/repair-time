import { Swiper, SwiperSlide, type SwiperClass } from "swiper/react";
import type { ProjectPhoto } from "../model/PortfolioProjects";

interface ProjectPhotoSliderProps {
  id: string;
  photos: readonly ProjectPhoto[];
  activeIndex: number;
  onSwiper: (swiper: SwiperClass) => void;
  onIndexChange: (index: number) => void;
}

const gallerySizes = "(min-width: 80rem) 625px, (min-width: 1024px) calc((100vw - 98px) * 7 / 12 - 65px), (min-width: 40rem) calc(100vw - 50px), calc(100vw - 42px)";

export function ProjectPhotoSlider({
  id,
  photos,
  activeIndex,
  onSwiper,
  onIndexChange,
}: ProjectPhotoSliderProps) {
  return (
    <Swiper
      id={id}
      className="min-w-0 touch-pan-y overflow-hidden [&>.swiper-wrapper]:flex [&>.swiper-wrapper]:items-center [&>.swiper-wrapper]:transition-transform"
      rewind
      onBeforeInit={(swiper) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          swiper.params.speed = 0;
        }
      }}
      onSwiper={onSwiper}
      onSlideChange={(swiper) => onIndexChange(swiper.realIndex)}
    >
      {photos.map(({ image, alt }, index) => (
        <SwiperSlide
          key={index}
          role="group"
          aria-roledescription="слайд"
          aria-label={`${index + 1} из ${photos.length}`}
          aria-hidden={activeIndex !== index}
          className="aspect-[5/4] w-full shrink-0 select-none sm:max-l:aspect-[2/1] l:aspect-[4/3]"
        >
          <img
            src={image.src}
            srcSet={image.srcset}
            sizes={image.srcset ? gallerySizes : undefined}
            width={image.width}
            height={image.height}
            alt={alt}
            loading="lazy"
            draggable={false}
            className="block h-full w-full object-cover object-center"
          />
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
