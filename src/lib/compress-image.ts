const MAX_BYTES = 100 * 1024; // 100 KB
const MAX_DIMENSION = 500;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Resim okunamadı."));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Sıkıştırma başarısız."));
        else resolve(blob);
      },
      type,
      quality
    );
  });
}

/**
 * If file ≤ 100KB → return original.
 * If larger → canvas compress (max 500px, quality steps) until ≤ 100KB.
 */
export async function compressImageToMax100KB(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Yalnızca resim dosyaları kabul edilir.");
  }

  if (file.size <= MAX_BYTES) {
    return file;
  }

  const img = await loadImage(file);
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas desteklenmiyor.");
  ctx.drawImage(img, 0, 0, width, height);

  const mime = "image/webp";
  let quality = 0.85;
  let blob = await canvasToBlob(canvas, mime, quality);

  // Step down quality until under 100KB
  while (blob.size > MAX_BYTES && quality > 0.35) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, mime, quality);
  }

  // Still too big → shrink dimensions further
  let scale = 0.85;
  while (blob.size > MAX_BYTES && scale > 0.35) {
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    canvas.width = w;
    canvas.height = h;
    ctx.drawImage(img, 0, 0, w, h);
    blob = await canvasToBlob(canvas, mime, Math.max(0.4, quality));
    scale -= 0.1;
  }

  if (blob.size > MAX_BYTES) {
    // Last resort: JPEG at low quality
    blob = await canvasToBlob(canvas, "image/jpeg", 0.4);
  }

  if (blob.size > MAX_BYTES) {
    throw new Error(
      "Logo 100 KB altına indirilemedi. Daha küçük bir resim deneyin."
    );
  }

  const ext = blob.type === "image/jpeg" ? "jpg" : "webp";
  const baseName = file.name.replace(/\.[^.]+$/, "") || "logo";

  return new File([blob], `${baseName}.${ext}`, {
    type: blob.type,
    lastModified: Date.now(),
  });
}

export { MAX_BYTES as LOGO_MAX_BYTES };
