import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  FileEdit,
  FileText,
  Link2,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { COURSE_LEVELS, formatDate } from '../../lib/constants';
import { fetchTotalViews } from '../../lib/stats';
import { listBucketFolder } from '../../lib/storage';
import { supabase } from '../../lib/supabase';

const PIE_COLORS = ['#0f2942', '#0d9488', '#d97706'];

export function Dashboard() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [storagePdfCount, setStoragePdfCount] = useState(0);
  const [totalViews, setTotalViews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [booksRes, catsRes, pdfListRes, viewsCount] = await Promise.all([
        supabase
          .from('books')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('name', { ascending: true }),
        listBucketFolder('pdfs'),
        fetchTotalViews(),
      ]);

      if (booksRes.error) throw booksRes.error;
      if (catsRes.error) throw catsRes.error;

      setBooks(booksRes.data || []);
      setCategories(catsRes.data || []);
      setTotalViews(viewsCount);
      if (!pdfListRes.error) {
        setStoragePdfCount(pdfListRes.files.length);
      } else {
        setStoragePdfCount(
          (booksRes.data || []).filter((b) => b.resource_type === 'PDF').length
        );
      }
    } catch (err) {
      setError(err.message || 'Unable to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const categoryById = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [categories]);

  const stats = useMemo(() => {
    const published = books.filter((b) => b.is_published).length;
    const drafts = books.length - published;
    const pdfBooks = books.filter((b) => b.resource_type === 'PDF').length;
    return {
      total: books.length,
      published,
      drafts,
      pdfFiles: Math.max(storagePdfCount, pdfBooks),
    };
  }, [books, storagePdfCount]);

  const booksBySubject = useMemo(() => {
    return categories.map((cat) => ({
      name: cat.name.replace(' Chemistry', ''),
      fullName: cat.name,
      count: books.filter((b) => b.category_id === cat.id).length,
    }));
  }, [categories, books]);

  const booksByLevel = useMemo(() => {
    return COURSE_LEVELS.map((level) => ({
      name: level,
      value: books.filter((b) => b.course_level === level).length,
    })).filter((d) => d.value > 0);
  }, [books]);

  const recentBooks = useMemo(() => books.slice(0, 6), [books]);

  if (loading) {
    return <LoadingSpinner label="Loading dashboard metrics..." />;
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Dashboard Error</h2>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={fetchDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f2942]">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time snapshot of the Chemistry Open Book Digital Library catalog and storage.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchDashboard}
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

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Total Books"
          value={stats.total}
          sublabel={`${categories.length} subject categories`}
          icon={BookOpen}
          tone="navy"
        />
        <StatCard
          label="Published Books"
          value={stats.published}
          sublabel="Visible to public visitors"
          icon={CheckCircle2}
          tone="teal"
        />
        <StatCard
          label="Draft Books"
          value={stats.drafts}
          sublabel="Protected by RLS policies"
          icon={FileEdit}
          tone="amber"
        />
        <StatCard
          label="Total PDF Files"
          value={stats.pdfFiles}
          sublabel="Stored in chemistry-books"
          icon={FileText}
          tone="sky"
        />
        <StatCard
          label="Total Viewers"
          value={totalViews !== null ? totalViews.toLocaleString('en-IN') : '—'}
          sublabel="Overall website visits"
          icon={Eye}
          tone="teal"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Books by Subject Bar Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0f2942]">Books by Subject</h2>
              <p className="text-xs text-slate-500">
                Distribution across Chemistry disciplines
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={booksBySubject}
                margin={{ top: 8, right: 12, left: -16, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value} books`, 'Count']}
                  labelFormatter={(_label, payload) =>
                    payload?.[0]?.payload?.fullName || _label
                  }
                />
                <Bar dataKey="count" fill="#0d9488" radius={[8, 8, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Course Level Donut Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-[#0f2942]">By Course Level</h2>
          <p className="text-xs text-slate-500">F.Y., S.Y., and T.Y.B.Sc. breakdown</p>

          {booksByLevel.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-400">
              Add books to view distribution chart
            </div>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={booksByLevel}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={4}
                    >
                      {booksByLevel.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-2">
                {booksByLevel.map((item, idx) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      {item.name}
                    </span>
                    <span className="font-bold text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recently Added Books Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#0f2942]">Recently Added Books</h2>
            <p className="text-xs text-slate-500">Latest additions to your catalog</p>
          </div>
          <Link
            to="/admin/books"
            className="text-xs font-semibold text-teal-700 hover:text-teal-900"
          >
            Manage all &rarr;
          </Link>
        </div>

        {recentBooks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-600">
              Your library catalog is currently empty.
            </p>
            <Link
              to="/admin/books/add"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2942]"
            >
              <PlusCircle className="h-4 w-4" />
              Add your first book
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Book Title</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Level</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Date Added</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBooks.map((book) => (
                  <tr key={book.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/admin/books/${book.id}/edit`}
                        className="font-semibold text-slate-900 hover:text-teal-700"
                      >
                        {book.title}
                      </Link>
                      <p className="text-xs text-slate-500">{book.author}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">
                      {categoryById[book.category_id]?.name || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-700">
                      {book.course_level}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {book.resource_type === 'PDF' ? (
                          <FileText className="h-3 w-3" />
                        ) : (
                          <Link2 className="h-3 w-3" />
                        )}
                        {book.resource_type === 'PDF' ? 'PDF' : 'Link'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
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
                    <td className="px-5 py-3.5 text-right text-xs text-slate-500">
                      {formatDate(book.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, sublabel, icon: Icon, tone }) {
  const tones = {
    navy: 'bg-[#0f2942] text-teal-300',
    teal: 'bg-teal-50 text-teal-700',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
          {label}
        </p>
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            tones[tone] || tones.navy
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{sublabel}</p>
    </div>
  );
}
