import { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Loader2,
  X,
} from 'lucide-react';
import { formatDate, formatFileSize } from '../../lib/constants';
import { getSignedFileUrl, resolveCoverUrl, triggerPdfDownload } from '../../lib/storage';
import { useToast } from '../../context/ToastContext';
import { CategoryIcon } from '../common/CategoryIcon';

export function BookPreviewModal({ book, category, coverMap, onClose }) {
  const { toast } = useToast();
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!book) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, onClose]);

  if (!book) return null;

  const isPdf = book.resource_type === 'PDF';
  const coverUrl = resolveCoverUrl(book, coverMap);

  const handleOpenPdfPreview = async () => {
    setOpening(true);
    try {
      const { url, error } = await getSignedFileUrl(book.pdf_storage_path, {
        expiresIn: 300,
      });
      if (error || !url) throw new Error(error?.message || 'Unable to preview PDF.');
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setOpening(false);
    }
  };

  const handleDownload = async () => {
    setOpening(true);
    try {
      await triggerPdfDownload(book);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setOpening(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="animate-fade-up custom-scrollbar max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                book.is_published
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
              }`}
            >
              {book.is_published ? 'Published' : 'Draft (Hidden from Public)'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {isPdf ? <FileText className="h-3 w-3" /> : <Link2 className="h-3 w-3" />}
              {isPdf ? 'PDF' : 'External Link'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex gap-4">
          <div className="h-32 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#0f2942] to-[#0f766e]">
            {coverUrl ? (
              <img src={coverUrl} alt={book.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-teal-300">
                <CategoryIcon name={category?.icon} className="h-8 w-8" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900">{book.title}</h3>
            <p className="text-sm font-medium text-slate-600">{book.author}</p>
            <p className="mt-1.5 text-xs text-slate-500">
              {category?.name || 'Uncategorized'} &bull; {book.course_level}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {[book.edition && `${book.edition} ed.`, book.publisher, book.publication_year]
                .filter(Boolean)
                .join(' • ') || 'No edition metadata'}
            </p>
          </div>
        </div>

        {book.description && (
          <p className="mt-4 whitespace-pre-line rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            {book.description}
          </p>
        )}

        <dl className="mt-4 space-y-2 text-xs">
          <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
            <dt className="font-semibold text-slate-500">Licence / Copyright</dt>
            <dd className="text-right text-slate-800">{book.license_information || '—'}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
            <dt className="font-semibold text-slate-500">Added / Updated</dt>
            <dd className="text-right text-slate-800">
              {formatDate(book.created_at)} / {formatDate(book.updated_at)}
            </dd>
          </div>
          {isPdf ? (
            <div className="flex justify-between gap-4 pb-1">
              <dt className="font-semibold text-slate-500">Storage File</dt>
              <dd className="max-w-[65%] truncate font-mono text-slate-700">
                {book.pdf_file_name || book.pdf_storage_path}
                {book.pdf_file_size ? ` (${formatFileSize(book.pdf_file_size)})` : ''}
              </dd>
            </div>
          ) : (
            <div className="flex justify-between gap-4 pb-1">
              <dt className="font-semibold text-slate-500">External URL</dt>
              <dd className="max-w-[65%] truncate font-mono text-teal-700">
                {book.external_url}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4">
          {isPdf ? (
            <>
              <button
                type="button"
                disabled={opening}
                onClick={handleOpenPdfPreview}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {opening ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                Open PDF
              </button>
              <button
                type="button"
                disabled={opening}
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </button>
            </>
          ) : (
            <a
              href={book.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2942]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open External Link
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
