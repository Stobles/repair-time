import PhotoSwipe, { type Padding, type Point } from "photoswipe";
import type { PortfolioProject } from "../model/PortfolioProjects";

interface ProjectLightboxOptions {
  project: PortfolioProject;
  index: number;
  titleId: string;
  onChange: (viewer: PhotoSwipe, thumbnails: HTMLElement) => void;
  onClose: (index: number) => void;
}

const firstZoomFactor = 2;
const secondZoomFactor = 4;

function getNextZoomFactor(slide: NonNullable<PhotoSwipe["currSlide"]>) {
  const factor = slide.currZoomLevel / slide.zoomLevels.initial;
  if (factor < firstZoomFactor - 0.01) return firstZoomFactor;
  if (factor < secondZoomFactor - 0.01) return secondZoomFactor;
  return 1;
}

export function openProjectLightbox({ project, index, titleId, onChange, onClose }: ProjectLightboxOptions) {
  const dataSource = project.photos.map(({ alt, zoom, image }) => ({
    src: zoom.src,
    srcset: zoom.srcset,
    width: zoom.width && zoom.height ? zoom.width : undefined,
    height: zoom.width && zoom.height ? zoom.height : undefined,
    msrc: zoom.width && zoom.height ? image.src : undefined,
    alt,
  }));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const padding: Padding = { top: 0, right: 0, bottom: 0, left: 0 };
  const photoArea = document.createElement("div");
  photoArea.className = "col-start-1 row-start-2 h-full max-h-[80dvh] min-h-0 w-full self-center";
  const thumbnails = document.createElement("div");
  thumbnails.className = project.photos.length > 1
    ? "pointer-events-auto! row-start-3 h-18 w-full min-w-0 touch-pan-x overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:thin] l:h-24"
    : "hidden";
  thumbnails.setAttribute("role", "group");
  thumbnails.setAttribute("aria-label", "Миниатюры фотографий");

  const viewer: PhotoSwipe = new PhotoSwipe({
    dataSource,
    index,
    bgOpacity: 0.92,
    returnFocus: false,
    showHideAnimationType: reduceMotion ? "none" : "fade",
    showAnimationDuration: 180,
    hideAnimationDuration: 150,
    secondaryZoomLevel: ({ fit }) => fit * firstZoomFactor,
    maxZoomLevel: ({ fit }) => Math.max(1, fit * secondZoomFactor),
    ...(reduceMotion && { zoomAnimationDuration: 0 }),
    paddingFn: () => padding,
    getViewportSizeFn: () => ({
      x: viewer.element?.clientWidth ?? document.documentElement.clientWidth,
      y: viewer.element?.clientHeight ?? window.innerHeight,
    }),
    mainClass: "h-dvh! touch-auto!",
    closeTitle: "Закрыть галерею",
    arrowPrevTitle: "Предыдущее фото",
    arrowNextTitle: "Следующее фото",
    counter: false,
    errorMsg: "Не удалось загрузить фото",
    clickToCloseNonZoomable: false,
    tapAction: false,
  });

  function cycleZoom(point?: Partial<Point>) {
    const slide = viewer.currSlide;
    if (!slide?.isZoomable()) return;

    const zoomLevel = slide.zoomLevels.initial * getNextZoomFactor(slide);
    const center = point?.x !== undefined && point.y !== undefined ? { x: point.x, y: point.y } : undefined;
    slide.zoomTo(zoomLevel, center, viewer.options.zoomAnimationDuration);
  }

  viewer.on("imageClickAction", (event) => {
    event.preventDefault();
    cycleZoom(event.point);
  });
  viewer.on("doubleTapAction", (event) => {
    event.preventDefault();
    cycleZoom(event.point);
  });
  viewer.on("keydown", (event) => {
    const key = event.originalEvent;
    if (key.key !== "z" || key.altKey || key.ctrlKey || key.metaKey || key.shiftKey) return;

    event.preventDefault();
    key.preventDefault();
    cycleZoom();
  });

  viewer.on("uiRegister", () => {
    viewer.ui?.registerElement({
      name: "portfolioTitle",
      tagName: "h2",
      order: 1,
      className: "mr-auto min-w-0 truncate pl-8px text-mobile-h3! sm:text-tablet-h3!",
      onInit: (element) => {
        element.id = titleId;
        element.textContent = project.title;
      },
    });
    viewer.ui?.registerElement({
      name: "portfolioCounter",
      order: 5,
      className: "shrink-0 text-desktop-caption-semi-bold tabular-nums",
      onInit: (element) => {
        const label = document.createElement("span");
        label.className = "sr-only";
        label.setAttribute("role", "status");
        const count = document.createElement("span");
        count.setAttribute("aria-hidden", "true");
        element.append(label, count);
        viewer.on("change", () => {
          count.textContent = `${viewer.currIndex + 1} / ${project.photos.length}`;
          label.textContent = `Фото ${viewer.currIndex + 1} из ${project.photos.length}`;
        });
      },
    });
    viewer.ui?.registerElement({
      name: "portfolioLayout",
      appendTo: "root",
      className: "pointer-events-none! absolute inset-0 mx-auto grid grid-cols-[minmax(0,1fr)] grid-rows-[48px_minmax(0,1fr)_auto] gap-8px ps-[max(8px,env(safe-area-inset-left))] pe-[max(8px,env(safe-area-inset-right))] pt-[max(8px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))] sm:max-l:ps-[max(16px,env(safe-area-inset-left))] sm:max-l:pe-[max(16px,env(safe-area-inset-right))] l:inset-y-[4dvh] l:w-[92vw] l:max-w-[1440px] l:px-24px l:py-0 xl:px-32px",
      onInit: (layout) => {
        layout.append(photoArea, thumbnails);
        // PhotoSwipe creates its toolbar after registering custom controls.
        viewer.on("firstUpdate", () => {
          const bar = viewer.topBar;
          if (!bar) return;
          bar.classList.add("relative!", "row-start-1", "h-full!", "min-w-0", "items-center", "gap-ui-gutter", "text-text-inverse");
          layout.prepend(bar);
        });
      },
    });
  });

  viewer.addFilter("uiElement", (element, data) => {
    if (data.isButton) {
      element.classList.add("pointer-events-auto!", "touch-manipulation", "ui-focus", "rounded-ui-control", "bg-background-inverse/85!", "hover:bg-background-inverse!", "focus-visible:outline-offset-[-3px]");
    }
    if (data.name === "close" || data.name === "zoom") {
      element.classList.add("size-48px!", "shrink-0", "m-0!", "[&>svg]:top-2!", "[&>svg]:left-2!");
    }
    if (data.name === "zoom") {
      const plusStroke = element.querySelector(".pswp__zoom-icn-bar-v");
      const updateZoomButton = () => {
        const slide = viewer.currSlide;
        if (!slide) return;

        const nextFactor = getNextZoomFactor(slide);
        const label = nextFactor === 1 ? "Показать фото целиком" : `Увеличить фото: ${nextFactor}×`;
        element.setAttribute("aria-label", label);
        element.title = label;
        plusStroke?.classList.toggle("inline!", nextFactor > 1);
      };

      element.onclick = () => cycleZoom();
      viewer.on("change", updateZoomButton);
      viewer.on("zoomPanUpdate", ({ slide }) => {
        if (slide === viewer.currSlide) updateZoomButton();
      });
    }
    if (data.name === "arrowPrev" || data.name === "arrowNext") {
      element.classList.add(
        "size-48px!", "-mt-6!", "[&>svg]:inset-2!", "[&>svg]:m-0!", "[&>svg]:size-8!",
        "max-sm:hidden!", "[@media(orientation:landscape)_and_(pointer:coarse)_and_(max-height:30rem)]:hidden!",
        data.name === "arrowPrev"
          ? "left-[max(12px,calc(4vw_-_28px),calc((100vw_-_1440px)/2_-_32px))]!"
          : "right-[max(12px,calc(4vw_-_28px),calc((100vw_-_1440px)/2_-_32px))]!",
      );
    }
    if (data.name === "preloader") {
      element.classList.add("absolute!", "left-1/2", "top-1/2", "-translate-1/2", "pointer-events-none!");
    }
    return element;
  });
  viewer.on("viewportSize", () => {
    const root = viewer.element?.getBoundingClientRect();
    if (!root) return;
    const area = photoArea.getBoundingClientRect();
    padding.top = area.top - root.top;
    padding.right = root.right - area.right;
    padding.bottom = root.bottom - area.bottom;
    padding.left = area.left - root.left;
  });
  viewer.on("change", () => onChange(viewer, thumbnails));
  viewer.addFilter("useContentPlaceholder", (usePlaceholder, content) =>
    Boolean(usePlaceholder && content.data.width && content.data.height)
  );
  viewer.on("lazyLoadSlide", (event) => {
    if (!event.itemData.width || !event.itemData.height) event.preventDefault();
  });
  // Some older Directus files have no dimensions. Learn them when the image loads.
  viewer.on("loadComplete", ({ slide, content }) => {
    const { data, element } = content;
    if (data.width || !(element instanceof HTMLImageElement) || !element.naturalWidth || !element.naturalHeight) return;
    data.width = element.naturalWidth;
    data.height = element.naturalHeight;
    queueMicrotask(() => {
      if (viewer.isOpen && !viewer.isDestroying) viewer.refreshSlideContent(slide.index);
    });
  });

  const page = document.documentElement;
  const pageAlreadyLocked = page.classList.contains("overflow-hidden");
  const outsideContent: HTMLElement[] = [];
  viewer.on("beforeOpen", () => page.classList.add("overflow-hidden"));
  viewer.on("firstUpdate", () => {
    viewer.scrollWrap?.classList.add("touch-none");
    viewer.element?.setAttribute("aria-modal", "true");
    viewer.element?.setAttribute("aria-labelledby", titleId);
  });
  viewer.on("bindEvents", () => {
    for (const element of document.body.children) {
      if (element instanceof HTMLElement && element !== viewer.element && !element.inert) {
        element.inert = true;
        outsideContent.push(element);
      }
    }
  });
  viewer.on("destroy", () => {
    for (const element of outsideContent) element.inert = false;
    if (!pageAlreadyLocked) page.classList.remove("overflow-hidden");
    onClose(viewer.currIndex);
  });

  viewer.init();
  return viewer;
}
