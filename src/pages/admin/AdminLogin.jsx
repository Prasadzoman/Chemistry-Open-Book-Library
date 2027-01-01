import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { DEPARTMENT_NAME, LIBRARY_NAME } from '../../lib/constants';
import { isSupabaseConfigured } from '../../lib/supabase';

export function AdminLogin() {
  const { user, isAdmin, loading: authLoading, signInAdmin, requestPasswordReset } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login'); // 'login' | 'forgot'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const redirectPath = location.state?.from?.pathname || '/admin/dashboard';

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      navigate(redirectPath, { replace: true });
    }
  }, [authLoading, user, isAdmin, navigate, redirectPath]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signInAdmin(email, password);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!email.trim()) {
      setError('Please enter your administrator email address.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSuccessMessage(
        'If an administrator account matches that email, a password reset link has been sent.'
      );
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fa] lg:flex-row">
      {/* Branded Left Panel */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#091a2c] via-[#0f2942] to-[#0f5c64] p-12 text-white lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
        <div className="bg-molecular-grid absolute inset-0 opacity-85" aria-hidden="true" />
        <div className="relative">
          <BrandLogo dark />
        </div>

        <div className="relative max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-400/10 px-3 py-1 text-xs font-semibold text-teal-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Protected Administrator Portal
          </div>
          <h1 className="mt-5 font-serif text-4xl font-bold leading-tight">
            Manage the Chemistry Digital Library with Confidence
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-200/90">
            Add open-access textbooks, upload verified PDFs, manage subject categories, and publish updates instantly—backed by Supabase Authentication and PostgreSQL Row Level Security.
          </p>

          <ul className="mt-8 space-y-3 text-xs text-teal-100/90">
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              Database-verified administrator authorization
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              No public registration or self-escalation allowed
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              Private encrypted PDF storage with published-only access
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-slate-400">
          {DEPARTMENT_NAME} &bull; {LIBRARY_NAME}
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-[#0f2942]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Library
            </Link>
          </div>

          <div className="mb-6 lg:hidden">
            <BrandLogo />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0f2942] text-teal-300 shadow-sm">
              <Lock className="h-5 w-5" />
            </div>

            <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              {mode === 'login' ? 'Administrator Sign In' : 'Reset Password'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Authorized Department of Chemistry personnel only.'
                : 'Enter your registered admin email to receive a recovery link.'}
            </p>

            {!isSupabaseConfigured && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Supabase is not configured yet. Set{' '}
                  <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</code>{' '}
                  in your environment first.
                </span>
              </div>
            )}

            {error && (
              <div
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-sm text-teal-900"
                role="status"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <span>{successMessage}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold tracking-wide text-slate-700 uppercase"
                  >
                    Email Address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@college.edu"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-base text-slate-900 transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold tracking-wide text-slate-700 uppercase"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                        setSuccessMessage('');
                      }}
                      className="text-xs font-semibold text-teal-700 transition hover:text-teal-900"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-11 pl-10 text-base text-slate-900 transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isSupabaseConfigured}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Verifying & Signing In...' : 'Sign In to Dashboard'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-xs font-semibold tracking-wide text-slate-700 uppercase"
                  >
                    Administrator Email
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@college.edu"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-base text-slate-900 transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isSupabaseConfigured}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f2942] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setSuccessMessage('');
                  }}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Back to Sign In
                </button>
              </form>
            )}

            <p className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-400">
              Public registration is disabled. Administrator accounts are provisioned exclusively through Supabase Dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
