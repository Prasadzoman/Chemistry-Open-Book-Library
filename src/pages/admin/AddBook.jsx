import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BookForm } from '../../components/admin/BookForm';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { supabase } from '../../lib/supabase';

export function AddBook() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true })
      .then(({ data, error: err }) => {
        if (!active) return;
        if (err) setError(err.message);
        else setCategories(data || []);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/books"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#0f2942]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All Books
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0f2942]">
          Add New Book
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload a verified Chemistry PDF or add a secure external open-access book link.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading subject categories..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          {error}
        </div>
      ) : (
        <BookForm mode="create" categories={categories} />
      )}
    </div>
  );
}
