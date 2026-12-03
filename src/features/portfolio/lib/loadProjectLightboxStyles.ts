import stylesheetUrl from "photoswipe/style.css?url";

let stylesLoading: Promise<void> | undefined;

export function loadProjectLightboxStyles(): Promise<void> {
  stylesLoading ??= new Promise((resolve, reject) => {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = stylesheetUrl;
    stylesheet.addEventListener("load", () => resolve(), { once: true });
    stylesheet.addEventListener("error", () => {
      stylesheet.remove();
      stylesLoading = undefined;
      reject(new Error("Could not load the portfolio lightbox stylesheet."));
    }, { once: true });
    document.head.append(stylesheet);
  });

  return stylesLoading;
}
