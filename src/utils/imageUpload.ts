/**
 * Client-side image compression helper using HTML5 Canvas.
 * Resizes uploaded images cleanly so they fit well within Firestore document limits
 * and render instantaneously with zero external CDN latency.
 */
export async function compressImageFileToDataUrl(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {}
): Promise<string> {
  const maxWidth = options.maxWidth ?? 960;
  const maxHeight = options.maxHeight ?? 640;
  const quality = options.quality ?? 0.82;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, or SVG).');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image file must be under 8 MB.');
  }

  // Keep tiny SVGs directly as base64 data URI if under 40KB
  if (file.type === 'image/svg+xml' && file.size <= 40 * 1024) {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read SVG file.'));
      reader.readAsDataURL(file);
    });
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not decode selected image.'));
      image.src = objectUrl;
    });

    const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas rendering is unavailable in this browser.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    // Prefer WebP with JPEG fallback, bounding string length <= 220,000 chars for Firestore safety
    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > 220000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    }
    if (dataUrl.length > 240000) {
      throw new Error('Compressed image is still too large. Please pick a smaller asset.');
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
