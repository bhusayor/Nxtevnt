"use client";

import { useEffect, useState } from "react";
import { getBudgetAttachment } from "@/lib/budget-attachments";

export function ProfileCoverVideo({ id, poster }: { id?: string; poster: string }) {
  const [source, setSource] = useState<{ id: string; url: string }>();
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (!id) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let url = "";
    let version = 0;
    function load() {
      const generation = ++version;
      if (url) URL.revokeObjectURL(url);
      if (motion.matches) { setSource(undefined); return; }
      void getBudgetAttachment(id!).then(blob => {
        if (!blob || generation !== version) return;
        url = URL.createObjectURL(blob);
        setSource({ id: id!, url });
      }).catch(() => {});
    }
    load();
    motion.addEventListener("change", load);
    return () => {
      version++;
      motion.removeEventListener("change", load);
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  if (!source || source.id !== id || failed === source.url) return null;
  return <video key={source.url} muted loop autoPlay playsInline disablePictureInPicture poster={poster || undefined} preload="metadata" src={source.url} aria-hidden="true" onError={() => setFailed(source.url)} className="pointer-events-none absolute inset-0 size-full object-cover" />;
}

export async function profileVideoDuration(file: File) {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  try {
    return await new Promise<number>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("This video couldn’t be read. Try another MP4 or WebM file.")), 8000);
      function finish(duration?: number) {
        window.clearTimeout(timer);
        if (duration !== undefined) resolve(duration);
        else reject(new Error("This video couldn’t be read. Try another MP4 or WebM file."));
      }
      video.preload = "metadata";
      video.onloadedmetadata = () => finish(video.duration);
      video.onerror = () => finish();
      video.src = url;
    });
  } finally {
    video.onloadedmetadata = null;
    video.onerror = null;
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
