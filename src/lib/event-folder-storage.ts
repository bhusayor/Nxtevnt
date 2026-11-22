"use client";

import { dataImageBytes } from "./event-storage";
import { readMoodboardImage } from "./moodboard-images";
import { fileSizeLabel, type EventFolderView } from "./event-files";

export function folderStorageSummary(folder: EventFolderView, imageSizes: ReadonlyMap<string, number> = new Map()) {
  let bytes = 0, unknown = 0;
  const seen = new Set<string>();
  for (const file of folder.files) {
    const key = file.location.kind + ":" + file.location.value;
    if (seen.has(key)) continue;
    seen.add(key);
    if (file.size !== undefined) bytes += Math.max(0, file.size);
    else if (file.location.kind === "link") continue;
    else if (file.location.value.startsWith("data:image/")) bytes += dataImageBytes(file.location.value);
    else if (imageSizes.has(file.location.value)) bytes += imageSizes.get(file.location.value)!;
    else unknown++;
  }
  return { bytes, unknown, label: unknown ? bytes ? `${fileSizeLabel(bytes)} + ${unknown} unmeasured` : "Size unavailable" : fileSizeLabel(bytes) };
}

/** Stored image payloads have no size metadata on legacy events; resolve them without a network request. */
export async function folderImageSizes(folders: EventFolderView[]) {
  const sources = new Set(folders.flatMap(folder => folder.files.filter(file => file.size === undefined && file.location.value.startsWith("nxtevnt-moodboard:")).map(file => file.location.value)));
  const sizes = new Map<string, number>();
  await Promise.all([...sources].map(async source => { try { sizes.set(source, dataImageBytes(await readMoodboardImage(source))); } catch { /* Show unavailable, never pretend a missing payload is zero bytes. */ } }));
  return sizes;
}
