import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  KeyRound,
  Loader2,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { QrCodeModal } from '../../components/library/QrCodeModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  DEPARTMENT_NAME,
  LIBRARY_NAME,
  STORAGE_BUCKET,
  formatDate,
  getPublicSiteUrlInfo,
} from '../../lib/constants';
import { isSupabaseConfigured, supabaseUrl } from '../../lib/supabase';

export function Settings() {
  const { user, adminRecord, updatePassword } = useAuth();
  const { toast } = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const siteInfo = getPublicSiteUrlInfo();

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 10) {
      toast.error('New password must be at least 10 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Administrator password updated successfully.');
    } catch (err) {
      toast.error(err.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0f2942]">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Account security, permanent QR poster export, and backend configuration status.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Administrator Account Info */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f2942] text-teal-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0f2942]">Administrator Account</h2>
              <p className="text-xs text-slate-500">Verified against public.admin_users</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <Row label="Email" value={user?.email || '—'} mono />
            <Row label="Role" value={adminRecord?.role || 'admin'} />
            <Row label="Provisioned" value={formatDate(adminRecord?.created_at)} />
            <Row label="Department" value={DEPARTMENT_NAME} />
            <Row label="Library" value={LIBRARY_NAME} />
          </dl>
        </section>

        {/* Change Password */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0f2942]">Change Password</h2>
              <p className="text-xs text-slate-500">
                Use a strong unique passphrase (minimum 10 characters).
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="settings-new-pass"
                className="block text-xs font-semibold text-slate-700"
              >
                New Password
              </label>
              <input
                id="settings-new-pass"
                type="password"
                minLength={10}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new strong password"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="settings-confirm-pass"
                className="block text-xs font-semibold text-slate-700"
              >
                Confirm New Password
              </label>
              <input
                id="settings-confirm-pass"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f2942] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </button>
          </form>
        </section>

        {/* System Configuration */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0f2942]">Backend &amp; Security</h2>
              <p className="text-xs text-slate-500">Live Supabase architecture summary</p>
            </div>
          </div>

          <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
            <CheckItem
              text={
                isSupabaseConfigured
                  ? `Connected to ${supabaseUrl}`
                  : 'Supabase URL not configured'
              }
            />
            <CheckItem text={`Private Storage Bucket: ${STORAGE_BUCKET} (50 MB PDF limit)`} />
            <CheckItem text="PostgreSQL RLS enabled on categories, books & admin_users" />
            <CheckItem text="Only public anon key exposed to browser (no service_role key)" />
            <CheckItem text="Public sign-up must remain disabled in Supabase Auth Dashboard" />
          </ul>
        </section>

        {/* Permanent QR Poster */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0f2942]">Permanent QR Code</h2>
                <p className="text-xs text-slate-500">
                  Always stays valid when you add, edit, or delete books.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <p className="font-semibold text-slate-500 uppercase">Target Public URL</p>
              <p className="mt-1 font-mono break-all text-slate-800">
                {siteInfo.isValid
                  ? siteInfo.url
                  : 'Not set to a live HTTPS domain yet (VITE_PUBLIC_SITE_URL)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2942]"
          >
            <QrCode className="h-4 w-4" />
            Open QR Code &amp; A4 Poster
          </button>
        </section>
      </div>

      <QrCodeModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
}

function Row({ label, value, mono = false }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd
        className={`truncate text-right text-xs font-semibold text-slate-800 ${
          mono ? 'font-mono' : ''
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function CheckItem({ text }) {
  return (
    <li className="flex items-start gap-2.5">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
      <span className="leading-snug">{text}</span>
    </li>
  );
}
