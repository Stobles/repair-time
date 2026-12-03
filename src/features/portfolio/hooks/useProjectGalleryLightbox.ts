import type PhotoSwipe from "photoswipe";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type WheelEvent,
} from "react";
import { loadProjectLightboxStyles } from "../lib/loadProjectLightboxStyles";
import type { PortfolioProject } from "../model/PortfolioProjects";

export interface ProjectGalleryLightboxProps {
  project: PortfolioProject;
  activeIndex: number;
  onSelectPhoto: (index: number) => void;
}

interface LightboxSession {
  controller: AbortController;
  viewer?: PhotoSwipe;
}

interface OpenGallery {
  thumbnailContainer: HTMLElement;
  selectedIndex: number;
}

export function useProjectGalleryLightbox({
  project,
  activeIndex,
  onSelectPhoto,
}: ProjectGalleryLightboxProps) {
  const titleId = useId();
  const sessionRef = useRef<LightboxSession | null>(null);
  const [gallery, setGallery] = useState<OpenGallery | null>(null);

  useEffect(
    () => () => {
      const session = sessionRef.current;
      sessionRef.current = null;
      session?.controller.abort();
      session?.viewer?.destroy();
    },
    [],
  );

  useEffect(() => {
    if (!gallery) return;

    const { thumbnailContainer, selectedIndex } = gallery;
    const selected = thumbnailContainer.querySelector<HTMLButtonElement>(
      `[data-photo-index="${selectedIndex}"]`,
    );
    if (!selected) return;

    const revealSelection = () => {
      const strip = thumbnailContainer.getBoundingClientRect();
      const photo = selected.getBoundingClientRect();
      const inset = selected.offsetWidth / 6;
      if (
        photo.left < strip.left + inset ||
        photo.right > strip.right - inset
      ) {
        thumbnailContainer.scrollLeft +=
          (photo.left + photo.right - strip.left - strip.right) / 2;
      }
    };

    revealSelection();
    const observer = new ResizeObserver(revealSelection);
    observer.observe(thumbnailContainer);
    return () => observer.disconnect();
  }, [gallery]);

  async function handleOpen(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    if (sessionRef.current) return;

    const trigger = event.currentTarget;
    const session: LightboxSession = { controller: new AbortController() };
    const { signal } = session.controller;
    sessionRef.current = session;

    try {
      const [{ openProjectLightbox }] = await Promise.all([
        import("../lib/openProjectLightbox"),
        loadProjectLightboxStyles(),
      ]);
      if (signal.aborted) return;

      session.viewer = openProjectLightbox({
        project,
        index: activeIndex,
        titleId,
        onChange: (viewer, thumbnailContainer) => {
          if (!signal.aborted)
            setGallery({ thumbnailContainer, selectedIndex: viewer.currIndex });
        },
        onClose: (index) => {
          if (signal.aborted) return;
          sessionRef.current = null;
          setGallery(null);
          onSelectPhoto(index);
          trigger.focus({ preventScroll: true });
        },
      });
    } catch (error) {
      console.error("Could not open the portfolio lightbox.", error);
      if (!signal.aborted) window.location.assign(trigger.href);
    } finally {
      if (!session.viewer && sessionRef.current === session)
        sessionRef.current = null;
    }
  }

  function handleSelectPhoto(index: number) {
    sessionRef.current?.viewer?.goTo(index);
  }

  function handleThumbnailWheel(event: WheelEvent<HTMLDivElement>) {
    event.stopPropagation();
  }

  return {
    handleOpen,
    handleSelectPhoto,
    handleThumbnailWheel,
    selectedIndex: gallery?.selectedIndex,
    thumbnailContainer: gallery?.thumbnailContainer,
  };
}
