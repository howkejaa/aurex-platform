import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { formatRupiah } from '../utils/formatters';

export default function QrisPaymentModal({ invoice, onClose, onPaymentConfirmed }) {
  const [status, setStatus] = useState(invoice?.status || 'pending');
  const [checking, setChecking] = useState(false);
  const [copiedNominal, setCopiedNominal] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);

  useEffect(() => {
    if (!invoice?.expires_at) return;
    const calc = () => {
      const diff = Math.floor(
        (new Date(invoice.expires_at).getTime() - Date.now()) / 1000
      );
      return Math.max(0, diff);
    };
    setSecondsLeft(calc());
    const t = setInterval(() => setSecondsLeft(calc()), 1000);
    return () => clearInterval(t);
  }, [invoice]);

  const checkStatusNow = useCallback(
    async (silent = false) => {
      if (!invoice?.dipay_invoice_id || status === 'paid') return;
      if (!silent) setChecking(true);
      try {
        const res = await fetch(
          `/api/qris/status?id=${encodeURIComponent(invoice.dipay_invoice_id)}`
        );
        const data = await res.json();
        if (data.status === 'paid') {
          setStatus('paid');
          if (onPaymentConfirmed) onPaymentConfirmed();
        } else if (data.status === 'expired') {
          setStatus('expired');
        }
      } finally {
        if (!silent) setChecking(false);
      }
    },
    [invoice, status, onPaymentConfirmed]
  );

  // Polling otomatis setiap 5 detik selama status masih pending
  useEffect(() => {
    if (!invoice || status !== 'pending') return;
    const interval = setInterval(() => {
      checkStatusNow(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [invoice, status, checkStatusNow]);

  if (!invoice) return null;

  const handleCopyTotal = () => {
    navigator.clipboard.writeText(String(invoice.total_amount));
    setCopiedNominal(true);
    setTimeout(() => setCopiedNominal(false), 2000);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white">Pembayaran QRIS</h3>
            <p className="text-xs font-mono text-[#A1A1AA]">{invoice.ref_code}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-[#1E222A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {status === 'paid' ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" strokeWidth={1.5} />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-semibold text-white">
                Pembayaran Diterima
              </h4>
              <p className="text-xs text-[#A1A1AA]">
                Sebanyak{' '}
                <span className="text-[#F59E0B] font-mono font-semibold">
                  +{invoice.tickets_granted} Tiket
                </span>{' '}
                telah ditambahkan otomatis ke akun Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-white text-[#0B0C0E] text-sm font-semibold"
            >
              Mulai mainkan tiket
            </button>
          </div>
        ) : (
          <>
            {/* Gambar Kode QRIS */}
            <div className="rounded-2xl bg-white p-4 flex flex-col items-center justify-center">
              {invoice.qris_image ? (
                <img
                  src={invoice.qris_image}
                  alt="Kode QRIS Pembayaran"
                  className="w-56 h-56 object-contain"
                />
              ) : (
                <div className="w-56 h-56 flex items-center justify-center text-xs text-black">
                  QRIS tidak tersedia
                </div>
              )}
              <span className="mt-2 text-[11px] font-mono text-neutral-600">
                Mendukung DANA, OVO, GoPay, ShopeePay & Mobile Banking
              </span>
            </div>

            {/* Rincian Total Bayar (Nominal + Kode Unik) */}
            <div className="rounded-xl bg-[#171A20] border border-[#262B35] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                <span>Paket diterima</span>
                <span className="font-mono font-semibold text-[#F59E0B] tabular-nums">
                  {invoice.tickets_granted} Tiket
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#262B35]">
                <div>
                  <span className="block text-[11px] text-[#A1A1AA]">
                    Total transfer persis (termasuk kode unik)
                  </span>
                  <span className="text-lg font-mono font-semibold text-white tabular-nums">
                    {formatRupiah(invoice.total_amount)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyTotal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E222A] border border-[#262B35] text-xs font-medium text-white hover:border-white transition-colors"
                >
                  {copiedNominal ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin nominal</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Timer & Tombol Cek Status */}
            <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
              <div className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>
                  {status === 'expired'
                    ? 'Tagihan kedaluwarsa'
                    : `Batas bayar ${mins}:${secs}`}
                </span>
              </div>

              {invoice.pay_url && (
                <a
                  href={invoice.pay_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-white hover:underline"
                >
                  <span>Halaman Dipay</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <button
              type="button"
              disabled={checking || status === 'expired'}
              onClick={() => checkStatusNow(false)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:opacity-50 text-[#0B0C0E] text-sm font-semibold transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
              <span>{checking ? 'Memeriksa pembayaran...' : 'Saya sudah bayar · Cek status'}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
