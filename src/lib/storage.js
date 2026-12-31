import { STORAGE_BUCKET } from './constants';
import { supabase, supabaseAnonKey, supabaseUrl } from './supabase';
import { generateStoragePath } from './validators';

/**
 * Uploads a PDF or cover image directly to Supabase Storage using XMLHttpRequest
 * so the administrator sees accurate real-time upload progress (0% -> 100%).
 * Honors all Supabase Storage RLS policies using the authenticated user's JWT.
 */
export async function uploadFileWithProgress({ file, folder, onProgress }) {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData?.session?.access_token) {
    throw new Error('Your administrator session has expired. Please sign in again.');
  }

  const storagePath = generateStoragePath(folder, file.name);
  const encodedPath = storagePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const uploadUrl = `${supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${encodedPath}`;

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);
    xhr.setRequestHeader('apikey', supabaseAnonKey);
    xhr.setRequestHeader('Authorization', `Bearer ${sessionData.session.access_token}`);
    xhr.setRequestHeader('Content-Type', file.type || (folder === 'pdfs' ? 'application/pdf' : 'application/octet-stream'));
    xhr.setRequestHeader('x-upsert', 'false');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (typeof onProgress === 'function') onProgress(100);
        resolve();
      } else {
        let message = `Upload failed (HTTP ${xhr.status}).`;
        try {
          const parsed = JSON.parse(xhr.responseText);
          if (parsed.message || parsed.error) {
            message = parsed.message || parsed.error;
          }
        } catch {
          // keep fallback message
        }
        reject(new Error(message));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error occurred while uploading the file.'));
    };

    xhr.send(file);
  });

  return {
    path: storagePath,
    fileName: file.name,
    fileSize: file.size,
  };
}

/**
 * Deletes one or more files from the private chemistry-books bucket.
 */
export async function deleteStorageFiles(paths) {
  if (!supabase) return { error: new Error('Supabase is not configured.') };
  const validPaths = (Array.isArray(paths) ? paths : [paths]).filter(Boolean);
  if (validPaths.length === 0) return { error: null };

  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove(validPaths);
  return { error };
}

/**
 * Creates a short-lived signed URL for viewing or downloading a PDF
 * from the private bucket (enforces RLS SELECT policy strictly).
 */
export async function getSignedFileUrl(path, { expiresIn = 300, downloadName } = {}) {
  if (!supabase || !path) return { url: null, error: new Error('Missing file path.') };
  const options = downloadName ? { download: downloadName } : undefined;
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(path, expiresIn, options);

  if (error) return { url: null, error };
  return { url: data?.signedUrl || null, error: null };
}

/**
 * Batch-signs cover image paths in a single request to avoid N+1 calls.
 * Returns a map of { [storagePath]: signedUrl }.
 */
export async function getSignedCoverMap(books) {
  if (!supabase || !Array.isArray(books)) return {};
  const uniquePaths = [
    ...new Set(books.map((b) => b.cover_image_path).filter(Boolean)),
  ];
  if (uniquePaths.length === 0) return {};

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrls(uniquePaths, 3600);

  if (error || !Array.isArray(data)) return {};

  const map = {};
  data.forEach((item) => {
    if (item.path && item.signedUrl && !item.error) {
      map[item.path] = item.signedUrl;
    }
  });
  return map;
}

/**
 * Resolves the displayable cover URL for a book (either signed storage cover
 * or validated external HTTPS cover URL).
 */
export function resolveCoverUrl(book, coverMap = {}) {
  if (book?.cover_image_path && coverMap[book.cover_image_path]) {
    return coverMap[book.cover_image_path];
  }
  if (book?.cover_image_url && book.cover_image_url.startsWith('https://')) {
    return book.cover_image_url;
  }
  return null;
}

/**
 * Triggers a safe browser download for a book PDF using a signed URL.
 */
export async function triggerPdfDownload(book) {
  if (!book?.pdf_storage_path) {
    throw new Error('No PDF file is attached to this book.');
  }
  const safeBase = (book.title || 'chemistry-book')
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
  const downloadName = book.pdf_file_name?.toLowerCase().endsWith('.pdf')
    ? book.pdf_file_name
    : `${safeBase || 'book'}.pdf`;

  const { url, error } = await getSignedFileUrl(book.pdf_storage_path, {
    expiresIn: 300,
    downloadName,
  });

  if (error || !url) {
    throw new Error(error?.message || 'Unable to generate download link for this PDF.');
  }

  const link = document.createElement('a');
  link.href = url;
  link.download = downloadName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Lists files inside a folder of the chemistry-books bucket (admin only).
 */
export async function listBucketFolder(folder = 'pdfs') {
  if (!supabase) return { files: [], error: new Error('Supabase is not configured.') };
  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).list(folder, {
    limit: 500,
    sortBy: { column: 'created_at', order: 'desc' },
  });
  if (error) return { files: [], error };
  const files = (data || [])
    .filter((item) => item.name && item.id)
    .map((item) => ({
      ...item,
      path: `${folder}/${item.name}`,
      size: item.metadata?.size || 0,
      mimeType: item.metadata?.mimetype || 'application/octet-stream',
    }));
  return { files, error: null };
}
