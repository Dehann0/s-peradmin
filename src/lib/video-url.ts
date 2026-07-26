/**
 * Server/client helper: pin playback / persistence to the DB video_url only.
 * No silent swap to hero/kafe/default while loading.
 */
export function pinnedVideoUrl(
  videoUrl: string | null | undefined
): string | null {
  const v = (videoUrl ?? "").trim();
  return v || null;
}

/**
 * If DB stores a bare filename that matches a stock asset, expand to full URL.
 * Otherwise return the original string unchanged — never invent another video.
 */
export function expandStockFilenameIfKnown(
  videoUrl: string | null | undefined,
  stockUrls: readonly string[]
): string | null {
  const raw = (videoUrl ?? "").trim();
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;

  try {
    const file = decodeURIComponent(raw);
    for (const url of stockUrls) {
      const stockFile = decodeURIComponent(url.split("/").pop() || "");
      if (stockFile === file || stockFile.toLowerCase() === file.toLowerCase()) {
        return url;
      }
    }
  } catch {
    // keep raw
  }
  return raw;
}
