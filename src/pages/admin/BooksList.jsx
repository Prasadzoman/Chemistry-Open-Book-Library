import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  FileText,
  Link2,
  Pencil,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { BookPreviewModal } from '../../components/admin/BookPreviewModal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { COURSE_LEVELS, formatDate } from '../../lib/constants';
import { deleteStorageFiles, getSignedCoverMap } from '../../lib/storage';
import { supabase } from '../../lib/supabase';

export function BooksList() {
  const { toast } = useToast();

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coverMap, setCoverMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [previewBook, setPreviewBook] = useState(null);
  const [bookToDelete, setBookToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [booksRes, catsRes] = await Promise.all([
        supabase.from('books').select('*').order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('name', { ascending: true }),
      ]);

      if (booksRes.error) throw booksRes.error;
      if (catsRes.error) throw catsRes.error;

      const list = booksRes.data || [];
      setBooks(list);
      setCategories(catsRes.data || []);

      const signed = await getSignedCoverMap(list);
      setCoverMap(signed);
    } catch (err) {
      setError(err.message || 'Failed to load books.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const categoryById = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [categories]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      if (categoryFilter !== 'ALL' && book.category_id !== categoryFilter) return false;
      if (levelFilter !== 'ALL' && book.course_level !== levelFilter) return false;
      if (statusFilter === 'PUBLISHED' && !book.is_published) return false;
      if (statusFilter === 'DRAFT' && book.is_published) return false;
      if (q) {
        const hitTitle = book.title?.toLowerCase().includes(q);
        const hitAuthor = book.author?.toLowerCase().includes(q);
        if (!hitTitle && !hitAuthor) return false;
      }
      return true;
    });
  }, [books, searchQuery, categoryFilter, levelFilter, statusFilter]);

  const handleTogglePublish = async (book) => {
    setTogglingId(book.id);
    const nextStatus = !book.is_published;
    try {
      const { error: updateErr } = await supabase
        .from('books')
        .update({ is_published: nextStatus })
        .eq('id', book.id);
      if (updateErr) throw updateErr;

      setBooks((prev) =>
        prev.map((b) => (b.id === book.id ? { ...b, is_published: nextStatus } : b))
      );
      toast.success(
        nextStatus
          ? `"${book.title}" is now published on the public library.`
          : `"${book.title}" moved to drafts (hidden from public).`
      );
    } catch (err) {
      toast.error(err.message || 'Failed to update publication status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!bookToDelete) return;
    setDeleting(true);
    try {
      const storagePaths = [
        bookToDelete.pdf_storage_path,
        bookToDelete.cover_image_path,
      ].filter(Boolean);

      // Delete DB record first so public links never break against a missing file if DB fails
      const { error: deleteErr } = await supabase
        .from('books')
        .delete()
        .eq('id', bookToDelete.id);

      if (deleteErr) throw deleteErr;

      if (storagePaths.length > 0) {
        const { error: storageErr } = await deleteStorageFiles(storagePaths);
        if (storageErr) {
          toast.info(
            `Book removed, though a storage file could not be deleted automatically: ${storageErr.message}`
          );
        }
      }

      setBooks((prev) => prev.filter((b) => b.id !== bookToDelete.id));
      toast.success(`"${bookToDelete.title}" has been deleted.`);
      setBookToDelete(null);
    } catch (err) {
      toast.error(err.message || 'Could not delete this book.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f2942]">All Books</h1>
          <p className="mt-1 text-sm text-slate-500">
            Edit, preview, publish/unpublish, or remove books from the digital library.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadBooks}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            to="/admin/books/add"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f2942] px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <PlusCircle className="h-4 w-4" />
            Add New Book
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title or author..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by subject"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Subjects</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            aria-label="Filter by course level"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Levels</option>
            {COURSE_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading books catalog..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-red-600" />
          <p className="mt-2 text-sm text-red-700">{error}</p>
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {books.length === 0 ? 'No books added yet.' : 'No books match your filters.'}
          </p>
          {books.length === 0 && (
            <Link
              to="/admin/books/add"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2942]"
            >
              <PlusCircle className="h-4 w-4" />
              Add Your First Book
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Book Title</th>
                  <th className="px-4 py-3.5">Author</th>
                  <th className="px-4 py-3.5">Subject</th>
                  <th className="px-4 py-3.5">Level</th>
                  <th className="px-4 py-3.5">Resource</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date Added</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBooks.map((book) => {
                  const isPdf = book.resource_type === 'PDF';
                  return (
                    <tr key={book.id} className="transition hover:bg-slate-50/70">
                      <td className="max-w-[240px] px-5 py-3.5">
                        <p className="truncate font-semibold text-slate-900" title={book.title}>
                          {book.title}
                        </p>
                      </td>
                      <td className="max-w-[160px] truncate px-4 py-3.5 text-xs text-slate-600">
                        {book.author}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        {categoryById[book.category_id]?.name || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {book.course_level}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            isPdf
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-sky-50 text-sky-800'
                          }`}
                        >
                          {isPdf ? (
                            <FileText className="h-3 w-3" />
                          ) : (
                            <Link2 className="h-3 w-3" />
                          )}
                          {isPdf ? 'PDF' : 'External Link'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            book.is_published
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                          }`}
                        >
                          {book.is_published ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(book.created_at)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewBook(book)}
                            title="Preview book"
                            aria-label={`Preview ${book.title}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === book.id}
                            onClick={() => handleTogglePublish(book)}
                            title={book.is_published ? 'Unpublish book' : 'Publish book'}
                            aria-label={book.is_published ? 'Unpublish' : 'Publish'}
                            className={`rounded-lg border p-1.5 transition disabled:opacity-50 ${
                              book.is_published
                                ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {book.is_published ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                          <Link
                            to={`/admin/books/${book.id}/edit`}
                            title="Edit book"
                            aria-label={`Edit ${book.title}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setBookToDelete(book)}
                            title="Delete book"
                            aria-label={`Delete ${book.title}`}
                            className="rounded-lg border border-slate-200 p-1.5 text-red-600 transition hover:border-red-300 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-2.5 text-xs text-slate-500">
            Showing {filteredBooks.length} of {books.length} total books
          </div>
        </div>
      )}

      {/* Preview Modal */}
      <BookPreviewModal
        book={previewBook}
        category={previewBook ? categoryById[previewBook.category_id] : null}
        coverMap={coverMap}
        onClose={() => setPreviewBook(null)}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(bookToDelete)}
        title="Delete Book Permanently?"
        message={
          bookToDelete
            ? `Are you sure you want to delete "${bookToDelete.title}"?${
                bookToDelete.pdf_storage_path
                  ? ' Its uploaded PDF file will also be permanently deleted from Supabase Storage.'
                  : ''
              } This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Book"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setBookToDelete(null)}
      />
    </div>
  );
}
