/**
 * Re-encode an uploaded image through a canvas before it is stored.
 * Drawing the decoded pixels into a fresh canvas and exporting a new
 * file drops EXIF and all other embedded metadata (GPS, camera serial,
 * timestamps) — only the visible image survives. The original file is
 * never stored. If re-encoding fails, this throws and the caller must
 * refuse the photo rather than keep the original.
 */

const MAX_DIMENSION = 1920;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type PhotoValidation =
  | { ok: true; detectedType: (typeof ALLOWED_PHOTO_TYPES)[number] }
  | { ok: false; error: string };

/**
 * Validate an uploaded photo by size, declared type AND magic bytes.
 * The browser-supplied MIME type alone is not trusted: a renamed file
 * (e.g. a script or another image format labelled image/png) is
 * rejected before any decoding happens.
 */
export async function validatePhotoFile(file: File): Promise<PhotoValidation> {
  if (file.size === 0) {
    return { ok: false, error: 'That file is empty. Please choose a JPEG, PNG, or WebP photo.' };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return {
      ok: false,
      error: 'Image size exceeds the 5MB limit. Please select a smaller photograph.',
    };
  }
  if (!ALLOWED_PHOTO_TYPES.includes(file.type as (typeof ALLOWED_PHOTO_TYPES)[number])) {
    return {
      ok: false,
      error: 'Unsupported file type. Please upload a JPEG, PNG, or WebP photo.',
    };
  }
  const header = new Uint8Array(
    await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(new Error('File could not be read.'));
      reader.readAsArrayBuffer(file.slice(0, 12));
    })
  );
  const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const isPng =
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47 &&
    header[4] === 0x0d &&
    header[5] === 0x0a &&
    header[6] === 0x1a &&
    header[7] === 0x0a;
  const isWebp =
    header[0] === 0x52 && // R
    header[1] === 0x49 && // I
    header[2] === 0x46 && // F
    header[3] === 0x46 && // F
    header[8] === 0x57 && // W
    header[9] === 0x45 && // E
    header[10] === 0x42 && // B
    header[11] === 0x50; // P
  const detectedType = isJpeg
    ? 'image/jpeg'
    : isPng
      ? 'image/png'
      : isWebp
        ? 'image/webp'
        : null;
  if (!detectedType || detectedType !== file.type) {
    return {
      ok: false,
      error:
        'That file does not appear to be a genuine JPEG, PNG, or WebP image, so it was not attached.',
    };
  }
  return { ok: true, detectedType };
}

async function decodeImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      // Respect camera orientation so portrait photos are not stored sideways.
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // Fall through to the <img> decoder.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Image could not be decoded.'));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function stripImageMetadata(file: File): Promise<string> {
  const validation = await validatePhotoFile(file);
  if (!validation.ok) {
    throw new Error(validation.error);
  }
  const source = await decodeImage(file);
  const width = 'naturalWidth' in source ? source.naturalWidth : source.width;
  const height = 'naturalHeight' in source ? source.naturalHeight : source.height;
  if (!width || !height) {
    throw new Error('Image could not be decoded.');
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not available in this browser.');
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ('close' in source) source.close();

  // PNG stays PNG (lossless, may carry transparency); everything else
  // is exported as JPEG. Either way the output is freshly encoded by
  // the canvas and carries no EXIF/metadata from the original file.
  const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  let blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, outputType, 0.85)
  );
  if (!blob) {
    throw new Error('Image could not be re-encoded.');
  }
  // A large PNG re-encode can exceed browser storage quota once stored
  // as a data URL. Fall back to JPEG, then refuse honestly rather than
  // silently losing the report at save time.
  if (blob.size > 3.5 * 1024 * 1024) {
    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.75)
    );
  }
  if (!blob || blob.size > 3.5 * 1024 * 1024) {
    throw new Error(
      'That photo is too large to store safely on this device after processing, so it was not attached. Please try a smaller photo or continue without one.'
    );
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Processed image could not be read.'));
    reader.readAsDataURL(blob);
  });
}
