import { useEffect } from 'react';
import {
  Building2,
  Calendar,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2,
  Loader2,
  Scale,
  User,
  X,
} from 'lucide-react';
import { formatDate, formatFileSize } from '../../lib/constants';
import { resolveCoverUrl } from '../../lib/storage';
import { CategoryIcon } from '../common/CategoryIcon';

export function BookDetailModal({
  book,
  category,
  coverMap,
  downloading = false,
  onDownload,
  onClose,
}) {
  useEffect(() => {
    if (!book) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, onClose]);

  if (!book) return null;

  const coverUrl = resolveCoverUrl(book, coverMap);
  const isPdf = book.resource_type === 'PDF';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-up custom-scrollbar relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-sm backdrop-blur transition hover:bg-slate-100 hover:text-slate-900"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Banner Header */}
        <div className="bg-gradient-to-br from-[#0f2942] via-[#15395b] to-[#0f766e] p-5 text-white sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="mx-auto h-32 w-24 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-white/10 shadow-lg sm:mx-0 sm:h-36 sm:w-28">
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={book.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-teal-300">
                  <CategoryIcon name={category?.icon} className="h-10 w-10" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 sm:pr-6">
              <div className="flex flex-wrap items-center gap-2">
                {category && (
                  <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-teal-100">
                    {category.name}
                  </span>
                )}
                <span className="rounded-full bg-teal-400/20 px-3 py-0.5 text-xs font-semibold text-teal-200 ring-1 ring-teal-300/30">
                  {book.course_level}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white">
                  {isPdf ? <FileText className="h-3 w-3" /> : <Link2 className="h-3 w-3" />}
                  {isPdf ? 'PDF Resource' : 'External Link'}
                </span>
              </div>

              <h2
                id="book-detail-title"
                className="mt-3 font-serif text-2xl font-bold leading-tight text-white"
              >
                {book.title}
              </h2>
              <p className="mt-1.5 flex items-center gap-2 text-sm text-slate-200">
                <User className="h-4 w-4 text-teal-300" />
                {book.author}
              </p>
            </div>
          </div>
        </div>

        {/* Metadata Body */}
        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <MetaItem
              icon={Building2}
              label="Publisher"
              value={book.publisher || 'Not specified'}
            />
            <MetaItem
              icon={Calendar}
              label="Edition & Year"
              value={
                [book.edition && `${book.edition} Edition`, book.publication_year]
                  .filter(Boolean)
                  .join(' • ') || 'Not specified'
              }
            />
            <MetaItem
              icon={GraduationCap}
              label="Course Level"
              value={book.course_level}
            />
            <MetaItem
              icon={Scale}
              label="Licence / Copyright"
              value={book.license_information || 'Educational reference'}
            />
          </div>

          {book.description && (
            <div className="mt-6">
              <h3 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                About this Resource
              </h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {book.description}
              </p>
            </div>
          )}

          {isPdf && (book.pdf_file_name || book.pdf_file_size) && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">File:</span>{' '}
              {book.pdf_file_name || 'PDF Document'}
              {book.pdf_file_size ? ` (${formatFileSize(book.pdf_file_size)})` : ''}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-400">
              Added to library on {formatDate(book.created_at)}
            </p>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                Close
              </button>
              {isPdf ? (
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => onDownload(book)}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60 sm:w-auto"
                >
                  {downloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {downloading ? 'Preparing PDF...' : 'Download PDF'}
                </button>
              ) : (
                <a
                  href={book.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2942] sm:w-auto"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open External Book
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetaItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/70">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
          {label}
        </p>
        <p className="mt-0.5 break-words text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}
