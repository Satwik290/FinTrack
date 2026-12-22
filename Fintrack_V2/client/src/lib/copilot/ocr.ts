/** Reads text from an image on this device with free in-browser OCR (Tesseract.js, WASM).
 *  The image never leaves the phone; only the extracted text is sent on. The language data file
 *  is fetched once from a CDN and cached by the browser. */
export async function readText(file: File, onProgress?: (pct: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') onProgress?.(Math.round(m.progress * 100)); },
  });
  try {
    const { data } = await worker.recognize(file);
    return data.text;
  } finally {
    await worker.terminate();
  }
}

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const isImage = (f: File) => /^image\/(png|jpe?g|webp|heic|bmp)$/i.test(f.type);
