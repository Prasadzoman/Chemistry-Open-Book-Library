import { useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, PlusCircle, Save, Trash2, X } from 'lucide-react';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { AVAILABLE_CATEGORY_ICONS } from '../../lib/constants';
import { supabase } from '../../lib/supabase';
import { slugify } from '../../lib/validators';

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  icon: 'FlaskConical',
};

export function Categories() {
  const { toast } = useToast();

  const [categories, setCategories] = useState([]);
  const [bookCounts, setBookCounts] = useState({});
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [catsRes, booksRes] = await Promise.all([
        supabase.from('categories').select('*').order('name', { ascending: true }),
        supabase.from('books').select('category_id'),
      ]);

      if (catsRes.error) throw catsRes.error;
      if (booksRes.error) throw booksRes.error;

      setCategories(catsRes.data || []);
      const counts = {};
      (booksRes.data || []).forEach((b) => {
        counts[b.category_id] = (counts[b.category_id] || 0) + 1;
      });
      setBookCounts(counts);
    } catch (err) {
      toast.error(err.message || 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleNameChange = (value) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }));
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSlugTouched(false);
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      icon: cat.icon || 'FlaskConical',
    });
    setSlugTouched(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const cleanSlug = slugify(form.slug || cleanName);

    if (!cleanName) {
      toast.error('Category name is required.');
      return;
    }
    if (!cleanSlug) {
      toast.error('A valid URL slug is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        slug: cleanSlug,
        description: form.description.trim() || null,
        icon: form.icon || 'FlaskConical',
      };

      if (editingId) {
        const { error } = await supabase
          .from('categories')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
        toast.success(`Category "${cleanName}" updated.`);
      } else {
        const { error } = await supabase.from('categories').insert(payload);
        if (error) throw error;
        toast.success(`Category "${cleanName}" created.`);
      }

      resetForm();
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', categoryToDelete.id);
      if (error) throw error;

      toast.success(`Category "${categoryToDelete.name}" deleted.`);
      if (editingId === categoryToDelete.id) resetForm();
      setCategoryToDelete(null);
      await loadData();
    } catch (err) {
      toast.error(
        err.message?.includes('foreign key') || (bookCounts[categoryToDelete.id] || 0) > 0
          ? 'Cannot delete a category that still contains books. Reassign those books first.'
          : err.message || 'Failed to delete category.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0f2942]">Categories</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage the Chemistry subject disciplines displayed across the public library.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0f2942]">
              {editingId ? 'Edit Category' : 'Add New Category'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Cancel editing"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-700">
                Category Name <span className="text-red-500">*</span>
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Polymer Chemistry"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cat-slug" className="block text-xs font-semibold text-slate-700">
                Slug <span className="text-red-500">*</span>
              </label>
              <input
                id="cat-slug"
                type="text"
                required
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((prev) => ({ ...prev, slug: e.target.value }));
                }}
                placeholder="polymer-chemistry"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cat-desc" className="block text-xs font-semibold text-slate-700">
                Description
              </label>
              <textarea
                id="cat-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Short summary shown on the public subject card..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700">Icon</span>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {AVAILABLE_CATEGORY_ICONS.map((iconName) => {
                  const selected = form.icon === iconName;
                  return (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, icon: iconName }))}
                      title={iconName}
                      className={`flex h-10 items-center justify-center rounded-xl border transition ${
                        selected
                          ? 'border-teal-600 bg-teal-50 text-teal-700 ring-1 ring-teal-500/30'
                          : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <CategoryIcon name={iconName} className="h-4.5 w-4.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : editingId ? (
                <Save className="h-4 w-4" />
              ) : (
                <PlusCircle className="h-4 w-4" />
              )}
              {editingId ? 'Update Category' : 'Add Category'}
            </button>
          </div>
        </form>

        {/* Category List */}
        <div className="xl:col-span-2">
          {loading ? (
            <LoadingSpinner label="Loading categories..." />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="divide-y divide-slate-100">
                {categories.map((cat) => {
                  const count = bookCounts[cat.id] || 0;
                  return (
                    <div
                      key={cat.id}
                      className="flex flex-col gap-3 p-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0f2942] text-teal-300">
                          <CategoryIcon name={cat.icon} className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">{cat.name}</h3>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {count} {count === 1 ? 'book' : 'books'}
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-teal-700">/{cat.slug}</p>
                          {cat.description && (
                            <p className="mt-1 text-xs leading-relaxed text-slate-500">
                              {cat.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800"
                          title="Edit category"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={count > 0}
                          onClick={() => setCategoryToDelete(cat)}
                          title={
                            count > 0
                              ? 'Reassign or delete books in this category first'
                              : 'Delete category'
                          }
                          className="rounded-lg border border-slate-200 p-2 text-red-600 hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(categoryToDelete)}
        title="Delete Category?"
        message={
          categoryToDelete
            ? `Delete "${categoryToDelete.name}" permanently from the database?`
            : ''
        }
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setCategoryToDelete(null)}
      />
    </div>
  );
}
