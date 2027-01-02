const MAX_HEADER_WIDTH = 1500;
const MAX_HEADER_HEIGHT = 600;
const HEADER_QUALITY_STEPS = [0.82, 0.72, 0.6, 0.45];
const MAX_HEADER_BASE64_LENGTH = 350_000;

/**
 * Validates, resizes, and compresses a wide 3:1 profile header banner into a
 * JPEG data URL sized comfortably inside the backend's 1 MB JSON limit.
 */
export function compressProfileHeaderImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    return Promise.reject(new Error("Please select a valid image file."));
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      const widthScale = MAX_HEADER_WIDTH / Math.max(img.width, 1);
      const heightScale = MAX_HEADER_HEIGHT / Math.max(img.height, 1);
      const scale = Math.min(1, widthScale, heightScale);
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Unable to process image in this browser."));
        return;
      }

      // Fill white background so transparent PNG/WebP images convert cleanly to JPEG.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of HEADER_QUALITY_STEPS) {
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        if (dataUrl.length <= MAX_HEADER_BASE64_LENGTH) {
          resolve(dataUrl);
          return;
        }
      }

      reject(
        new Error(
          "Header image is too large even after compression. Please choose a smaller image.",
        ),
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to read the selected image file."));
    };

    img.src = url;
  });
}
