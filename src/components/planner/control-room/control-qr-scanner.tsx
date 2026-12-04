"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";

export function ControlQrScanner({ onRead, onClose }: { onRead: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const reader = useRef(onRead);
  const [message, setMessage] = useState("Starting camera…");
  const [camera, setCamera] = useState(false);
  useEffect(() => { reader.current = onRead; }, [onRead]);

  useEffect(() => {
    let alive = true, stream: MediaStream | undefined, interval: number | undefined;
    const element = video.current;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia || !element || !context) throw Error("Camera access is unavailable.");
      const { default: decode } = await import("jsqr");
      if (!alive) return;
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 960 } }, audio: false });
      if (!alive) { stream.getTracks().forEach(track => track.stop()); return; }
      element.srcObject = stream;
      setCamera(true);
      await element.play();
      if (!alive) return;
      setMessage("Hold the guest’s QR code in the frame.");
      interval = window.setInterval(() => {
        if (!element.videoWidth || element.readyState < 2) return;
        canvas.width = Math.min(element.videoWidth, 960);
        canvas.height = Math.round(element.videoHeight * canvas.width / element.videoWidth);
        context.drawImage(element, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const result = decode(pixels.data, pixels.width, pixels.height);
        if (result?.data) { window.clearInterval(interval); reader.current(result.data); }
      }, 200);
    }
    void start().catch(() => {
      stream?.getTracks().forEach(track => track.stop());
      if (alive) {
        setCamera(false);
        setMessage("Camera unavailable. Upload a photo of the QR code or search by PIN.");
      }
    });
    return () => {
      alive = false;
      window.clearInterval(interval);
      stream?.getTracks().forEach(track => track.stop());
      if (element) element.srcObject = null;
    };
  }, []);

  async function readImage(file: File) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
      if (!context) throw Error();
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const { default: decode } = await import("jsqr");
      const result = decode(pixels.data, pixels.width, pixels.height);
      if (!result?.data) throw Error();
      reader.current(result.data);
    } catch { setMessage("Couldn’t read that QR code. Try a clearer photo or search by PIN."); }
    finally { URL.revokeObjectURL(url); }
  }
  return <div className="space-y-3 rounded-xl border border-border-subtle bg-white p-3.5">
    <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">Scan guest QR</p><Button size="sm" type="button" variant="ghost" aria-label="Close scanner" onClick={onClose}><X className="size-4" /></Button></div>
    <div hidden={!camera} className="relative overflow-hidden rounded-lg bg-[#17251e]"><video ref={video} muted playsInline className="aspect-[4/3] w-full object-cover" /><span aria-hidden="true" className="pointer-events-none absolute inset-0 m-auto aspect-square w-1/2 rounded-xl border-2 border-white/80" /></div>
    <p aria-live="polite" className="text-xs leading-5 text-text-secondary">{message}</p>
    <input ref={upload} type="file" accept="image/*" className="hidden" onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void readImage(file); }} />
    <Button size="sm" type="button" variant="outline" leadingIcon={<ImagePlus className="size-4" />} onClick={() => upload.current?.click()}>Upload QR photo</Button>
  </div>;
}
