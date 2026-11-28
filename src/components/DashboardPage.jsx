import React, { useState, useEffect, useCallback } from 'react';
import {
  Ticket,
  Wallet,
  QrCode,
  ArrowUpRight,
  Gift,
  History,
  Shield,
  LogOut,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { formatRupiah, formatDateTime, maskPhone } from '../utils/formatters';
import MysteryVaultGame from './games/MysteryVaultGame';
import FortuneWheelGame from './games/FortuneWheelGame';
import FlipCardGame from './games/FlipCardGame';
import QrisPaymentModal from './QrisPaymentModal';

export default function DashboardPage({
  user,
  profile,
  isAdmin,
  settings,
  onRefreshProfile,
  onOpenAdminPanel,
  onSignOut
}) {
  const [banners, setBanners] = useState([]);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [prizes, setPrizes] = useState([]);
  const [packages, setPackages] = useState([]);

  // Pilihan Game & Hasil Putaran
  const [selectedGame, setSelectedGame] = useState('vault'); // 'vault' | 'wheel' | 'card'
  const [spinning, setSpinning] = useState(false);
  const [lastBatchResults, setLastBatchResults] = useState([]);
  const [winBanner, setWinBanner] = useState(null);
  const [gameError, setGameError] = useState('');

  // Tab Ruang Kerja Bawah: 'topup' | 'withdraw' | 'referral' | 'history'
  const [workspaceTab, setWorkspaceTab] = useState('topup');

  // Top Up QRIS State
  const [creatingQrisId, setCreatingQrisId] = useState(null);
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [topupError, setTopupError] = useState('');

  // Penarikan Saldo State
  const [wdAmount, setWdAmount] = useState('10000');
  const [wdWallet, setWdWallet] = useState('DANA');
  const [wdNumber, setWdNumber] = useState('');
  const [wdName, setWdName] = useState('');
  const [submittingWd, setSubmittingWd] = useState(false);
  const [wdFeedback, setWdFeedback] = useState({ type: '', text: '' });
  const [myWithdrawals, setMyWithdrawals] = useState([]);

  // Redeem & Referral State
  const [redeemInput, setRedeemInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemFeedback, setRedeemFeedback] = useState({ type: '', text: '' });
  const [copiedRef, setCopiedRef] = useState(false);
  const [invitedCount, setInvitedCount] = useState(0);

  // Riwayat Spin
  const [mySpins, setMySpins] = useState([]);

  const loadDashboardData = useCallback(async () => {
    if (!supabase || !user) return;
    const [banRes, prizeRes, pkgRes, wdRes, spinRes] = await Promise.all([
      supabase
        .from('site_banners')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('gacha_prizes')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('topup_packages')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('withdrawals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('gacha_spins')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(25)
    ]);

    if (Array.isArray(banRes.data)) setBanners(banRes.data);
    if (Array.isArray(prizeRes.data)) setPrizes(prizeRes.data);
    if (Array.isArray(pkgRes.data)) setPackages(pkgRes.data);
    if (Array.isArray(wdRes.data)) setMyWithdrawals(wdRes.data);
    if (Array.isArray(spinRes.data)) setMySpins(spinRes.data);
  }, [user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Auto-slide banner setiap 5 detik
  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(t);
  }, [banners.length]);

  // Jalankan Gacha (1x atau 5x) via Server-Side RPC
  const handlePlayGame = async (gameModeName, spinCount) => {
    setGameError('');
    setWinBanner(null);
    setSpinning(true);

    try {
      const { data, error } = await supabase.rpc('play_aurex_gacha', {
        p_game_mode: gameModeName,
        p_spin_count: spinCount
      });

      if (error) throw error;

      setLastBatchResults(data.results || []);
      setWinBanner({
        mode: gameModeName,
        count: spinCount,
        totalWon: data.total_won,
        items: data.results || []
      });

      await Promise.all([onRefreshProfile(), loadDashboardData()]);
    } catch (err) {
      setGameError(err.message || 'Gagal memproses putaran.');
    } finally {
      setSpinning(false);
    }
  };

  // Buat Tagihan QRIS Otomatis Dipayuk
  const handleCreateQrisTopup = async (pkg) => {
    setTopupError('');
    setCreatingQrisId(pkg.id);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      const res = await fetch('/api/qris/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ package_id: pkg.id })
      });

      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json.error || 'Gagal membuat QRIS');
      }

      setActiveInvoice(json.invoice);
    } catch (err) {
      setTopupError(err.message || 'Terjadi kendala saat membuat QRIS.');
    } finally {
      setCreatingQrisId(null);
    }
  };

  // Ajukan Penarikan Saldo + Kirim Notifikasi Telegram
  const handleRequestWithdrawal = async (e) => {
    e.preventDefault();
    setWdFeedback({ type: '', text: '' });

    const numericAmount = Number(wdAmount);
    const minWd = Number(settings?.min_withdraw || 10000);

    if (numericAmount < minWd) {
      setWdFeedback({
        type: 'err',
        text: `Minimal penarikan adalah ${formatRupiah(minWd)}.`
      });
      return;
    }

    setSubmittingWd(true);
    try {
      const { data, error } = await supabase.rpc('request_aurex_withdrawal', {
        p_amount: numericAmount,
        p_ewallet_type: wdWallet,
        p_ewallet_number: wdNumber.trim(),
        p_account_name: wdName.trim()
      });

      if (error) throw error;

      // Kirim notifikasi ke Channel Telegram (nomor disensor otomatis oleh server)
      if (data?.withdrawal_id) {
        fetch('/api/notify-withdraw', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ withdrawal_id: data.withdrawal_id })
        }).catch(() => {});
      }

      setWdNumber('');
      setWdName('');
      setWdFeedback({
        type: 'ok',
        text: 'Pengajuan penarikan berhasil dikirim dan sedang menunggu konfirmasi admin.'
      });

      await Promise.all([onRefreshProfile(), loadDashboardData()]);
    } catch (err) {
      setWdFeedback({
        type: 'err',
        text: err.message || 'Gagal mengajukan penarikan.'
      });
    } finally {
      setSubmittingWd(false);
    }
  };

  // Klaim Kode Redeem
  const handleClaimRedeem = async (e) => {
    e.preventDefault();
    setRedeemFeedback({ type: '', text: '' });
    if (!redeemInput.trim()) return;

    setRedeeming(true);
    try {
      const { data, error } = await supabase.rpc('claim_aurex_redeem_code', {
        p_code: redeemInput.trim()
      });

      if (error) throw error;

      setRedeemInput('');
      setRedeemFeedback({
        type: 'ok',
        text: `Berhasil! Anda memperoleh +${data.tickets_received} Tiket Gratis.`
      });
      await onRefreshProfile();
    } catch (err) {
      setRedeemFeedback({
        type: 'err',
        text: err.message || 'Kode redeem tidak dapat digunakan.'
      });
    } finally {
      setRedeeming(false);
    }
  };

  const referralUrl = profile?.referral_code
    ? `${window.location.origin}/?ref=${profile.referral_code}`
    : window.location.origin;

  const handleCopyReferral = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const totalWeight = prizes.reduce((acc, p) => acc + Number(p.weight || 0), 0);

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#FAFAFA] vault-grid-surface pb-16">
      {/* ============================================================
          TOP COMMAND BAR (LOGO GABUNGAN + SALDO + TIKET)
         ============================================================ */}
      <header className="sticky top-0 z-30 bg-[#0B0C0E]/95 backdrop-blur-md border-b border-[#262B35]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="AUREX"
              className="h-8 sm:h-9 w-auto max-w-[165px] object-contain shrink-0"
            />
            <span className="hidden md:inline-block text-xs text-[#71717A] truncate">
              · {profile?.display_name || user.email}
            </span>
          </div>

          {/* Kapsul Dompet Saldo & Tiket */}
          <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121418] border border-[#262B35] text-xs font-mono tabular-nums">
              <Wallet className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.5} />
              <span className="font-semibold text-white">
                {formatRupiah(profile?.balance || 0)}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121418] border border-[#F59E0B]/40 text-xs font-mono tabular-nums">
              <Ticket className="w-3.5 h-3.5 text-[#F59E0B]" strokeWidth={1.5} />
              <span className="font-semibold text-[#F59E0B]">
                {profile?.tickets ?? 0} Tiket
              </span>
            </div>

            <button
              type="button"
              onClick={() => setWorkspaceTab('topup')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#E4E4E7] text-[#0B0C0E] text-xs font-semibold transition-colors"
            >
              Top up
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#171A20] border border-[#F59E0B]/40 text-xs font-medium text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0B0C0E] transition-colors"
              >
                <Shield className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSignOut}
              title="Keluar akun"
              className="p-2 rounded-xl bg-[#121418] border border-[#262B35] text-[#A1A1AA] hover:text-red-400 transition-colors"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
        {/* Identitas Akun Mobile */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1AA]">
          <span>
            Halo, <strong className="text-white font-medium">{profile?.display_name}</strong>
          </span>
          <span className="font-mono text-[#71717A]">
            Kode Referral: <strong className="text-[#F59E0B]">{profile?.referral_code}</strong>
          </span>
        </div>

        {/* ============================================================
            SLIDER BANNER PROMO (DIKELOLA ADMIN PANEL)
           ============================================================ */}
        {banners.length > 0 && (
          <section className="relative rounded-2xl bg-[#121418] border border-[#262B35] overflow-hidden">
            <div className="w-full aspect-[21/9] sm:aspect-[24/7] bg-[#171A20] relative">
              <img
                src={banners[bannerIdx]?.image_url}
                alt={banners[bannerIdx]?.title || 'Banner AUREX'}
                className="w-full h-full object-cover"
              />
              {(banners[bannerIdx]?.title || banners[bannerIdx]?.subtitle) && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 sm:p-6">
                  {banners[bannerIdx]?.title && (
                    <h2 className="text-base sm:text-xl font-semibold text-white">
                      {banners[bannerIdx].title}
                    </h2>
                  )}
                  {banners[bannerIdx]?.subtitle && (
                    <p className="text-xs sm:text-sm text-[#D4D4D8] mt-0.5">
                      {banners[bannerIdx].subtitle}
                    </p>
                  )}
                </div>
              )}

              {banners.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setBannerIdx((prev) => (prev - 1 + banners.length) % banners.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 border border-white/15 text-white flex items-center justify-center"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBannerIdx((prev) => (prev + 1) % banners.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 border border-white/15 text-white flex items-center justify-center"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </section>
        )}

        {/* ============================================================
            PANGGUNG UTAMA: 3 PILIHAN PERMAINAN GACHA
           ============================================================ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kolom Kiri (8 Kolom): Switcher 3 Game & Arena */}
          <div className="lg:col-span-8 rounded-2xl bg-[#121418] border border-[#262B35] p-5 sm:p-7 space-y-6">
            {/* Switcher 3 Mode Permainan */}
            <div className="grid grid-cols-3 gap-2 p-1.5 rounded-xl bg-[#171A20] border border-[#262B35]">
              {[
                { id: 'vault', label: 'Mystery Vault' },
                { id: 'wheel', label: 'Fortune Wheel' },
                { id: 'card', label: 'Flip Card' }
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setSelectedGame(g.id);
                    setGameError('');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                    selectedGame === g.id
                      ? 'bg-white text-[#0B0C0E]'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {gameError && (
              <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{gameError}</span>
              </div>
            )}

            {/* Hasil Kemenangan Terakhir */}
            {winBanner && (
              <div className="p-4 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-xs text-[#FBBF24]">
                      Hasil {winBanner.mode} ({winBanner.count}x putaran)
                    </div>
                    <div className="text-base sm:text-lg font-mono font-semibold text-white tabular-nums">
                      Total diperoleh: +{formatRupiah(winBanner.totalWon)}
                    </div>
                    {winBanner.items.length > 1 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {winBanner.items.map((it, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-[#0B0C0E] text-[11px] font-mono text-[#F59E0B] tabular-nums"
                          >
                            {formatRupiah(it.amount)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Render Game Terpilih */}
            {selectedGame === 'vault' && (
              <MysteryVaultGame
                tickets={profile?.tickets ?? 0}
                spinning={spinning}
                onPlay={handlePlayGame}
                lastBatchResults={lastBatchResults}
              />
            )}

            {selectedGame === 'wheel' && (
              <FortuneWheelGame
                tickets={profile?.tickets ?? 0}
                spinning={spinning}
                onPlay={handlePlayGame}
                lastBatchResults={lastBatchResults}
              />
            )}

            {selectedGame === 'card' && (
              <FlipCardGame
                tickets={profile?.tickets ?? 0}
                spinning={spinning}
                onPlay={handlePlayGame}
                lastBatchResults={lastBatchResults}
              />
            )}
          </div>

          {/* Kolom Kanan (4 Kolom): Daftar Nominal Hadiah & Peluang */}
          <div className="lg:col-span-4 rounded-2xl bg-[#121418] border border-[#262B35] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#262B35] pb-3.5">
              <div>
                <h3 className="text-sm font-semibold text-white">Tabel Hadiah & Peluang</h3>
                <p className="text-[11px] text-[#A1A1AA]">
                  Langsung masuk ke saldo utama
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#71717A]">8 Tingkat</span>
            </div>

            <div className="space-y-2">
              {prizes.map((p) => {
                const pct =
                  totalWeight > 0
                    ? ((Number(p.weight) / totalWeight) * 100).toFixed(1)
                    : '0.0';
                const isBig = Number(p.amount) >= 10000;
                return (
                  <div
                    key={p.id}
                    className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-xs ${
                      isBig
                        ? 'bg-[#171A20] border-[#F59E0B]/35'
                        : 'bg-[#171A20] border-[#262B35]'
                    }`}
                  >
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        isBig ? 'text-[#F59E0B]' : 'text-white'
                      }`}
                    >
                      {formatRupiah(p.amount)}
                    </span>
                    <span className="font-mono text-[#71717A] tabular-nums">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================================================
            WORKSPACE DOMPET: TOP UP QRIS, PENARIKAN, REDEEM & RIWAYAT
           ============================================================ */}
        <section className="rounded-2xl bg-[#121418] border border-[#262B35] overflow-hidden">
          {/* Tab Navigasi Workspace */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-[#262B35] bg-[#171A20]">
            {[
              { id: 'topup', label: 'Top Up QRIS', icon: QrCode },
              { id: 'withdraw', label: 'Tarik Saldo', icon: ArrowUpRight },
              { id: 'referral', label: 'Redeem & Referral', icon: Gift },
              { id: 'history', label: 'Riwayat Putaran', icon: History }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = workspaceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWorkspaceTab(tab.id)}
                  className={`py-3.5 px-4 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
                    active
                      ? 'border-white text-white bg-[#121418]'
                      : 'border-transparent text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-7">
            {/* TAB 1: TOP UP TIKET QRIS OTOMATIS */}
            {workspaceTab === 'topup' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Pilih Paket Tiket (QRIS Otomatis)
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Pembayaran terverifikasi otomatis dan tiket langsung bertambah
                    </p>
                  </div>
                </div>

                {topupError && (
                  <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
                    {topupError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="rounded-2xl bg-[#171A20] border border-[#262B35] p-5 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#A1A1AA]">
                            {pkg.name}
                          </span>
                          {pkg.badge_text && (
                            <span className="px-2 py-0.5 rounded bg-[#F59E0B]/15 text-[10px] font-mono text-[#F59E0B]">
                              {pkg.badge_text}
                            </span>
                          )}
                        </div>

                        <div className="text-2xl font-mono font-semibold text-[#F59E0B] tabular-nums">
                          {pkg.tickets} Tiket
                        </div>

                        <div className="text-sm font-mono text-white tabular-nums">
                          {formatRupiah(pkg.amount)}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={creatingQrisId === pkg.id}
                        onClick={() => handleCreateQrisTopup(pkg)}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:opacity-50 text-[#0B0C0E] text-xs font-semibold transition-colors"
                      >
                        {creatingQrisId === pkg.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <QrCode className="w-4 h-4" strokeWidth={1.75} />
                        )}
                        <span>
                          {creatingQrisId === pkg.id ? 'Membuat QRIS...' : 'Beli via QRIS'}
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 2: PENARIKAN SALDO KE DANA / OVO / GOPAY */}
            {workspaceTab === 'withdraw' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleRequestWithdrawal}
                  className="lg:col-span-5 space-y-4"
                >
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Ajukan Penarikan Saldo
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Minimal {formatRupiah(settings?.min_withdraw || 10000)} · Terima
                      bersih tanpa potongan
                    </p>
                  </div>

                  {wdFeedback.text && (
                    <div
                      className={`p-3 rounded-xl border text-xs ${
                        wdFeedback.type === 'ok'
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                          : 'bg-red-500/15 border-red-500/30 text-red-300'
                      }`}
                    >
                      {wdFeedback.text}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#D4D4D8]">
                      Jumlah penarikan (Rp)
                    </label>
                    <input
                      type="number"
                      min={settings?.min_withdraw || 10000}
                      step={500}
                      required
                      value={wdAmount}
                      onChange={(e) => setWdAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-sm font-mono text-white focus:outline-none focus:border-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#D4D4D8]">
                      Pilih tujuan E-Wallet
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {['DANA', 'OVO', 'GoPay'].map((ew) => (
                        <button
                          key={ew}
                          type="button"
                          onClick={() => setWdWallet(ew)}
                          className={`py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                            wdWallet === ew
                              ? 'bg-white text-[#0B0C0E] border-white'
                              : 'bg-[#171A20] text-[#A1A1AA] border-[#262B35] hover:text-white'
                          }`}
                        >
                          {ew}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#D4D4D8]">
                      Nomor E-Wallet ({wdWallet})
                    </label>
                    <input
                      type="tel"
                      required
                      value={wdNumber}
                      onChange={(e) => setWdNumber(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-sm font-mono text-white focus:outline-none focus:border-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#D4D4D8]">
                      Nama penerima sesuai akun {wdWallet}
                    </label>
                    <input
                      type="text"
                      required
                      value={wdName}
                      onChange={(e) => setWdName(e.target.value)}
                      placeholder="Nama lengkap penerima"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-sm text-white focus:outline-none focus:border-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingWd}
                    className="w-full py-3 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:opacity-50 text-[#0B0C0E] text-sm font-semibold transition-colors"
                  >
                    {submittingWd ? 'Mengirim pengajuan...' : 'Kirim pengajuan penarikan'}
                  </button>
                </form>

                {/* Riwayat Penarikan Member */}
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="text-base font-semibold text-white">
                    Riwayat Penarikan Anda
                  </h3>

                  {myWithdrawals.length === 0 ? (
                    <div className="rounded-xl bg-[#171A20] border border-[#262B35] p-8 text-center text-xs text-[#A1A1AA]">
                      Belum ada riwayat penarikan saldo.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#262B35] rounded-xl bg-[#171A20] border border-[#262B35]">
                      {myWithdrawals.map((w) => (
                        <div
                          key={w.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="font-mono font-semibold text-white tabular-nums">
                              {formatRupiah(w.amount)} · {w.ewallet_type} (
                              {maskPhone(w.ewallet_number)})
                            </div>
                            <div className="text-[#A1A1AA]">
                              A/n {w.account_name} · {formatDateTime(w.created_at)}
                            </div>
                            {w.admin_note && (
                              <div className="text-[#FBBF24]">Catatan: {w.admin_note}</div>
                            )}
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-lg font-mono text-[11px] self-start sm:self-center ${
                              w.status === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : w.status === 'rejected'
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                            }`}
                          >
                            {w.status === 'approved'
                              ? 'Berhasil'
                              : w.status === 'rejected'
                              ? 'Ditolak'
                              : 'Menunggu Admin'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: KODE REDEEM & PROGRAM REFERRAL */}
            {workspaceTab === 'referral' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Kotak Kode Redeem */}
                <form
                  onSubmit={handleClaimRedeem}
                  className="rounded-2xl bg-[#171A20] border border-[#262B35] p-6 space-y-4"
                >
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Tukar Kode Redeem
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Masukkan kode promo dari admin untuk klaim tiket gratis
                    </p>
                  </div>

                  {redeemFeedback.text && (
                    <div
                      className={`p-3 rounded-xl border text-xs ${
                        redeemFeedback.type === 'ok'
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                          : 'bg-red-500/15 border-red-500/30 text-red-300'
                      }`}
                    >
                      {redeemFeedback.text}
                    </div>
                  )}

                  <input
                    type="text"
                    required
                    value={redeemInput}
                    onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
                    placeholder="Masukkan kode promo"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#121418] border border-[#262B35] text-sm font-mono text-white uppercase focus:outline-none focus:border-white"
                  />

                  <button
                    type="submit"
                    disabled={redeeming}
                    className="w-full py-2.5 rounded-xl bg-white hover:bg-[#E4E4E7] text-[#0B0C0E] text-xs font-semibold transition-colors"
                  >
                    {redeeming ? 'Memeriksa kode...' : 'Klaim tiket sekarang'}
                  </button>
                </form>

                {/* Kotak Tautan Referral */}
                <div className="rounded-2xl bg-[#171A20] border border-[#262B35] p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Undang Teman (+1 Tiket Gratis)
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Tiket otomatis masuk setelah teman mendaftar dan verifikasi Gmail
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-[#121418] border border-[#262B35] flex items-center justify-between gap-2 min-w-0">
                    <span className="text-xs font-mono text-[#D4D4D8] truncate">
                      {referralUrl}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyReferral}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#0B0C0E] text-xs font-semibold shrink-0"
                    >
                      {copiedRef ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: RIWAYAT PUTARAN GACHA */}
            {workspaceTab === 'history' && (
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-white">
                  Catatan Putaran Terakhir
                </h3>
                {mySpins.length === 0 ? (
                  <p className="text-xs text-[#A1A1AA]">
                    Belum ada riwayat permainan.
                  </p>
                ) : (
                  <div className="divide-y divide-[#262B35] rounded-xl bg-[#171A20] border border-[#262B35]">
                    {mySpins.map((sp) => (
                      <div
                        key={sp.id}
                        className="px-4 py-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-medium text-white">{sp.game_mode}</span>
                          <span className="text-[#71717A]">
                            {' '}
                            · {formatDateTime(sp.created_at)}
                          </span>
                        </div>
                        <span className="font-mono font-semibold text-[#F59E0B] tabular-nums">
                          +{formatRupiah(sp.prize_amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Modal QRIS Otomatis Dipayuk */}
      <QrisPaymentModal
        invoice={activeInvoice}
        onClose={() => setActiveInvoice(null)}
        onPaymentConfirmed={() => {
          onRefreshProfile();
          loadDashboardData();
        }}
      />
    </div>
  );
}
