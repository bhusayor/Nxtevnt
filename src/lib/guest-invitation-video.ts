import type { AnimatedInvitation } from "./guest-invitations";
import { formatEventDate } from "./planner-events";

export const invitationVideoDuration = 6000;
const width = 720;
const height = 900;

const backdrops: Record<AnimatedInvitation["motion"], string> = {
  reveal: "/images/design-system/event-garden-reception.png",
  lights: "/images/auth/wedding-reception.jpg",
  sweep: "/images/design-system/event-garden-reception.png",
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (value: number) => 1 - (1 - clamp(value)) ** 3;

function wrapLine(ctx: CanvasRenderingContext2D, value: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  const visible = lines.slice(0, maxLines);
  if (lines.length > maxLines) visible[maxLines - 1] = `${visible[maxLines - 1]}…`;
  return visible;
}

function cropBackdrop(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number, motion: AnimatedInvitation["motion"], progress: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * (1.04 + progress * 0.13);
  const photoWidth = image.naturalWidth * scale;
  const photoHeight = image.naturalHeight * scale;
  const pan = motion === "sweep" ? 0.28 + progress * 0.44 : 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(image, x - (photoWidth - w) * pan, y - (photoHeight - h) * (0.44 + progress * 0.16), photoWidth, photoHeight);
  ctx.restore();
}

export async function createInvitationFilm(canvas: HTMLCanvasElement, invitation: AnimatedInvitation) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("The invitation preview could not be opened.");

  const image = new Image();
  image.src = backdrops[invitation.motion];
  const backdrop = await image.decode().then(() => image, () => null);
  const custom = invitation.appearance === "custom";
  const background = custom ? "#fff7eb" : "#182c23";
  const ink = custom ? "#2c271f" : "#fff7e8";
  const accent = custom ? "#795522" : "#f2ca82";
  const titleFont = "57px Georgia, serif";
  const detailsFont = "31px system-ui, sans-serif";
  const headline = invitation.kind === "Invitation" ? "YOU’RE INVITED" : "SAVE THE DATE";
  const date = formatEventDate(invitation.date) || "Date to be confirmed";

  ctx.font = titleFont;
  const title = wrapLine(ctx, invitation.title, 590, 3);
  ctx.font = detailsFont;
  const venue = wrapLine(ctx, invitation.venue, 585, 2);
  const titleTop = 545 - (title.length - 1) * 29;

  return (milliseconds: number) => {
    const progress = clamp(milliseconds / invitationVideoDuration);
    const intro = easeOut(milliseconds / 950);
    const titleIn = easeOut((milliseconds - 650) / 1250);
    const detailsIn = easeOut((milliseconds - 2250) / 1100);

    ctx.globalAlpha = 1;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    if (backdrop) {
      const inset = custom ? 28 : 0;
      const photoHeight = custom ? 387 : height;
      ctx.globalAlpha = intro;
      cropBackdrop(ctx, backdrop, inset, inset, width - inset * 2, photoHeight, invitation.motion, progress);
      ctx.globalAlpha = 1;
    }
    if (!custom) {
      const shade = ctx.createLinearGradient(0, 0, 0, height);
      shade.addColorStop(0, "#0e1c111a");
      shade.addColorStop(0.34, "#10201536");
      shade.addColorStop(0.56, "#112218dc");
      shade.addColorStop(1, "#0c1a13");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, width, height);
    }
    if (invitation.motion === "lights") {
      const light = ctx.createRadialGradient(width * (0.15 + 0.7 * progress), 140, 12, width * (0.15 + 0.7 * progress), 140, 350);
      light.addColorStop(0, "#ffc36350");
      light.addColorStop(1, "#ffc36300");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, width, 415);
    }
    if (invitation.motion === "sweep" && intro < 1) {
      const curtain = (1 - intro) * width / 2;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, curtain, 415);
      ctx.fillRect(width - curtain, 0, curtain, 415);
    }

    ctx.strokeStyle = custom ? "#ac82494d" : "#f4ce8685";
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, width - 32, height - 32);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.globalAlpha = intro;
    ctx.font = "600 23px system-ui, sans-serif";
    ctx.fillStyle = accent;
    ctx.fillText(headline, width / 2, 448);

    ctx.globalAlpha = titleIn;
    ctx.fillStyle = ink;
    ctx.font = titleFont;
    title.forEach((line, index) => ctx.fillText(line, width / 2, titleTop + index * 58 + 20 * (1 - titleIn), 600));
    ctx.fillStyle = accent;
    ctx.fillRect(width / 2 - 38 * titleIn, 654, 76 * titleIn, 2);

    ctx.globalAlpha = detailsIn;
    ctx.font = "600 32px system-ui, sans-serif";
    ctx.fillText(date, width / 2, 705, 590);
    ctx.font = detailsFont;
    ctx.fillStyle = ink;
    venue.forEach((line, index) => ctx.fillText(line, width / 2, 758 + 37 * index + 16 * (1 - detailsIn), 590));
    ctx.globalAlpha = 1;
  };
}

export async function recordInvitationVideo(invitation: AnimatedInvitation, signal: AbortSignal): Promise<File> {
  if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) {
    throw Error("Video downloads aren’t supported in this browser.");
  }
  const canvas = document.createElement("canvas");
  const draw = await createInvitationFilm(canvas, invitation);
  signal.throwIfAborted();
  draw(0);
  const stream = canvas.captureStream(30);
  const mimeType = ["video/mp4;codecs=avc1.42001f", "video/mp4", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));

  try {
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_000_000 });
    return await new Promise<File>((resolve, reject) => {
      const pieces: Blob[] = [];
      let frame = 0;
      function cleanUp() {
        cancelAnimationFrame(frame);
        signal.removeEventListener("abort", abort);
      }
      function abort() {
        cleanUp();
        if (recorder.state !== "inactive") recorder.stop();
        reject(signal.reason);
      }
      recorder.ondataavailable = event => { if (event.data.size) pieces.push(event.data); };
      recorder.onerror = () => { cleanUp(); reject(Error("The video couldn’t be recorded. Try again.")); };
      recorder.onstop = () => {
        cleanUp();
        if (signal.aborted) return;
        if (!pieces.length) { reject(Error("The video couldn’t be recorded. Try again.")); return; }
        const type = recorder.mimeType;
        const extension = type.startsWith("video/mp4") ? "mp4" : "webm";
        const name = invitation.title.replace(/[\\/:*?"<>|]/g, "").trim().slice(0, 100) || "Invitation";
        resolve(new File(pieces, `${name} - invitation.${extension}`, { type }));
      };
      const start = performance.now();
      function render(now: number) {
        draw(now - start);
        if (now - start < invitationVideoDuration) frame = requestAnimationFrame(render);
        else recorder.stop();
      }
      recorder.start();
      signal.addEventListener("abort", abort, { once: true });
      frame = requestAnimationFrame(render);
    });
  } finally {
    stream.getTracks().forEach(track => track.stop());
  }
}
