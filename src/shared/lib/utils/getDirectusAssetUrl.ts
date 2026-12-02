export function getDirectusAssetUrl(directusUrl: URL, id: string, preset?: string): string {
  const assetBase = `${directusUrl.href.replace(/\/$/, "")}/`;
  const assetUrl = new URL(`assets/${id}`, assetBase);
  if (preset) assetUrl.searchParams.set("key", preset);
  return assetUrl.href;
}

const transformableTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/tiff", "image/avif"]);

export function canTransformDirectusImage(type: string): boolean {
  return transformableTypes.has(type);
}
