import type { TextItem } from "pdfjs-dist/types/src/display/api";

const maxPages = 12;
const maxImageSize = 2200;

function textLines(items: TextItem[]) {
  const lines: string[] = [];
  let line: string[] = [];
  let previousY: number | undefined;
  for (const item of items) {
    const y = item.transform[5];
    if (previousY !== undefined && Math.abs(y - previousY) > Math.max(3, item.height / 2)) {
      lines.push(line.join(" "));
      line = [];
    }
    if (item.str.trim()) line.push(item.str.trim());
    if (item.hasEOL) {
      lines.push(line.join(" "));
      line = [];
      previousY = undefined;
    } else previousY = y;
  }
  return [...lines, line.join(" ")].filter(Boolean).join("\n");
}

function resizeForReading(source: ImageBitmap) {
  const scale = Math.min(1, maxImageSize / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw Error("Image reading is unavailable in this browser.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function startOcr() {
  const { createWorker } = await import("tesseract.js");
  const model = new URL("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?quote-ocr", import.meta.url);
  let rejectStartup: (reason: Error) => void = () => {};
  const failed = new Promise<never>((_, reject) => { rejectStartup = reject; });
  const timer = window.setTimeout(() => rejectStartup(Error("Image reading took too long to start.")), 20_000);
  const initializing = createWorker("eng", 1, {
    workerPath: new URL("tesseract.js/dist/worker.min.js", import.meta.url).href,
    corePath: new URL("tesseract.js-core/tesseract-core-lstm.wasm.js", import.meta.url).href,
    langPath: new URL(".", new URL(model.href, window.location.href)).href,
    workerBlobURL: false,
    errorHandler: error => rejectStartup(new Error(String(error))),
  });
  try { return await Promise.race([initializing, failed]); }
  catch (error) {
    void initializing.then(worker => worker.terminate()).catch(() => undefined);
    throw error;
  } finally { window.clearTimeout(timer); }
}

/** Runs in the planner’s browser. Only code and the language model are fetched. */
export async function readQuoteDocument(file: File) {
  let workerPromise: ReturnType<typeof startOcr> | undefined;
  async function readImage(canvas: HTMLCanvasElement) {
    try {
      workerPromise ??= startOcr();
      return (await (await workerPromise).recognize(canvas)).data.text;
    }
    finally { canvas.width = 0; canvas.height = 0; }
  }

  try {
    if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
      const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
      GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).href;
      const loading = getDocument({ data: await file.arrayBuffer(), enableXfa: false, isOffscreenCanvasSupported: false });
      try {
        const pdf = await loading.promise;
        if (pdf.numPages > maxPages) throw Error(`Use a PDF of up to ${maxPages} pages for automatic reading, or enter the quote details below.`);
        const pages: string[] = [];
        for (let number = 1; number <= pdf.numPages; number++) {
          const page = await pdf.getPage(number);
          const content = await page.getTextContent();
          const text = textLines(content.items.filter((item): item is TextItem => "str" in item));
          if (/\d/.test(text) && text.replace(/\s/g, "").length >= 30) { pages.push(text); continue; }
          const size = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.min(2.5, maxImageSize / Math.max(size.width, size.height)) });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvas, viewport }).promise;
          pages.push(await readImage(canvas));
        }
        return pages.join("\n");
      } finally { await loading.destroy(); }
    }
    if (!/\.(png|jpe?g|webp)$/i.test(file.name) && !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      throw Error("Choose a PDF, PNG, JPEG or WebP to read with Nimi.");
    }
    const source = await createImageBitmap(file);
    try { return await readImage(resizeForReading(source)); }
    finally { source.close(); }
  } finally {
    await workerPromise?.then(worker => worker.terminate()).catch(() => undefined);
  }
}
