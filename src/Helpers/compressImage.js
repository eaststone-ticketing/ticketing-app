const DEFAULT_MAX_WIDTH = 1600;
const DEFAULT_QUALITY = 0.72;

function canCompressWithCanvas(file) {
  if (!file?.type?.startsWith("image/")) return false;
  const type = file.type.toLowerCase();
  if (type === "image/heic" || type === "image/heif" || type === "image/svg+xml") {
    return false;
  }
  return true;
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not load image for compression"));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Image compression failed"));
          return;
        }
        resolve(blob);
      },
      type,
      quality
    );
  });
}

/**
 * Downscale/compress raster images via canvas. Skips PDF, HEIC, and non-images.
 * Outputs JPEG for photos (smaller); keeps PNG when source is PNG with transparency needs avoided by converting to jpeg only for jpeg/webp.
 */
export async function compressImageFile(
  file,
  { maxWidth = DEFAULT_MAX_WIDTH, quality = DEFAULT_QUALITY } = {}
) {
  if (!canCompressWithCanvas(file)) return file;

  try {
    const img = await loadImageFromFile(file);
    const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await canvasToBlob(
      canvas,
      outputType,
      outputType === "image/jpeg" ? quality : undefined
    );

    if (blob.size >= file.size && scale === 1) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "upload";
    const ext = outputType === "image/png" ? "png" : "jpg";
    return new File([blob], `${baseName}.${ext}`, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch (err) {
    console.error("Image compression skipped:", err);
    return file;
  }
}
