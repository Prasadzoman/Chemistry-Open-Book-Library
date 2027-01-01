import { COLLEGE_NAME, DEPARTMENT_NAME, LIBRARY_NAME } from '../../lib/constants';

export function BrandLogo({ dark = false, compact = false, showCollege = false, className = '' }) {
  return (
    <div className={`inline-flex max-w-full items-center gap-2 sm:gap-3 ${className}`}>
      <div
        className={`relative flex shrink-0 items-center justify-center rounded-xl ${
          compact
            ? showCollege
              ? 'h-10 w-10 sm:h-12 sm:w-12'
              : 'h-9 w-9'
            : 'h-10 w-10 sm:h-11 sm:w-11'
        } ${dark ? 'bg-white/10 ring-1 ring-teal-300/30' : 'bg-[#0f2942] shadow-sm shadow-slate-900/20'}`}
      >
        <svg
          viewBox="0 0 64 64"
          className={compact ? (showCollege ? 'h-6 w-6 sm:h-7 sm:w-7' : 'h-6 w-6') : 'h-6 w-6 sm:h-7 sm:w-7'}
          fill="none"
          aria-hidden="true"
        >
          <polygon
            points="32,6 54,19 54,45 32,58 10,45 10,19"
            stroke="#2dd4bf"
            strokeWidth="3.5"
            fill="#163a5c"
            fillOpacity="0.6"
          />
          <path
            d="M26 21h12v2.5l-2.5 1.8v6.5l6.5 9a2.4 2.4 0 0 1-1.9 3.8H23.9a2.4 2.4 0 0 1-1.9-3.8l6.5-9v-6.5L26 23.5V21z"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill="#0d9488"
            fillOpacity="0.55"
          />
        </svg>
      </div>
      <div className="min-w-0 leading-tight">
        {showCollege && (
          <p
            className={`line-clamp-2 text-[11px] leading-snug font-extrabold tracking-tight sm:truncate sm:text-base ${
              dark ? 'text-white' : 'text-[#0f2942]'
            }`}
          >
            {COLLEGE_NAME}
          </p>
        )}
        <p
          className={`truncate text-[9px] font-semibold tracking-wider uppercase sm:text-[11px] ${
            dark ? 'text-teal-300' : 'text-teal-700'
          } ${showCollege ? 'mt-0.5' : ''}`}
        >
          {DEPARTMENT_NAME}
        </p>
        <p
          className={`truncate font-bold tracking-tight ${
            compact ? 'text-[11px] sm:text-sm' : 'text-sm sm:text-lg'
          } ${dark ? 'text-white' : 'text-[#0f2942]'}`}
        >
          {LIBRARY_NAME}
        </p>
      </div>
    </div>
  );
}
