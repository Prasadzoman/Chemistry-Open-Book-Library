import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { STORAGE_BUCKET, formatDate, formatFileSize } from '../../lib/constants';
import {
  deleteStorageFiles,
  getSignedFileUrl,
  listBucketFolder,
} from '../../lib/storage';
import { supabase } from '../../lib/supabase';

export function UploadedPdfs() {
  const { toast } = useToast();

  const [files, setFiles] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openingPath, setOpeningPath] = useState(null);
  const [orphanToDelete, setOrphanToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [storageRes, booksRes] = await Promise.all([
        listBucketFolder('pdfs'),
        supabase
          .from('books')
          .select('id, title, pdf_storage_path, pdf_file_name, pdf_file_size, is_published'),
      ]);

      if (storageRes.error) throw storageRes.error;
      if (booksRes.error) throw booksRes.error;

      setFiles(storageRes.files || []);
      setBooks(booksRes.data || []);
    } catch (err) {
      setError(err.message || 'Unable to list files in chemistry-books bucket.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const bookByPath = useMemo(() => {
    const map = {};
    books.forEach((b) => {
      if (b.pdf_storage_path) map[b.pdf_storage_path] = b;
    });
    return map;
  }, [books]);

  const totalBytes = useMemo(
    () => files.reduce((sum, f) => sum + (f.size || 0), 0),
    [files]
  );

  const orphanCount = useMemo(
    () => files.filter((f) => !bookByPath[f.path]).length,
    [files, bookByPath]
  );

  const handleOpen = async (file, download = false) => {
    setOpeningPath(file.path);
    try {
      const { url, error: err } = await getSignedFileUrl(file.path, {
        expiresIn: 300,
        downloadName: download ? bookByPath[file.path]?.pdf_file_name || file.name : undefined,
      });
      if (err || !url) throw new Error(err?.message || 'Unable to open PDF.');
      if (download) {
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setOpeningPath(null);
    }
  };

  const handleDeleteOrphan = async () => {
    if (!orphanToDelete) return;
    setDeleting(true);
    try {
      const { error: err } = await deleteStorageFiles(orphanToDelete.path);
      if (err) throw err;
      setFiles((prev) => prev.filter((f) => f.path !== orphanToDelete.path));
      toast.success('Orphaned PDF deleted from storage.');
      setOrphanToDelete(null);
    } catch (err) {
      toast.error(err.message || 'Could not delete file.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f2942]">Uploaded PDFs</h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect files stored in the private{' '}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              {STORAGE_BUCKET}
            </code>{' '}
            Supabase Storage bucket.
          </p>
        </div>
        <button
          type="button"
          onClick={loadFiles}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase">
            <FileText className="h-4 w-4 text-teal-600" />
            Stored PDFs
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{files.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase">
            <HardDrive className="h-4 w-4 text-sky-600" />
            Total Size Used
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatFileSize(totalBytes)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            Unlinked (Orphan) Files
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{orphanCount}</p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Scanning chemistry-books bucket..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          {error}
        </div>
      ) : files.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No PDF files uploaded yet.</p>
          <p className="mt-1 text-xs text-slate-500">
            PDFs uploaded via the Add New Book page will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">File Name / Path</th>
                  <th className="px-4 py-3">Linked Book</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {files.map((file) => {
                  const linkedBook = bookByPath[file.path];
                  const isBusy = openingPath === file.path;
                  return (
                    <tr key={file.path} className="hover:bg-slate-50/70">
                      <td className="max-w-[260px] px-5 py-3.5">
                        <p className="truncate font-semibold text-slate-900">
                          {linkedBook?.pdf_file_name || file.name}
                        </p>
                        <p className="truncate font-mono text-[11px] text-slate-400">
                          {file.path}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {linkedBook ? (
                          <Link
                            to={`/admin/books/${linkedBook.id}/edit`}
                            className="inline-flex items-center gap-1.5 font-semibold text-teal-700 hover:underline"
                          >
                            <span className="max-w-[200px] truncate">{linkedBook.title}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                linkedBook.is_published
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {linkedBook.is_published ? 'Published' : 'Draft'}
                            </span>
                          </Link>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700 ring-1 ring-amber-200">
                            Unlinked file
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatFileSize(file.size)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(file.created_at)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleOpen(file, false)}
                            title="Preview PDF"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ExternalLink className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleOpen(file, true)}
                            title="Download PDF"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          {!linkedBook && (
                            <button
                              type="button"
                              onClick={() => setOrphanToDelete(file)}
                              title="Delete unlinked file"
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(orphanToDelete)}
        title="Delete Unlinked PDF?"
        message={
          orphanToDelete
            ? `This file (${orphanToDelete.name}) is not attached to any book record. Remove it from Supabase Storage to free up space?`
            : ''
        }
        confirmLabel="Delete File"
        loading={deleting}
        onConfirm={handleDeleteOrphan}
        onCancel={() => !deleting && setOrphanToDelete(null)}
      />
    </div>
  );
}
