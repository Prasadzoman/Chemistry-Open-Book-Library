import { MAX_COVER_SIZE_BYTES, MAX_PDF_SIZE_BYTES } from './constants';

/**
 * Validates that a URL is well-formed and uses HTTPS.
 */
export function validateHttpsUrl(rawUrl) {
  const value = (rawUrl || '').trim();
  if (!value) {
    return { valid: false, error: 'Please enter a valid URL.' };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { valid: false, error: 'Invalid URL format. Include https:// at the start.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only secure HTTPS URLs (https://...) are allowed.' };
  }
  if (!parsed.hostname || !parsed.hostname.includes('.')) {
    return { valid: false, error: 'Please enter a complete domain name (e.g. https://openstax.org/...).' };
  }
  return { valid: true, url: parsed.toString() };
}

/**
 * Validates PDF extension, MIME type, file size (<= 50 MB),
 * AND inspects the first 5 bytes for the "%PDF-" magic signature.
 */
export async function validatePdfFile(file) {
  if (!file) {
    return { valid: false, error: 'No PDF file selected.' };
  }

  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith('.pdf')) {
    return { valid: false, error: 'Only .pdf files are accepted.' };
  }

  if (file.type && file.type !== 'application/pdf') {
    return { valid: false, error: 'Invalid file type. Please select a genuine PDF document.' };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected PDF file is empty.' };
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds the maximum allowed size of 50 MB (selected: ${(
        file.size /
        (1024 * 1024)
      ).toFixed(1)} MB).`,
    };
  }

  try {
    const headerBuffer = await file.slice(0, 5).arrayBuffer();
    const headerText = new TextDecoder('ascii').decode(headerBuffer);
    if (headerText !== '%PDF-') {
      return {
        valid: false,
        error: 'This file does not appear to be a valid PDF document (invalid file signature).',
      };
    }
  } catch {
    // Allow fallback if browser cannot read slice
  }

  return { valid: true };
}

/**
 * Validates optional book cover image (JPG, PNG, or WebP, max 5 MB).
 */
export function validateCoverImageFile(file) {
  if (!file) {
    return { valid: false, error: 'No image file selected.' };
  }
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ['.jpg', '.jpeg', '.png', '.webp'].some((ext) =>
    lowerName.endsWith(ext)
  );
  if (!allowedTypes.includes(file.type) || !hasValidExt) {
    return { valid: false, error: 'Cover image must be a JPG, PNG, or WebP file.' };
  }
  if (file.size > MAX_COVER_SIZE_BYTES) {
    return { valid: false, error: 'Cover image must be 5 MB or smaller.' };
  }
  return { valid: true };
}

/**
 * Converts a name to a URL-safe kebab-case slug.
 */
export function slugify(text) {
  return (text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Generates a collision-resistant unique storage path inside chemistry-books.
 */
export function generateStoragePath(folder, originalFileName) {
  const safeName = (originalFileName || 'file')
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '-')
    .replace(/-+/g, '-');
  const extMatch = safeName.match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : folder === 'pdfs' ? 'pdf' : 'png';
  const baseName = safeName.replace(/\.[^.]+$/, '').slice(0, 40) || 'resource';
  const uniqueId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${folder}/${Date.now()}-${uniqueId}-${baseName}.${ext}`;
}
