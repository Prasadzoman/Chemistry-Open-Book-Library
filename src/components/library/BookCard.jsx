import { Download, ExternalLink, FileText, Info, Link2, Loader2 } from 'lucide-react';
import { formatFileSize } from '../../lib/constants';
import { resolveCoverUrl } from '../../lib/storage';
import { CategoryIcon } from '../common/CategoryIcon';

const LEVEL_BADGE_STYLES = {
  'F.Y.B.Sc.': 'bg-sky-50 text-sky-800 border-sky-200',
  'S.Y.B.Sc.': 'bg-teal-50 text-teal-800 border-teal-200',
  'T.Y.B.Sc.': 'bg-amber-50 text-amber-800 border-amber-200',
};

export function BookCard({
  book,
  category,
  coverMap,
  downloadingId,
  onDownload,
  onViewDetails,
}) {
  const coverUrl = resolveCoverUrl(book, coverMap);
  const isPdf = book.resource_type === 'PDF';
  const isDownloading = downloadingId === book.id;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-teal-300/80 hover:shadow-lg hover:shadow-slate-900/5">
      {/* Cover Header */}
      <button
        type="button"
        onClick={() => onViewDetails(book)}
        className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f2942] via-[#15395b] to-[#0f766e] text-left focus:outline-none"
        aria-label={`View details for ${book.title}`}
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={`Cover of ${book.title}`}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="bg-molecular-grid flex h-full w-full flex-col items-center justify-center px-5 text-center">
            <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-teal-300 ring-1 ring-white/20 backdrop-blur-xs">
              <CategoryIcon name={category?.icon} className="h-6 w-6" />
            </div>
            <p className="line-clamp-2 font-serif text-sm font-semibold text-white/95">
              {book.title}
            </p>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm backdrop-blur-sm ${
              isPdf
                ? 'bg-emerald-950/80 text-emerald-200 ring-1 ring-emerald-400/30'
                : 'bg-sky-950/80 text-sky-200 ring-1 ring-sky-400/30'
            }`}
          >
            {isPdf ? <FileText className="h-3 w-3" /> : <Link2 className="h-3 w-3" />}
            {isPdf ? 'PDF' : 'External Link'}
          </span>
        </div>
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {category && (
            <span className="truncate rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {category.name}
            </span>
          )}
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
              LEVEL_BADGE_STYLES[book.course_level] || 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            {book.course_level}
          </span>
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-base font-bold leading-snug text-slate-900 transition group-hover:text-teal-800">
          <button
            type="button"
            onClick={() => onViewDetails(book)}
            className="text-left focus:outline-none"
          >
            {book.title}
          </button>
        </h3>

        <p className="mt-1 line-clamp-1 text-sm font-medium text-slate-600">
          {book.author}
        </p>

        {(book.edition || book.publication_year) && (
          <p className="mt-1 text-xs text-slate-400">
            {[book.edition && `${book.edition} ed.`, book.publication_year]
              .filter(Boolean)
              .join(' • ')}
            {isPdf && book.pdf_file_size ? ` • ${formatFileSize(book.pdf_file_size)}` : ''}
          </p>
        )}

        {book.description && (
          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {book.description}
          </p>
        )}

        {/* Footer Actions */}
        <div className="mt-auto flex items-center gap-2 pt-4">
          {isPdf ? (
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => onDownload(book)}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0d9488] disabled:opacity-60 sm:text-xs"
            >
              {isDownloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {isDownloading ? 'Preparing...' : 'Download PDF'}
            </button>
          ) : (
            <a
              href={book.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0f2942]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open Book
            </a>
          )}

          <button
            type="button"
            onClick={() => onViewDetails(book)}
            className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
            title="View book details"
            aria-label={`View details for ${book.title}`}
          >
            <Info className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
