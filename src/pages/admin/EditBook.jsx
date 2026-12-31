import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BookForm } from '../../components/admin/BookForm';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { supabase } from '../../lib/supabase';

export function EditBook() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const [catRes, bookRes] = await Promise.all([
        supabase.from('categories').select('*').order('name', { ascending: true }),
        supabase.from('books').select('*').eq('id', id).maybeSingle(),
      ]);

      if (!active) return;
      if (catRes.error) {
        setError(catRes.error.message);
      } else if (bookRes.error) {
        setError(bookRes.error.message);
      } else if (!bookRes.data) {
        setError('Book not found. It may have been deleted.');
      } else {
        setCategories(catRes.data || []);
        setBook(bookRes.data);
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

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
          Edit Book
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Update book metadata or safely replace the attached PDF. Old files are deleted only after the update succeeds.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading book details..." />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          {error}
        </div>
      ) : (
        <BookForm mode="edit" initialBook={book} categories={categories} />
      )}
    </div>
  );
}
