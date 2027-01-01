import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  Filter,
  Lock,
  QrCode,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { BookCard } from '../../components/library/BookCard';
import { BookDetailModal } from '../../components/library/BookDetailModal';
import { QrCodeModal } from '../../components/library/QrCodeModal';
import { useToast } from '../../context/ToastContext';
import {
  COLLEGE_NAME,
  COURSE_LEVELS,
  DEPARTMENT_NAME,
  LIBRARY_MOTTO,
  LIBRARY_NAME,
  LIBRARY_TAGLINE,
  STUDENT_INSTRUCTIONS,
} from '../../lib/constants';
import { getSignedCoverMap, triggerPdfDownload } from '../../lib/storage';
import { recordAndFetchTotalViews } from '../../lib/stats';
import { getSupabaseConfigError, isSupabaseConfigured, supabase } from '../../lib/supabase';

export function LibraryHome() {
  const { toast } = useToast();

  const [categories, setCategories] = useState([]);
  const [books, setBooks] = useState([]);
  const [coverMap, setCoverMap] = useState({});
  const [totalViews, setTotalViews] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [selectedResourceType, setSelectedResourceType] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const [activeBook, setActiveBook] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [qrOpen, setQrOpen] = useState(false);

  const fetchLibraryData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [categoriesRes, booksRes] = await Promise.all([
        supabase.from('categories').select('*').order('name', { ascending: true }),
        supabase
          .from('books')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false }),
      ]);

      if (categoriesRes.error) throw categoriesRes.error;
      if (booksRes.error) throw booksRes.error;

      const loadedCategories = categoriesRes.data || [];
      const loadedBooks = booksRes.data || [];

      setCategories(loadedCategories);
      setBooks(loadedBooks);

      const signedCovers = await getSignedCoverMap(loadedBooks);
      setCoverMap(signedCovers);
    } catch (err) {
      setError(err.message || 'Unable to load books from the library database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLibraryData();
  }, [fetchLibraryData]);

  useEffect(() => {
    let active = true;
    recordAndFetchTotalViews().then((count) => {
      if (active && count !== null) setTotalViews(count);
    });
    return () => {
      active = false;
    };
  }, []);

  const categoryById = useMemo(() => {
    const map = {};
    categories.forEach((cat) => {
      map[cat.id] = cat;
    });
    return map;
  }, [categories]);

  const bookCountsByCategory = useMemo(() => {
    const counts = {};
    books.forEach((book) => {
      counts[book.category_id] = (counts[book.category_id] || 0) + 1;
    });
    return counts;
  }, [books]);

  const stats = useMemo(() => {
    const pdfCount = books.filter((b) => b.resource_type === 'PDF').length;
    const linkCount = books.filter((b) => b.resource_type === 'EXTERNAL_LINK').length;
    return {
      totalBooks: books.length,
      totalCategories: categories.length,
      pdfCount,
      linkCount,
    };
  }, [books, categories]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategoryId !== 'ALL' ||
    selectedLevel !== 'ALL' ||
    selectedResourceType !== 'ALL';

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = books.filter((book) => {
      if (selectedCategoryId !== 'ALL' && book.category_id !== selectedCategoryId) {
        return false;
      }
      if (selectedLevel !== 'ALL' && book.course_level !== selectedLevel) {
        return false;
      }
      if (selectedResourceType !== 'ALL' && book.resource_type !== selectedResourceType) {
        return false;
      }
      if (q) {
        const matchesTitle = book.title?.toLowerCase().includes(q);
        const matchesAuthor = book.author?.toLowerCase().includes(q);
        const matchesCategory = categoryById[book.category_id]?.name
          ?.toLowerCase()
          .includes(q);
        if (!matchesTitle && !matchesAuthor && !matchesCategory) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'author') {
      sorted.sort((a, b) => a.author.localeCompare(b.author));
    } else {
      sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return sorted;
  }, [
    books,
    searchQuery,
    selectedCategoryId,
    selectedLevel,
    selectedResourceType,
    sortBy,
    categoryById,
  ]);

  const groupedBySubject = useMemo(() => {
    const groups = [];
    categories.forEach((cat) => {
      const catBooks = filteredBooks.filter((b) => b.category_id === cat.id);
      if (catBooks.length > 0) {
        groups.push({ category: cat, books: catBooks });
      }
    });
    return groups;
  }, [categories, filteredBooks]);

  const handleDownload = async (book) => {
    setDownloadingId(book.id);
    try {
      await triggerPdfDownload(book);
      toast.success(`Downloading "${book.title}"`);
    } catch (err) {
      toast.error(err.message || 'Could not download PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategoryId('ALL');
    setSelectedLevel('ALL');
    setSelectedResourceType('ALL');
  };

  const configError = getSupabaseConfigError();

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fa]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 lg:px-8">
          <Link to="/" className="min-w-0 flex-1">
            <BrandLogo compact showCollege />
          </Link>

          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="Library QR Code"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 sm:px-3.5 sm:text-sm"
            >
              <QrCode className="h-4 w-4 text-teal-700" />
              <span className="hidden sm:inline">Library QR</span>
            </button>
            <Link
              to="/admin/login"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0f2942] px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-white transition hover:bg-teal-700 sm:px-4 sm:text-sm"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#091a2c] via-[#0f2942] to-[#0f5c64] text-white">
        <div className="bg-molecular-grid absolute inset-0 opacity-90" aria-hidden="true" />
        <div
          className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-400/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-teal-200 sm:px-3.5 sm:text-xs">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              {DEPARTMENT_NAME}
            </span>
            <p className="mt-2.5 text-sm font-semibold tracking-wide text-teal-100/95 sm:mt-3 sm:text-base">
              {COLLEGE_NAME}
            </p>
            <h1 className="mt-2 font-serif text-[1.85rem] leading-[1.15] font-bold tracking-tight text-white sm:text-5xl">
              {LIBRARY_NAME}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200/95 sm:mt-4 sm:text-base">
              {LIBRARY_TAGLINE}
            </p>
          </div>

          {/* Search Bar */}
          <div className="mt-6 max-w-2xl sm:mt-8">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-400 sm:left-4" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, author, or subject..."
                className="w-full rounded-2xl border border-white/20 bg-white py-3.5 pr-11 pl-11 text-base font-medium text-slate-900 shadow-xl shadow-slate-950/20 placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-400/20 focus:outline-none sm:pr-12 sm:pl-12"
                aria-label="Search books by title or author"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Course Level Quick Pills */}
            <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap">
              <span className="mr-0.5 shrink-0 text-xs font-medium text-teal-200/90">Level:</span>
              {['ALL', ...COURSE_LEVELS].map((level) => {
                const active = selectedLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSelectedLevel(level)}
                    className={`min-h-[34px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                      active
                        ? 'bg-teal-400 text-[#091a2c] shadow-sm'
                        : 'bg-white/10 text-white/90 ring-1 ring-white/20 hover:bg-white/20'
                    }`}
                  >
                    {level === 'ALL' ? 'All Levels' : level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Summary Metrics */}
          {isSupabaseConfigured && !loading && !error && (
            <div className="mt-7 grid max-w-3xl grid-cols-2 gap-2.5 sm:mt-10 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
              <HeroStat label="Published Books" value={stats.totalBooks} />
              <HeroStat label="Subject Areas" value={stats.totalCategories} />
              <HeroStat label="PDF Downloads" value={stats.pdfCount} />
              <HeroStat label="External Links" value={stats.linkCount} />
              <HeroStat
                label="Total Viewers"
                value={totalViews !== null ? totalViews.toLocaleString('en-IN') : '—'}
                className="col-span-2 sm:col-span-1"
              />
            </div>
          )}
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {!isSupabaseConfigured ? (
          <div className="rounded-2xl border border-amber-200 bg-white p-8 shadow-sm">
            <div className="flex flex-col items-start gap-4 sm:flex-row">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Connect Supabase to Activate Your Digital Library
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {configError}
                </p>
                <ol className="mt-4 list-inside list-decimal space-y-1.5 text-sm text-slate-700">
                  <li>
                    Copy <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">.env.example</code> to{' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">.env</code>.
                  </li>
                  <li>
                    Run the SQL migration files in{' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">supabase/migrations/</code> inside your Supabase SQL Editor.
                  </li>
                  <li>
                    Add your <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">VITE_SUPABASE_URL</code> and{' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">VITE_SUPABASE_ANON_KEY</code>, then restart the app.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        ) : loading ? (
          <LoadingSpinner label="Loading Chemistry Open Book Digital Library..." />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-center text-lg font-bold text-slate-900">
              {error.includes('schema cache') || error.includes('categories')
                ? 'Database Tables Not Created Yet'
                : 'Could not load library catalog'}
            </h2>
            <p className="mx-auto mt-1.5 max-w-lg text-center text-sm text-slate-600">
              {error}
            </p>
            {(error.includes('schema cache') || error.includes('categories')) && (
              <div className="mx-auto mt-5 max-w-xl rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-xs leading-relaxed text-amber-950">
                <p className="font-bold">How to fix this (takes ~30 seconds):</p>
                <ol className="mt-2 list-inside list-decimal space-y-1.5">
                  <li>
                    Open your Supabase Dashboard &rarr; <strong>SQL Editor</strong> &rarr;{' '}
                    <strong>New Query</strong>.
                  </li>
                  <li>
                    Copy and paste the entire contents of{' '}
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                      supabase/setup_all.sql
                    </code>{' '}
                    and click <strong>Run</strong>.
                  </li>
                  <li>
                    Return here and click <strong>Try Again</strong> below.
                  </li>
                </ol>
              </div>
            )}
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={fetchLibraryData}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Subject Categories Grid */}
            {categories.length > 0 && (
              <section aria-labelledby="subjects-heading">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2
                      id="subjects-heading"
                      className="text-xl font-bold tracking-tight text-[#0f2942]"
                    >
                      Browse by Subject
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500">
                      Select a Chemistry discipline to filter resources.
                    </p>
                  </div>
                  {selectedCategoryId !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId('ALL')}
                      className="text-xs font-semibold text-teal-700 transition hover:text-teal-900"
                    >
                      Show all subjects
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((cat) => {
                    const active = selectedCategoryId === cat.id;
                    const count = bookCountsByCategory[cat.id] || 0;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setSelectedCategoryId(active ? 'ALL' : cat.id)
                        }
                        className={`group flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                          active
                            ? 'border-teal-600 bg-teal-50/70 shadow-sm ring-1 ring-teal-500/20'
                            : 'border-slate-200 bg-white hover:border-teal-300 hover:shadow-sm'
                        }`}
                      >
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                            active
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 text-[#0f2942] group-hover:bg-[#0f2942] group-hover:text-teal-300'
                          }`}
                        >
                          <CategoryIcon name={cat.icon} className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate text-sm font-bold text-slate-900">
                              {cat.name}
                            </h3>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                active
                                  ? 'bg-teal-700 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {count}
                            </span>
                          </div>
                          {cat.description && (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                              {cat.description}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Filter & Sort Toolbar */}
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:mt-10 sm:p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Filters
                  </span>

                  <select
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value)}
                    aria-label="Filter by subject"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 focus:border-teal-500 focus:bg-white sm:w-auto"
                  >
                    <option value="ALL">All Subjects</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  <div className="grid grid-cols-2 gap-2 sm:contents">
                    <select
                      value={selectedLevel}
                      onChange={(e) => setSelectedLevel(e.target.value)}
                      aria-label="Filter by course level"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 focus:border-teal-500 focus:bg-white sm:w-auto"
                    >
                      <option value="ALL">All Levels</option>
                      {COURSE_LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedResourceType}
                      onChange={(e) => setSelectedResourceType(e.target.value)}
                      aria-label="Filter by resource type"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 focus:border-teal-500 focus:bg-white sm:w-auto"
                    >
                      <option value="ALL">All Formats</option>
                      <option value="PDF">PDF Downloads</option>
                      <option value="EXTERNAL_LINK">External Links</option>
                    </select>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 sm:justify-start"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear filters
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0">
                  <p className="text-xs font-medium text-slate-500">
                    Showing{' '}
                    <span className="font-bold text-slate-800">{filteredBooks.length}</span>{' '}
                    {filteredBooks.length === 1 ? 'book' : 'books'}
                  </p>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort books"
                    className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-teal-500 sm:text-sm"
                  >
                    <option value="newest">Recently Added</option>
                    <option value="title">Title (A–Z)</option>
                    <option value="author">Author (A–Z)</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Book Listings */}
            <section className="mt-8" aria-label="Book collection">
              {books.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <BookOpen className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    No published books yet
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                    The Chemistry Department catalog is ready. Books added and published from the administrator dashboard will appear here automatically.
                  </p>
                </div>
              ) : filteredBooks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                    <Filter className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    No matching books found
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Try adjusting your search keywords, subject, or course level filter.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 rounded-xl bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700"
                  >
                    Reset all filters
                  </button>
                </div>
              ) : hasActiveFilters ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      category={categoryById[book.category_id]}
                      coverMap={coverMap}
                      downloadingId={downloadingId}
                      onDownload={handleDownload}
                      onViewDetails={setActiveBook}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-12">
                  {groupedBySubject.map(({ category, books: catBooks }) => (
                    <div key={category.id}>
                      <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f2942] text-teal-300">
                            <CategoryIcon name={category.icon} className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-bold text-[#0f2942] sm:text-lg">
                              {category.name}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {catBooks.length}{' '}
                              {catBooks.length === 1 ? 'resource' : 'resources'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCategoryId(category.id)}
                          className="shrink-0 whitespace-nowrap text-xs font-semibold text-teal-700 hover:text-teal-900"
                        >
                          Filter subject
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {catBooks.map((book) => (
                          <BookCard
                            key={book.id}
                            book={book}
                            category={category}
                            coverMap={coverMap}
                            downloadingId={downloadingId}
                            onDownload={handleDownload}
                            onViewDetails={setActiveBook}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Important Instructions for Students */}
      <section className="mx-auto mt-10 w-full max-w-7xl px-4 sm:mt-12 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 bg-gradient-to-r from-[#0f2942] to-[#0f5c64] px-4 py-3.5 text-white sm:px-6 sm:py-4">
            <h2 className="text-sm font-bold tracking-wide uppercase sm:text-base">
              Important Instructions for Students
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-5 p-4 sm:gap-6 sm:p-6 lg:grid-cols-3 lg:items-center">
            <ul className="space-y-2.5 lg:col-span-2">
              {STUDENT_INSTRUCTIONS.map((instruction) => (
                <li
                  key={instruction}
                  className="flex items-start gap-2.5 text-sm text-slate-700"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <span>{instruction}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-center">
              <p className="text-[11px] font-bold tracking-wider text-teal-700 uppercase">
                Prepared By
              </p>
              <p className="mt-1 text-sm font-bold text-[#0f2942]">{DEPARTMENT_NAME}</p>
              <p className="mt-0.5 text-xs text-slate-600">{COLLEGE_NAME}</p>
              <p className="mt-3 border-t border-teal-200/80 pt-3 text-[11px] font-extrabold tracking-wide text-teal-800">
                {LIBRARY_MOTTO}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <BrandLogo compact />
            <p className="mt-2 max-w-md text-xs font-medium text-slate-700">
              {COLLEGE_NAME}
            </p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              All open-access textbooks and links remain the property of their respective authors and publishers under their stated licences.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-1.5 transition hover:text-teal-700"
            >
              <QrCode className="h-4 w-4" />
              QR Code &amp; Poster
            </button>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 transition hover:text-teal-700"
            >
              <Lock className="h-3.5 w-3.5" />
              Administrator Login
            </Link>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <FileText className="h-3.5 w-3.5" />
              <ExternalLink className="h-3.5 w-3.5" />
              Open Educational Library
            </span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <BookDetailModal
        book={activeBook}
        category={activeBook ? categoryById[activeBook.category_id] : null}
        coverMap={coverMap}
        downloading={Boolean(activeBook && downloadingId === activeBook.id)}
        onDownload={handleDownload}
        onClose={() => setActiveBook(null)}
      />
      <QrCodeModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
}

function HeroStat({ label, value, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-xs sm:px-4 sm:py-3 ${className}`}
    >
      <p className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">{value}</p>
      <p className="mt-0.5 text-[11px] font-medium text-teal-100/90">{label}</p>
    </div>
  );
}
