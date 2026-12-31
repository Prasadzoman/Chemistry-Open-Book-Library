export const STORAGE_BUCKET = 'chemistry-books';
export const MAX_PDF_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const COURSE_LEVELS = ['F.Y.B.Sc.', 'S.Y.B.Sc.', 'T.Y.B.Sc.'];

export const RESOURCE_TYPES = {
  PDF: 'PDF',
  EXTERNAL_LINK: 'EXTERNAL_LINK',
};

export const AVAILABLE_CATEGORY_ICONS = [
  'Hexagon',
  'Atom',
  'Flame',
  'Beaker',
  'Waves',
  'TestTube2',
  'Leaf',
  'Microscope',
  'Factory',
  'FlaskConical',
  'BookOpen',
  'GraduationCap',
  'Sparkles',
  'Layers',
  'Dna',
];

export const LICENSE_PRESETS = [
  'CC BY 4.0',
  'CC BY-SA 4.0',
  'CC BY-NC 4.0',
  'CC BY-NC-SA 4.0',
  'Public Domain (CC0)',
  'OpenStax License',
  'Institutional Educational Use Only',
];

export const COLLEGE_NAME = "M.V.P. Samaj's Arts, Commerce and Science College, Dindori";
export const DEPARTMENT_NAME = 'Department of Chemistry';
export const LIBRARY_NAME = 'Chemistry Open Book Digital Library';
export const LIBRARY_TAGLINE =
  'Free Chemistry Books, Reference Books and Study Materials for B.Sc. Students. All resources are freely accessible for educational purposes — PDF download availability depends on the individual book.';
export const LIBRARY_MOTTO = 'ONE QR CODE – ALL CHEMISTRY BOOKS – FREE DIGITAL LEARNING';
export const STUDENT_INSTRUCTIONS = [
  'All students are encouraged to use these free Chemistry learning resources.',
  'Download and read books from authorized open-access sources.',
  'Use these resources for assignments, seminars, practicals, projects and examination preparation.',
  'Follow the prescribed Savitribai Phule Pune University syllabus.',
  'Respect copyright and individual book licensing conditions.',
];

/**
 * Returns true if hostname refers to a local dev machine.
 */
export function isLocalhostUrl(urlString) {
  try {
    const parsed = new URL(urlString);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host.endsWith('.local')
    );
  } catch {
    return false;
  }
}

/**
 * Resolves the permanent public homepage URL for the QR code.
 * Never returns a localhost URL so printed posters remain permanently valid.
 */
export function getPublicSiteUrlInfo() {
  const envUrl = (import.meta.env.VITE_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');

  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' && !isLocalhostUrl(envUrl)) {
        return { url: envUrl, isConfigured: true, isValid: true, isLocalhost: false };
      }
      if (isLocalhostUrl(envUrl)) {
        return { url: null, isConfigured: true, isValid: false, isLocalhost: true };
      }
      return { url: null, isConfigured: true, isValid: false, isLocalhost: false };
    } catch {
      return { url: null, isConfigured: true, isValid: false, isLocalhost: false };
    }
  }

  // Fallback to current deployed origin ONLY if it is not localhost
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin.replace(/\/+$/, '');
    if (!isLocalhostUrl(origin) && origin.startsWith('https://')) {
      return { url: origin, isConfigured: false, isValid: true, isLocalhost: false };
    }
  }

  return { url: null, isConfigured: false, isValid: false, isLocalhost: true };
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(dateString));
  } catch {
    return '—';
  }
}
