import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Save,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  COURSE_LEVELS,
  LICENSE_PRESETS,
  RESOURCE_TYPES,
  formatFileSize,
} from '../../lib/constants';
import {
  deleteStorageFiles,
  getSignedCoverMap,
  uploadFileWithProgress,
} from '../../lib/storage';
import { supabase } from '../../lib/supabase';
import {
  validateCoverImageFile,
  validateHttpsUrl,
  validatePdfFile,
} from '../../lib/validators';
import { useToast } from '../../context/ToastContext';

const INITIAL_FORM = {
  title: '',
  author: '',
  edition: '',
  publisher: '',
  publication_year: '',
  category_id: '',
  course_level: COURSE_LEVELS[0],
  description: '',
  cover_image_url: '',
  resource_type: RESOURCE_TYPES.PDF,
  external_url: '',
  license_information: '',
  is_published: true,
};

export function BookForm({ mode = 'create', initialBook = null, categories = [] }) {
  const isEdit = mode === 'edit' && Boolean(initialBook?.id);
  const navigate = useNavigate();
  const { toast } = useToast();

  const pdfInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const [form, setForm] = useState(() => {
    if (isEdit && initialBook) {
      return {
        title: initialBook.title || '',
        author: initialBook.author || '',
        edition: initialBook.edition || '',
        publisher: initialBook.publisher || '',
        publication_year: initialBook.publication_year ? String(initialBook.publication_year) : '',
        category_id: initialBook.category_id || '',
        course_level: initialBook.course_level || COURSE_LEVELS[0],
        description: initialBook.description || '',
        cover_image_url: initialBook.cover_image_url || '',
        resource_type: initialBook.resource_type || RESOURCE_TYPES.PDF,
        external_url: initialBook.external_url || '',
        license_information: initialBook.license_information || '',
        is_published: Boolean(initialBook.is_published),
      };
    }
    return {
      ...INITIAL_FORM,
      category_id: categories[0]?.id || '',
    };
  });

  // PDF state
  const [selectedPdfFile, setSelectedPdfFile] = useState(null);
  const [pdfDragActive, setPdfDragActive] = useState(false);
  const [pdfUploadProgress, setPdfUploadProgress] = useState(0);
  const [pdfStatus, setPdfStatus] = useState(null); // { type: 'success' | 'error', text }
  const [uploadingPdf, setUploadingPdf] = useState(false);

  // Cover state (supports either uploaded file or HTTPS URL)
  const [coverMode, setCoverMode] = useState(
    initialBook?.cover_image_url ? 'url' : 'upload'
  );
  const [selectedCoverFile, setSelectedCoverFile] = useState(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState(initialBook?.cover_image_url || null);
  const [removeExistingCover, setRemoveExistingCover] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Ensure default category once categories load on create mode
  useEffect(() => {
    if (!isEdit && !form.category_id && categories.length > 0) {
      setForm((prev) => ({ ...prev, category_id: categories[0].id }));
    }
  }, [categories, isEdit, form.category_id]);

  // Load existing private cover preview on edit mode
  useEffect(() => {
    let active = true;
    if (isEdit && initialBook?.cover_image_path && !selectedCoverFile && !removeExistingCover) {
      getSignedCoverMap([initialBook]).then((map) => {
        if (active && map[initialBook.cover_image_path]) {
          setCoverPreviewUrl(map[initialBook.cover_image_path]);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [isEdit, initialBook, selectedCoverFile, removeExistingCover]);

  // Revoke object URL on cleanup
  useEffect(() => {
    if (!selectedCoverFile) return undefined;
    const objectUrl = URL.createObjectURL(selectedCoverFile);
    setCoverPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedCoverFile]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormError('');
  };

  const handlePdfSelection = async (file) => {
    setPdfStatus(null);
    setPdfUploadProgress(0);
    if (!file) return;

    const check = await validatePdfFile(file);
    if (!check.valid) {
      setSelectedPdfFile(null);
      setPdfStatus({ type: 'error', text: check.error });
      return;
    }

    setSelectedPdfFile(file);
    setPdfStatus({
      type: 'success',
      text: `Ready to upload: ${file.name} (${formatFileSize(file.size)})`,
    });
  };

  const handleDropPdf = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setPdfDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handlePdfSelection(file);
  };

  const handleCoverFileSelect = (file) => {
    if (!file) return;
    const check = validateCoverImageFile(file);
    if (!check.valid) {
      toast.error(check.error);
      return;
    }
    setRemoveExistingCover(false);
    setSelectedCoverFile(file);
    updateField('cover_image_url', '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    // Basic metadata validation
    if (!form.title.trim()) {
      setFormError('Book title is required.');
      return;
    }
    if (!form.author.trim()) {
      setFormError('Author name is required.');
      return;
    }
    if (!form.category_id) {
      setFormError('Please select a subject category.');
      return;
    }

    let parsedYear = null;
    if (form.publication_year.trim()) {
      const y = Number(form.publication_year.trim());
      if (!Number.isInteger(y) || y < 1800 || y > 2100) {
        setFormError('Publication year must be a valid 4-digit year (1800–2100).');
        return;
      }
      parsedYear = y;
    }

    // Mutually exclusive resource validation
    const isPdfMode = form.resource_type === RESOURCE_TYPES.PDF;
    let validatedExternalUrl = null;

    if (isPdfMode) {
      const hasExistingPdf = Boolean(isEdit && initialBook?.pdf_storage_path);
      if (!selectedPdfFile && !hasExistingPdf) {
        setFormError('Please select a PDF file to upload, or switch to External Book Link.');
        return;
      }
    } else {
      const urlCheck = validateHttpsUrl(form.external_url);
      if (!urlCheck.valid) {
        setFormError(urlCheck.error);
        return;
      }
      validatedExternalUrl = urlCheck.url;
    }

    // Optional cover URL validation
    let validatedCoverUrl = null;
    if (coverMode === 'url' && form.cover_image_url.trim()) {
      const coverUrlCheck = validateHttpsUrl(form.cover_image_url);
      if (!coverUrlCheck.valid) {
        setFormError(`Cover image URL error: ${coverUrlCheck.error}`);
        return;
      }
      validatedCoverUrl = coverUrlCheck.url;
    }

    setSubmitting(true);
    const newlyUploadedPaths = [];

    try {
      // 1. Handle PDF upload (only if a new file was selected)
      let pdfStoragePath = isEdit ? initialBook.pdf_storage_path : null;
      let pdfFileName = isEdit ? initialBook.pdf_file_name : null;
      let pdfFileSize = isEdit ? initialBook.pdf_file_size : null;

      if (isPdfMode && selectedPdfFile) {
        setUploadingPdf(true);
        setPdfUploadProgress(2);
        setPdfStatus(null);
        try {
          const uploaded = await uploadFileWithProgress({
            file: selectedPdfFile,
            folder: 'pdfs',
            onProgress: (pct) => setPdfUploadProgress(pct),
          });
          pdfStoragePath = uploaded.path;
          pdfFileName = uploaded.fileName;
          pdfFileSize = uploaded.fileSize;
          newlyUploadedPaths.push(uploaded.path);
          setPdfStatus({
            type: 'success',
            text: `PDF uploaded successfully: ${uploaded.fileName}`,
          });
        } catch (uploadErr) {
          setPdfStatus({
            type: 'error',
            text: uploadErr.message || 'PDF upload failed.',
          });
          throw uploadErr;
        } finally {
          setUploadingPdf(false);
        }
      }

      if (!isPdfMode) {
        pdfStoragePath = null;
        pdfFileName = null;
        pdfFileSize = null;
      }

      // 2. Handle optional cover image upload
      let coverImagePath = isEdit && !removeExistingCover ? initialBook.cover_image_path : null;
      let coverImageUrl = coverMode === 'url' ? validatedCoverUrl : null;

      if (coverMode === 'upload' && selectedCoverFile) {
        const uploadedCover = await uploadFileWithProgress({
          file: selectedCoverFile,
          folder: 'covers',
        });
        coverImagePath = uploadedCover.path;
        coverImageUrl = null;
        newlyUploadedPaths.push(uploadedCover.path);
      } else if (coverMode === 'url') {
        coverImagePath = null;
      } else if (removeExistingCover) {
        coverImagePath = null;
        coverImageUrl = null;
      }

      const payload = {
        title: form.title.trim(),
        author: form.author.trim(),
        edition: form.edition.trim() || null,
        publisher: form.publisher.trim() || null,
        publication_year: parsedYear,
        category_id: form.category_id,
        course_level: form.course_level,
        description: form.description.trim() || null,
        cover_image_url: coverImageUrl,
        cover_image_path: coverImagePath,
        resource_type: form.resource_type,
        pdf_storage_path: pdfStoragePath,
        pdf_file_name: pdfFileName,
        pdf_file_size: pdfFileSize,
        external_url: validatedExternalUrl,
        license_information: form.license_information.trim() || null,
        is_published: Boolean(form.is_published),
      };

      // 3. Persist database record FIRST (so old files are NEVER deleted prematurely)
      if (isEdit) {
        const { error: updateError } = await supabase
          .from('books')
          .update(payload)
          .eq('id', initialBook.id);

        if (updateError) throw updateError;

        // 4. Only after DB update succeeds, remove replaced/obsolete old files
        const filesToRemove = [];
        if (
          initialBook.pdf_storage_path &&
          initialBook.pdf_storage_path !== payload.pdf_storage_path
        ) {
          filesToRemove.push(initialBook.pdf_storage_path);
        }
        if (
          initialBook.cover_image_path &&
          initialBook.cover_image_path !== payload.cover_image_path
        ) {
          filesToRemove.push(initialBook.cover_image_path);
        }
        if (filesToRemove.length > 0) {
          await deleteStorageFiles(filesToRemove);
        }

        toast.success(`"${payload.title}" updated successfully.`);
      } else {
        const { error: insertError } = await supabase.from('books').insert(payload);
        if (insertError) throw insertError;
        toast.success(`"${payload.title}" added to the library.`);
      }

      navigate('/admin/books');
    } catch (err) {
      // Roll back newly uploaded files if database save failed
      if (newlyUploadedPaths.length > 0) {
        await deleteStorageFiles(newlyUploadedPaths);
      }
      setFormError(err.message || 'Could not save the book. Please review your inputs.');
      toast.error(err.message || 'Failed to save book.');
    } finally {
      setSubmitting(false);
    }
  };

  const isPdfSelected = form.resource_type === RESOURCE_TYPES.PDF;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {formError && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <p className="font-medium">{formError}</p>
        </div>
      )}

      {/* Section 1: Core Book Metadata */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-[#0f2942]">Book Information</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Bibliographic metadata displayed to students in the public catalog.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="book-title" className="block text-xs font-semibold text-slate-700">
              Book Title <span className="text-red-500">*</span>
            </label>
            <input
              id="book-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g. Organic Chemistry — Principles & Mechanisms"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-author" className="block text-xs font-semibold text-slate-700">
              Author(s) <span className="text-red-500">*</span>
            </label>
            <input
              id="book-author"
              type="text"
              required
              value={form.author}
              onChange={(e) => updateField('author', e.target.value)}
              placeholder="e.g. John McMurry"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-edition" className="block text-xs font-semibold text-slate-700">
              Edition
            </label>
            <input
              id="book-edition"
              type="text"
              value={form.edition}
              onChange={(e) => updateField('edition', e.target.value)}
              placeholder="e.g. 10th"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-publisher" className="block text-xs font-semibold text-slate-700">
              Publisher
            </label>
            <input
              id="book-publisher"
              type="text"
              value={form.publisher}
              onChange={(e) => updateField('publisher', e.target.value)}
              placeholder="e.g. OpenStax / LibreTexts"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-year" className="block text-xs font-semibold text-slate-700">
              Publication Year
            </label>
            <input
              id="book-year"
              type="number"
              min="1800"
              max="2100"
              value={form.publication_year}
              onChange={(e) => updateField('publication_year', e.target.value)}
              placeholder="e.g. 2024"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="book-category" className="block text-xs font-semibold text-slate-700">
              Subject Category <span className="text-red-500">*</span>
            </label>
            <select
              id="book-category"
              required
              value={form.category_id}
              onChange={(e) => updateField('category_id', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            >
              {categories.length === 0 ? (
                <option value="">No categories available</option>
              ) : (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="book-level" className="block text-xs font-semibold text-slate-700">
              Course Level <span className="text-red-500">*</span>
            </label>
            <select
              id="book-level"
              required
              value={form.course_level}
              onChange={(e) => updateField('course_level', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            >
              {COURSE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="book-description" className="block text-xs font-semibold text-slate-700">
              Description / Summary
            </label>
            <textarea
              id="book-description"
              rows={4}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Briefly describe the chapters, syllabus coverage, or key learning outcomes..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="book-license" className="block text-xs font-semibold text-slate-700">
              Copyright / Licence Information
            </label>
            <input
              id="book-license"
              type="text"
              list="license-presets"
              value={form.license_information}
              onChange={(e) => updateField('license_information', e.target.value)}
              placeholder="e.g. CC BY 4.0 or OpenStax License"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
            <datalist id="license-presets">
              {LICENSE_PRESETS.map((preset) => (
                <option key={preset} value={preset} />
              ))}
            </datalist>
          </div>
        </div>
      </section>

      {/* Section 2: Resource Type (Mutually Exclusive) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-[#0f2942]">Book Resource Source</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Choose exactly one option: either upload a PDF file or link to an external HTTPS resource.
        </p>

        {/* Mutually Exclusive Selector Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => updateField('resource_type', RESOURCE_TYPES.PDF)}
            className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${
              isPdfSelected
                ? 'border-teal-600 bg-teal-50/60'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isPdfSelected ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Option 1: Upload PDF</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Store directly in Supabase Storage (max 50 MB).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => updateField('resource_type', RESOURCE_TYPES.EXTERNAL_LINK)}
            className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${
              !isPdfSelected
                ? 'border-teal-600 bg-teal-50/60'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                !isPdfSelected ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Option 2: External Book Link</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Secure HTTPS link (e.g. OpenStax, LibreTexts, publisher).
              </p>
            </div>
          </button>
        </div>

        {/* Conditional Resource Input */}
        {isPdfSelected ? (
          <div className="mt-5 space-y-4">
            {isEdit && initialBook?.pdf_storage_path && !selectedPdfFile && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5 text-emerald-900">
                  <FileText className="h-4 w-4 text-emerald-700" />
                  <div>
                    <p className="font-semibold">
                      Current PDF: {initialBook.pdf_file_name || 'Attached PDF'}
                    </p>
                    <p className="text-emerald-700">
                      {initialBook.pdf_file_size
                        ? formatFileSize(initialBook.pdf_file_size)
                        : 'Stored in chemistry-books bucket'}
                      {' • '}
                      Upload a new file below only if you want to replace it.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Drag-and-Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setPdfDragActive(true);
              }}
              onDragLeave={() => setPdfDragActive(false)}
              onDrop={handleDropPdf}
              onClick={() => pdfInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') pdfInputRef.current?.click();
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                pdfDragActive
                  ? 'border-teal-600 bg-teal-50'
                  : 'border-slate-300 bg-slate-50/70 hover:border-teal-500 hover:bg-teal-50/30'
              }`}
            >
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => handlePdfSelection(e.target.files?.[0])}
              />
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-teal-700 shadow-sm ring-1 ring-slate-200">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-800">
                {selectedPdfFile
                  ? selectedPdfFile.name
                  : isEdit && initialBook?.pdf_storage_path
                  ? 'Drop a replacement PDF here, or click to browse'
                  : 'Drag & drop a PDF file here, or click to browse'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                PDF documents only (.pdf) &bull; Maximum file size: 50 MB
              </p>
            </div>

            {selectedPdfFile && !uploadingPdf && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPdfFile(null);
                    setPdfStatus(null);
                    setPdfUploadProgress(0);
                    if (pdfInputRef.current) pdfInputRef.current.value = '';
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear selected PDF
                </button>
              </div>
            )}

            {/* Upload Progress Bar */}
            {(uploadingPdf || pdfUploadProgress > 0) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>{uploadingPdf ? 'Uploading PDF to secure storage...' : 'Upload complete'}</span>
                  <span>{pdfUploadProgress}%</span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0f2942] to-teal-500 transition-all duration-200"
                    style={{ width: `${pdfUploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Status Message */}
            {pdfStatus && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs font-medium ${
                  pdfStatus.type === 'success'
                    ? 'border-teal-200 bg-teal-50 text-teal-900'
                    : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {pdfStatus.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                )}
                <span>{pdfStatus.text}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5">
            <label
              htmlFor="book-external-url"
              className="block text-xs font-semibold text-slate-700"
            >
              External HTTPS URL <span className="text-red-500">*</span>
            </label>
            <input
              id="book-external-url"
              type="url"
              value={form.external_url}
              onChange={(e) => updateField('external_url', e.target.value)}
              placeholder="https://openstax.org/details/books/chemistry-2e"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Only secure <code className="font-mono">https://</code> URLs are accepted. Students will see an &ldquo;Open Book&rdquo; button.
            </p>
          </div>
        )}
      </section>

      {/* Section 3: Optional Book Cover & Publication Status */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0f2942]">
                Book Cover Image <span className="text-xs font-normal text-slate-400">(optional)</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Upload a JPG/PNG/WebP (max 5 MB) or paste an HTTPS URL.
              </p>
            </div>
          </div>

          <div className="mt-4 inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setCoverMode('upload')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                coverMode === 'upload'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Upload Image
            </button>
            <button
              type="button"
              onClick={() => setCoverMode('url')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                coverMode === 'url'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Image URL
            </button>
          </div>

          {coverMode === 'upload' ? (
            <div className="mt-4 flex items-center gap-4">
              <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                {coverPreviewUrl && !removeExistingCover ? (
                  <img
                    src={coverPreviewUrl}
                    alt="Cover preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleCoverFileSelect(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Choose Cover Image
                </button>
                {(selectedCoverFile || (coverPreviewUrl && !removeExistingCover)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCoverFile(null);
                      setCoverPreviewUrl(null);
                      setRemoveExistingCover(true);
                      if (coverInputRef.current) coverInputRef.current.value = '';
                    }}
                    className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <input
                type="url"
                value={form.cover_image_url}
                onChange={(e) => {
                  updateField('cover_image_url', e.target.value);
                  setSelectedCoverFile(null);
                  setCoverPreviewUrl(e.target.value.startsWith('https://') ? e.target.value : null);
                }}
                placeholder="https://example.com/cover.jpg"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Publication Status */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div>
            <h2 className="text-base font-bold text-[#0f2942]">Publication Status</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Control whether this resource is immediately visible on the public library.
            </p>

            <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {form.is_published ? 'Published (Visible to Public)' : 'Draft (Admin Only)'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {form.is_published
                    ? 'Students can search, view, and download this book immediately.'
                    : 'Hidden by PostgreSQL RLS policies until you publish it.'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => updateField('is_published', e.target.checked)}
                className="h-5 w-5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => navigate('/admin/books')}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {submitting
                ? uploadingPdf
                  ? `Uploading (${pdfUploadProgress}%)...`
                  : 'Saving...'
                : isEdit
                ? 'Save Changes'
                : 'Add Book to Library'}
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}
