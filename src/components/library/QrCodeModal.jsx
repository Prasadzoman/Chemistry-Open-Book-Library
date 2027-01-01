import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Printer,
  QrCode,
  X,
} from 'lucide-react';
import {
  COLLEGE_NAME,
  DEPARTMENT_NAME,
  LIBRARY_MOTTO,
  LIBRARY_NAME,
  getPublicSiteUrlInfo,
} from '../../lib/constants';

export function QrCodeModal({ open, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const siteInfo = getPublicSiteUrlInfo();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !siteInfo.url) {
      setQrDataUrl('');
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(siteInfo.url, {
      width: 1024,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0f2942',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [open, siteInfo.url]);

  if (!open) return null;

  const handleCopyUrl = async () => {
    if (!siteInfo.url) return;
    try {
      await navigator.clipboard.writeText(siteInfo.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard fallback ignored
    }
  };

  /**
   * Generates a crisp high-resolution branded PNG (1200 x 1460) for posters,
   * brochures, slides, or lab notice boards.
   */
  const handleDownloadPng = async () => {
    if (!siteInfo.url || !qrDataUrl) return;
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 1480;
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Header Navy Band
      ctx.fillStyle = '#0f2942';
      ctx.fillRect(0, 0, canvas.width, 250);

      // Teal Accent Bar
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(0, 250, canvas.width, 14);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#5eead4';
      ctx.font = 'bold 26px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(DEPARTMENT_NAME.toUpperCase(), 600, 74);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(COLLEGE_NAME, 600, 114);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 46px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(LIBRARY_NAME, 600, 190, 1080);

      // QR Frame
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.strokeRect(180, 340, 840, 840);

      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = qrDataUrl;
      });
      ctx.drawImage(img, 200, 360, 800, 800);

      // Caption
      ctx.fillStyle = '#0f2942';
      ctx.font = 'bold 28px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(LIBRARY_MOTTO, 600, 1265);

      ctx.fillStyle = '#475569';
      ctx.font = '500 24px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('F.Y.B.Sc.  •  S.Y.B.Sc.  •  T.Y.B.Sc.  •  SPPU Syllabus', 600, 1320);

      ctx.fillStyle = '#0f766e';
      ctx.font = '500 26px "JetBrains Mono", monospace';
      ctx.fillText(siteInfo.url, 600, 1388);

      const link = document.createElement('a');
      link.download = 'chemistry-open-book-library-qr.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintPoster = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-up custom-scrollbar relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 id="qr-modal-title" className="text-xl font-bold text-slate-900">
                Permanent Library QR Code
              </h2>
              <p className="text-sm text-slate-500">
                Always links to the updated library homepage when new books are added.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close QR modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!siteInfo.isValid ? (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">
                  Permanent Public HTTPS URL Required (Localhost Blocked)
                </p>
                <p className="mt-1 leading-relaxed text-amber-800">
                  To protect printed posters from breaking, QR codes are never generated for{' '}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                    localhost
                  </code>
                  . Set{' '}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                    VITE_PUBLIC_SITE_URL
                  </code>{' '}
                  to your live HTTPS deployment URL (for example, your Vercel URL) in{' '}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                    .env
                  </code>{' '}
                  and rebuild.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Printable A4 Poster Preview */}
            <div
              id="qr-a4-poster"
              className="mx-auto mt-6 max-w-md rounded-2xl border-2 border-slate-200 bg-white text-center shadow-sm"
            >
              <div className="rounded-t-[14px] bg-[#0f2942] px-6 py-6 text-white">
                <p className="text-xs font-bold tracking-[0.2em] text-teal-300 uppercase">
                  {DEPARTMENT_NAME}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-200">
                  {COLLEGE_NAME}
                </p>
                <h3 className="mt-2 font-serif text-2xl font-bold leading-tight">
                  {LIBRARY_NAME}
                </h3>
                <p className="mt-1 text-xs text-slate-300">
                  F.Y.B.Sc. &bull; S.Y.B.Sc. &bull; T.Y.B.Sc.
                </p>
              </div>
              <div className="h-1.5 bg-gradient-to-r from-teal-500 via-cyan-400 to-teal-600" />

              <div className="px-6 py-6">
                <div className="mx-auto inline-flex rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Code for ${siteInfo.url}`}
                      className="h-44 w-44 object-contain sm:h-60 sm:w-60"
                    />
                  ) : (
                    <div className="flex h-44 w-44 items-center justify-center text-xs text-slate-400 sm:h-60 sm:w-60">
                      Generating QR code...
                    </div>
                  )}
                </div>

                <p className="mt-5 text-xs font-extrabold tracking-wide text-[#0f2942] uppercase">
                  {LIBRARY_MOTTO}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Free Chemistry Books, Reference Books &amp; Study Materials for B.Sc. Students
                </p>
                <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs font-medium break-all text-teal-800">
                  {siteInfo.url}
                </p>
              </div>
            </div>

            {/* URL Copy Row */}
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
              <code className="flex-1 truncate px-2 font-mono text-xs text-slate-700">
                {siteInfo.url}
              </code>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-teal-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy URL
                  </>
                )}
              </button>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={!qrDataUrl || downloading}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 disabled:opacity-50 sm:w-auto"
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Exporting PNG...' : 'Download Hi-Res PNG'}
              </button>
              <button
                type="button"
                onClick={handlePrintPoster}
                disabled={!qrDataUrl}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#0f2942] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50 sm:w-auto"
              >
                <Printer className="h-4 w-4" />
                Print A4 Poster
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
