import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowRight,
  Ticket,
  Wallet,
  ShieldCheck,
  QrCode,
  Gift,
  CheckCircle2
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { formatRupiah, formatDateTime } from '../utils/formatters';

export default function LandingPage({ onOpenAuth, blockedNotice }) {
  const rootRef = useRef(null);
  const [prizes, setPrizes] = useState([]);
  const [overview, setOverview] = useState({
    total_members: 0,
    total_spins: 0,
    total_paid_out: 0,
    recent_wins: [],
    recent_withdrawals: []
  });

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.aurex-hero-stagger',
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: 'power3.out' }
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    async function loadLandingData() {
      const [prizeRes, ovRes] = await Promise.all([
        supabase
          .from('gacha_prizes')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase.rpc('get_aurex_public_overview')
      ]);

      if (Array.isArray(prizeRes.data)) setPrizes(prizeRes.data);
      if (ovRes.data) setOverview(ovRes.data);
    }

    loadLandingData();
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-[#0B0C0E] text-[#FAFAFA]">
      {/* Header Publik (Logo Gabungan /logo.png Tanpa Teks Tambahan) */}
      <header className="sticky top-0 z-30 bg-[#0B0C0E]/90 backdrop-blur-md border-b border-[#262B35]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center min-w-0">
            <img
              src="/logo.png"
              alt="AUREX"
              className="h-9 sm:h-10 w-auto max-w-[175px] sm:max-w-[210px] object-contain shrink-0"
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium text-[#D4D4D8] hover:text-white hover:bg-[#171A20] transition-colors"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 rounded-xl bg-white hover:bg-[#E4E4E7] text-[#0B0C0E] text-xs sm:text-sm font-semibold transition-colors"
            >
              Daftar gratis
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-20 space-y-20">
        {blockedNotice && (
          <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/30 text-sm text-red-300">
            {blockedNotice}
          </div>
        )}

        {/* HERO UTAMA: Penawaran 3 Tiket Gratis & Panggung Hadiah */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 min-w-0">
            <div className="aurex-hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#121418] border border-[#262B35]">
              <Gift className="w-4 h-4 text-[#F59E0B] shrink-0" strokeWidth={1.5} />
              <span className="text-xs font-mono text-[#FBBF24]">
                Bonus pendaftar baru: 3 Tiket Gratis setelah verifikasi Gmail
              </span>
            </div>

            <h1 className="aurex-hero-stagger text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.12]">
              Buka brankas tiket dan kumpulkan saldo instan hingga Rp 100.000
            </h1>

            <p className="aurex-hero-stagger text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-2xl">
              Daftar akun menggunakan Gmail, klaim 3 Tiket Gratis secara langsung, lalu pilih
              permainan Mystery Vault, Fortune Wheel, atau Flip Card. Saldo kemenangan dapat
              ditarik bersih ke DANA, OVO, atau GoPay mulai Rp 10.000.
            </p>

            <div className="aurex-hero-stagger flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#E4E4E7] text-[#0B0C0E] text-sm font-semibold transition-colors"
              >
                <span>Daftar & klaim 3 tiket gratis</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#121418] border border-[#262B35] hover:border-white text-white text-sm font-medium transition-colors"
              >
                <span>Masuk ke akun</span>
              </button>
            </div>

            {/* 3 Angka Statistik Platform */}
            <div className="aurex-hero-stagger grid grid-cols-3 gap-4 pt-5 border-t border-[#262B35]">
              <div>
                <div className="text-xl sm:text-2xl font-mono font-semibold text-white tabular-nums">
                  {Number(overview.total_members || 0).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-[#71717A]">Member aktif</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-mono font-semibold text-[#F59E0B] tabular-nums">
                  {Number(overview.total_spins || 0).toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-[#71717A]">Tiket dimainkan</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-mono font-semibold text-emerald-400 tabular-nums">
                  {formatRupiah(overview.total_paid_out || 0)}
                </div>
                <div className="text-xs text-[#71717A]">Total saldo dibayar</div>
              </div>
            </div>
          </div>

          {/* Kanan: Etalase 8 Nominal Hadiah Vault */}
          <div className="aurex-hero-stagger lg:col-span-5 min-w-0">
            <div className="rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#262B35] pb-4">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Daftar Nominal Hadiah
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Berlaku di seluruh 3 mode permainan
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 text-xs font-mono text-[#F59E0B]">
                  1 Tiket / Putar
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(prizes.length > 0
                  ? prizes
                  : [
                      { id: 1, amount: 250 },
                      { id: 2, amount: 500 },
                      { id: 3, amount: 1000 },
                      { id: 4, amount: 2000 },
                      { id: 5, amount: 5000 },
                      { id: 6, amount: 10000 },
                      { id: 7, amount: 50000 },
                      { id: 8, amount: 100000 }
                    ]
                ).map((item) => {
                  const isHighTier = Number(item.amount) >= 10000;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl px-3.5 py-3 border flex items-center justify-between ${
                        isHighTier
                          ? 'bg-[#171A20] border-[#F59E0B]/40'
                          : 'bg-[#171A20] border-[#262B35]'
                      }`}
                    >
                      <span
                        className={`text-sm font-mono font-semibold tabular-nums ${
                          isHighTier ? 'text-[#F59E0B]' : 'text-white'
                        }`}
                      >
                        {formatRupiah(item.amount)}
                      </span>
                      <Ticket
                        className={`w-3.5 h-3.5 ${
                          isHighTier ? 'text-[#F59E0B]' : 'text-[#71717A]'
                        }`}
                        strokeWidth={1.5}
                      />
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="w-full py-3 rounded-xl bg-white hover:bg-[#E4E4E7] text-[#0B0C0E] text-sm font-semibold transition-colors"
              >
                Ambil 3 Tiket Gratis Sekarang
              </button>
            </div>
          </div>
        </section>

        {/* 4 Keunggulan Utama Platform */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#171A20] border border-[#262B35] text-white flex items-center justify-center">
              <Gift className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h3 className="text-base font-semibold text-white">
              3 Tiket Gratis Awal
            </h3>
            <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
              Setiap pendaftaran baru dengan Gmail terverifikasi langsung mendapatkan 3
              tiket untuk mencoba permainan tanpa biaya.
            </p>
          </div>

          <div className="rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#171A20] border border-[#262B35] text-[#F59E0B] flex items-center justify-center">
              <QrCode className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h3 className="text-base font-semibold text-white">
              Top Up QRIS Otomatis
            </h3>
            <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
              Paket tiket mulai Rp 2.000 dengan kode QRIS instan yang otomatis masuk ke
              akun sesaat setelah pembayaran berhasil.
            </p>
          </div>

          <div className="rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#171A20] border border-[#262B35] text-white flex items-center justify-center">
              <Ticket className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h3 className="text-base font-semibold text-white">
              Undang Teman +1 Tiket
            </h3>
            <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
              Bagikan tautan referral pribadi Anda dan raih tambahan 1 tiket gratis untuk
              setiap teman yang mendaftar dan verifikasi Gmail.
            </p>
          </div>

          <div className="rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#171A20] border border-[#262B35] text-emerald-400 flex items-center justify-center">
              <Wallet className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h3 className="text-base font-semibold text-white">
              Tarik Bersih ke E-Wallet
            </h3>
            <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
              Minimal penarikan Rp 10.000 ke DANA, OVO, atau GoPay tanpa potongan biaya
              admin serta transparan di riwayat transaksi.
            </p>
          </div>
        </section>

        {/* Live Feed Kemenangan & Bukti Penarikan */}
        {(overview.recent_wins?.length > 0 ||
          overview.recent_withdrawals?.length > 0) && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">
                  Perolehan Hadiah Terbaru
                </h3>
                <span className="text-xs font-mono text-[#F59E0B]">Live</span>
              </div>

              <div className="divide-y divide-[#262B35]">
                {(overview.recent_wins || []).map((w, idx) => (
                  <div
                    key={idx}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-white">{w.masked_user}</span>
                      <span className="text-[#71717A]"> · {w.game_mode}</span>
                    </div>
                    <span className="font-mono font-semibold text-[#F59E0B] tabular-nums shrink-0">
                      +{formatRupiah(w.prize_amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">
                  Aktivitas Penarikan Saldo
                </h3>
                <ShieldCheck className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />
              </div>

              <div className="divide-y divide-[#262B35]">
                {(overview.recent_withdrawals || []).map((wd, idx) => (
                  <div
                    key={idx}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-white">{wd.masked_user}</span>
                      <span className="text-[#71717A] font-mono">
                        {' '}
                        · {wd.ewallet_type} ({wd.masked_number})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {formatRupiah(wd.amount)}
                      </span>
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${
                          wd.status === 'approved'
                            ? 'text-emerald-400'
                            : 'text-[#F59E0B]'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-[#262B35] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#71717A]">
          <img
            src="/logo.png"
            alt="AUREX"
            className="h-7 w-auto max-w-[150px] object-contain"
          />
          <span>Platform Vault & Arcade Hadiah Digital</span>
        </div>
      </footer>
    </div>
  );
}
