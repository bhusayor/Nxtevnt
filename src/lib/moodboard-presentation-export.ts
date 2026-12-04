import { pageFont, pageHeight, pageTextLines, pageWidth, presentationPaper, type PageElement } from "./moodboard-presentation-pages";
import { readMoodboardImage } from "./moodboard-images";
import { getPlannerEventById } from "./planner-events";
import { moodboardPresentationsFolder } from "./event-files";
import { uploadEventFiles } from "./event-file-storage";

export type MoodboardExportFormat = "pdf" | "pptx";

async function openImage(source: string, alt: string) {
  const path = await readMoodboardImage(source);
  const image = new Image();
  if (/^https?:\/\//i.test(path)) image.crossOrigin = "anonymous";
  image.src = path;
  try { await image.decode(); }
  catch { throw new Error(alt ? `“${alt}” could not be loaded for export. Try replacing the image.` : "Your logo could not be loaded for export. Check it in Profile."); }
  return image;
}

function canvas2D(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Drawing is unavailable in this browser.");
  return { canvas, context };
}

function paintImage(context: CanvasRenderingContext2D, photo: HTMLImageElement, box: Extract<PageElement, { kind: "image" }>) {
  const scale = Math[box.contain ? "min" : "max"](box.w / photo.width, box.h / photo.height);
  const w = photo.width * scale, h = photo.height * scale;
  context.save();
  context.beginPath();
  context.roundRect(box.x, box.y, box.w, box.h, box.radius ?? 0);
  context.clip();
  context.drawImage(photo, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
  context.restore();
}

export async function buildPresentationFile(title: string, scenes: PageElement[][], format: MoodboardExportFormat) {
  const photos = new Map<string, Promise<HTMLImageElement>>();
  const getPhoto = (element: Extract<PageElement, { kind: "image" }>) => {
    const pending = photos.get(element.source) ?? openImage(element.source, element.alt);
    photos.set(element.source, pending);
    return pending;
  };
  const name = (title.replace(/[<>:"/\\|?*\x00-\x1F]/g, "").replace(/\s+/g, " ").trim().slice(0, 95) || "Mood board presentation") + "." + format;
  if (format === "pdf") {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: [pageWidth, pageHeight], orientation: "landscape", compress: true });
    doc.setProperties({ title });
    const { canvas, context } = canvas2D(pageWidth * 2, pageHeight * 2);
    context.scale(2, 2);
    context.textBaseline = "top";
    for (const [index, scene] of scenes.entries()) {
      if (index) doc.addPage();
      for (const element of scene) {
        if (element.kind === "rect") {
          context.fillStyle = element.color;
          if (element.radius) {
            context.beginPath();
            context.roundRect(element.x, element.y, element.w, element.h, element.radius);
            context.fill();
          } else context.fillRect(element.x, element.y, element.w, element.h);
        } else if (element.kind === "text") {
          context.fillStyle = element.color;
          pageTextLines(element, context).forEach((line, row) => context.fillText(line, element.x, element.y + row * element.size * 1.23));
        } else if (element.source) paintImage(context, await getPhoto(element), element);
      }
      doc.addImage(canvas.toDataURL("image/jpeg", 0.84), "JPEG", 0, 0, pageWidth, pageHeight);
    }
    return new File([doc.output("blob")], name, { type: "application/pdf" });
  }
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = title;
  const inch = (value: number) => value / 72;
  const { context: measure } = canvas2D(1, 1);
  const cropped = new Map<string, string>();
  for (const scene of scenes) {
    const slide = pptx.addSlide();
    for (const element of scene) {
      const position = { x: inch(element.x), y: inch(element.y), w: inch(element.w), h: inch(element.h) };
      if (element.kind === "rect") slide.addShape(element.radius ? "roundRect" : "rect", { ...position, rectRadius: element.radius ? inch(element.radius) : undefined, fill: { color: element.color.slice(1) }, line: { transparency: 100 } });
      else if (element.kind === "text" && element.value) {
        const lines = pageTextLines(element, measure);
        slide.addText(lines.join("\n"), {
          ...position, margin: 0, breakLine: false, valign: "top", color: element.color.slice(1),
          fontFace: pageFont(element), fontSize: element.size, bold: element.bold,
          lineSpacing: element.size * 1.23, wrap: false,
        });
      } else if (element.kind === "image" && element.source) {
        const key = JSON.stringify([element.source, element.w, element.h, element.contain, element.radius]);
        let data = cropped.get(key);
        if (!data) {
          const { canvas, context } = canvas2D(element.w * 1.5, element.h * 1.5);
          if (element.radius) {
            context.fillStyle = presentationPaper;
            context.fillRect(0, 0, canvas.width, canvas.height);
          }
          context.scale(1.5, 1.5);
          paintImage(context, await getPhoto(element), { ...element, x: 0, y: 0 });
          data = element.contain ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.82);
          cropped.set(key, data);
        }
        slide.addImage({ ...position, data, altText: element.alt });
      }
    }
  }
  const blob = await pptx.write({ outputType: "blob", compression: true }) as Blob;
  return new File([blob], name, { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
}

export async function savePresentationToFiles(eventId: string, file: File) {
  const current = getPlannerEventById(eventId);
  if (!current || current.cancelledAt) throw new Error("This event is unavailable for saving files.");
  await uploadEventFiles(eventId, moodboardPresentationsFolder.id, [file]);
}

export function downloadPresentation(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
