import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Wallet,
  Sliders,
  QrCode,
  Gift,
  Megaphone,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Upload,
  Loader2,
  ShieldAlert
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { formatRupiah, formatDateTime } from '../utils/formatters';

export default function AdminPanelPage({
  user,
  isAdmin,
  settings,
  onSettingsSaved,
  onBackToDashboard
}) {
  const [tab, setTab] = useState('withdrawals');
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Data Admin
  const [withdrawals, setWithdrawals] = useState([]);
  const [prizes, setPrizes] = useState([]);
  const [packages, setPackages] = useState([]);
  const [redeemCodes, setRedeemCodes] = useState([]);
  const [banners, setBanners] = useState([]);
  const [copiedId, setCopiedId] = useState('');

  // Form Kode Redeem Baru
  const [newCode, setNewCode] = useState('');
  const [newCodeTickets, setNewCodeTickets] = useState('2');
  const [newCodeMaxUses, setNewCodeMaxUses] = useState('50');

  // Form Paket Top Up Baru
  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgAmount, setNewPkgAmount] = useState('2000');
  const [newPkgTickets, setNewPkgTickets] = useState('3');
  const [newPkgBadge, setNewPkgBadge] = useState('');

  // Form Banner Baru
  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerSubtitle, setNewBannerSubtitle] = useState('');
  const [newBannerUrl, setNewBannerUrl] = useState('');
  const [uploadingAsset, setUploadingAsset] = useState(false);

  // State Popup Update
  const [popupEnabled, setPopupEnabled] = useState(Boolean(settings?.popup_enabled));
  const [popupBannerUrl, setPopupBannerUrl] = useState(settings?.popup_banner_url || '');
  const [popupTitle, setPopupTitle] = useState(settings?.popup_title || '');
  const [popupContent, setPopupContent] = useState(settings?.popup_content || '');

  useEffect(() => {
    if (settings) {
      setPopupEnabled(Boolean(settings.popup_enabled));
      setPopupBannerUrl(settings.popup_banner_url || '');
      setPopupTitle(settings.popup_title || '');
      setPopupContent(settings.popup_content || '');
    }
  }, [settings]);

  const loadAllAdmin = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    const [wdRes, prRes, pkRes, rdRes, bnRes] = await Promise.all([
      supabase
        .from('withdrawals')
        .select('*, profiles(display_name, email, total_topup, total_withdrawn, created_at)')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('gacha_prizes').select('*').order('sort_order', { ascending: true }),
      supabase.from('topup_packages').select('*').order('sort_order', { ascending: true }),
      supabase.from('redeem_codes').select('*').order('created_at', { ascending: false }),
      supabase.from('site_banners').select('*').order('sort_order', { ascending: true })
    ]);

    if (Array.isArray(wdRes.data)) setWithdrawals(wdRes.data);
    if (Array.isArray(prRes.data)) setPrizes(prRes.data);
    if (Array.isArray(pkRes.data)) setPackages(pkRes.data);
    if (Array.isArray(rdRes.data)) setRedeemCodes(rdRes.data);
    if (Array.isArray(bnRes.data)) setBanners(bnRes.data);
  }, [isAdmin]);

  useEffect(() => {
    loadAllAdmin();
  }, [loadAllAdmin]);

  const handleUploadImage = async (file, targetSetter) => {
    if (!file || !supabase) return;
    setUploadingAsset(true);
    try {
      const ext = file.name.split('.').pop() || 'png';
      const path = `banners/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
      const { error } = await supabase.storage
        .from('aurex-assets')
        .upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('aurex-assets').getPublicUrl(path);
      targetSetter(data.publicUrl);
      setMsg({ type: 'ok', text: 'Gambar berhasil diunggah.' });
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleWithdrawalDecision = async (wdId, action) => {
    setMsg({ type: '', text: '' });
    const { error } = await supabase.rpc('admin_process_withdrawal', {
      p_withdrawal_id: wdId,
      p_action: action,
      p_note:
        action === 'approve'
          ? 'Dana telah ditransfer oleh admin'
          : 'Pengajuan ditolak dan saldo dikembalikan'
    });

    if (error) {
      setMsg({ type: 'err', text: error.message });
    } else {
      setMsg({
        type: 'ok',
        text:
          action === 'approve'
            ? 'Penarikan dikonfirmasi berhasil.'
            : 'Penarikan ditolak dan saldo dikembalikan ke user.'
      });
      loadAllAdmin();
    }
  };

  const handleSaveWeights = async () => {
    setMsg({ type: '', text: '' });
    for (const p of prizes) {
      await supabase
        .from('gacha_prizes')
        .update({ weight: Number(p.weight || 0), is_active: p.is_active })
        .eq('id', p.id);
    }
    setMsg({ type: 'ok', text: 'Bobot peluang gacha berhasil diperbarui.' });
    loadAllAdmin();
  };

  const handleAddPackage = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('topup_packages').insert({
      name: newPkgName.trim(),
      amount: Number(newPkgAmount),
      tickets: Number(newPkgTickets),
      badge_text: newPkgBadge.trim(),
      sort_order: packages.length + 1
    });
    if (!error) {
      setNewPkgName('');
      setNewPkgBadge('');
      loadAllAdmin();
      setMsg({ type: 'ok', text: 'Paket top up baru ditambahkan.' });
    }
  };

  const handleDeletePackage = async (id) => {
    await supabase.from('topup_packages').delete().eq('id', id);
    loadAllAdmin();
  };

  const handleCreateRedeem = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('redeem_codes').insert({
      code: newCode.trim().toUpperCase(),
      tickets_reward: Number(newCodeTickets),
      max_uses: Number(newCodeMaxUses)
    });
    if (error) {
      setMsg({ type: 'err', text: error.message });
    } else {
      setNewCode('');
      loadAllAdmin();
      setMsg({ type: 'ok', text: 'Kode redeem baru siap dibagikan.' });
    }
  };

  const handleAddBanner = async (e) => {
    e.preventDefault();
    if (!newBannerUrl.trim()) return;
    await supabase.from('site_banners').insert({
      title: newBannerTitle.trim(),
      subtitle: newBannerSubtitle.trim(),
      image_url: newBannerUrl.trim(),
      sort_order: banners.length + 1
    });
    setNewBannerTitle('');
    setNewBannerSubtitle('');
    setNewBannerUrl('');
    loadAllAdmin();
    setMsg({ type: 'ok', text: 'Banner dashboard ditambahkan.' });
  };

  const handleSavePopup = async (e) => {
    e.preventDefault();
    const { error } = await supabase
      .from('site_settings')
      .update({
        popup_enabled: popupEnabled,
        popup_banner_url: popupBannerUrl.trim(),
        popup_title: popupTitle.trim(),
        popup_content: popupContent.trim(),
        popup_updated_at: new Date().toISOString()
      })
      .eq('id', 1);

    if (!error) {
      if (onSettingsSaved) onSettingsSaved();
      setMsg({ type: 'ok', text: 'Pengaturan Popup Update berhasil disimpan.' });
    }
  };

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#0B0C0E] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-[#121418] border border-[#262B35] p-8 space-y-5">
          <ShieldAlert className="w-8 h-8 text-red-400" />
          <h1 className="text-lg font-semibold">Akses Admin Panel Ditolak</h1>
          <p className="text-xs text-[#A1A1AA]">
            Halaman ini khusus akun Owner yang terdaftar di tabel app_admins.
          </p>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="w-full py-2.5 rounded-xl bg-white text-[#0B0C0E] text-sm font-semibold"
          >
            Kembali ke beranda
          </button>
        </div>
      </div>
    );
  }

  const totalWeight = prizes.reduce((s, p) => s + Number(p.weight || 0), 0);

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#FAFAFA] pb-16">
      <header className="sticky top-0 z-30 bg-[#121418]/95 backdrop-blur-md border-b border-[#262B35]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="p-2 rounded-xl bg-[#171A20] border border-[#262B35] text-white"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <img
              src="/logo.png"
              alt="AUREX"
              className="h-7 w-auto max-w-[140px] object-contain"
            />
            <span className="text-xs font-mono text-[#F59E0B] hidden sm:inline">
              · Admin Panel
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Menu Tab Admin */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'withdrawals', label: 'Konfirmasi Penarikan', icon: Wallet },
            { id: 'odds', label: 'Peluang Gacha', icon: Sliders },
            { id: 'packages', label: 'Paket Top Up', icon: QrCode },
            { id: 'redeem', label: 'Kode Redeem', icon: Gift },
            { id: 'visuals', label: 'Banner & Popup', icon: Megaphone }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setMsg({ type: '', text: '' });
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                  tab === t.id
                    ? 'bg-white text-[#0B0C0E] border-white'
                    : 'bg-[#121418] text-[#A1A1AA] border-[#262B35] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.5} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {msg.text && (
          <div
            className={`p-3.5 rounded-xl border text-xs ${
              msg.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/15 border-red-500/30 text-red-300'
            }`}
          >
            {msg.text}
          </div>
        )}

        {/* TAB 1: KONFIRMASI PENARIKAN SALDO (NOMOR UTUH + AUDIT MEMBER) */}
        {tab === 'withdrawals' && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold">
              Daftar Pengajuan Penarikan Member
            </h2>

            {withdrawals.length === 0 ? (
              <div className="rounded-2xl bg-[#121418] border border-[#262B35] p-8 text-center text-xs text-[#A1A1AA]">
                Belum ada pengajuan penarikan masuk.
              </div>
            ) : (
              <div className="space-y-3">
                {withdrawals.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-2xl bg-[#121418] border border-[#262B35] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-mono font-semibold text-white tabular-nums">
                          {formatRupiah(w.amount)}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#171A20] border border-[#262B35] text-xs font-mono text-[#F59E0B]">
                          {w.ewallet_type}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                            w.status === 'approved'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : w.status === 'rejected'
                              ? 'bg-red-500/15 text-red-400'
                              : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                          }`}
                        >
                          {w.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-white">{w.ewallet_number}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(w.ewallet_number);
                            setCopiedId(w.id);
                            setTimeout(() => setCopiedId(''), 1500);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#171A20] border border-[#262B35] text-[11px] text-[#A1A1AA] hover:text-white"
                        >
                          {copiedId === w.id ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Salin nomor</span>
                        </button>
                        <span className="text-[#A1A1AA]">· Penerima: {w.account_name}</span>
                      </div>

                      <div className="text-[11px] font-mono text-[#71717A]">
                        Akun: {w.profiles?.email} | Total Top Up:{' '}
                        {formatRupiah(w.profiles?.total_topup || 0)} | Sudah WD:{' '}
                        {formatRupiah(w.profiles?.total_withdrawn || 0)} |{' '}
                        {formatDateTime(w.created_at)}
                      </div>
                    </div>

                    {w.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleWithdrawalDecision(w.id, 'approve')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-[#0B0C0E] text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Setujui (Sudah TF)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleWithdrawalDecision(w.id, 'reject')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-semibold"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Tolak & Refund</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ATUR PELUANG HADIAH (WIN RATE) */}
        {tab === 'odds' && (
          <div className="max-w-2xl rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold">
                Bobot Peluang Kemenangan Gacha
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Angka bobot semakin kecil berarti hadiah semakin sulit didapat
              </p>
            </div>

            <div className="space-y-2.5">
              {prizes.map((p, index) => {
                const pct =
                  totalWeight > 0
                    ? ((Number(p.weight) / totalWeight) * 100).toFixed(2)
                    : '0.00';
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#171A20] border border-[#262B35] flex items-center justify-between gap-3"
                  >
                    <span className="text-sm font-mono font-semibold text-white tabular-nums">
                      {formatRupiah(p.amount)}
                    </span>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-[#F59E0B] tabular-nums">
                        {pct}%
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={p.weight}
                        onChange={(e) => {
                          const next = [...prizes];
                          next[index] = { ...p, weight: e.target.value };
                          setPrizes(next);
                        }}
                        className="w-24 px-3 py-1.5 rounded-lg bg-[#121418] border border-[#262B35] text-xs font-mono text-white text-right"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSaveWeights}
              className="px-5 py-2.5 rounded-xl bg-white text-[#0B0C0E] text-xs font-semibold"
            >
              Simpan perubahan peluang
            </button>
          </div>
        )}

        {/* TAB 3: KELOLA PAKET TOP UP TIKET */}
        {tab === 'packages' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddPackage}
              className="lg:col-span-5 rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-4"
            >
              <h2 className="text-base font-semibold">Tambah Paket Top Up</h2>
              <input
                type="text"
                required
                value={newPkgName}
                onChange={(e) => setNewPkgName(e.target.value)}
                placeholder="Nama paket (mis. Paket Hemat)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={2000}
                  required
                  value={newPkgAmount}
                  onChange={(e) => setNewPkgAmount(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs font-mono text-white"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={newPkgTickets}
                  onChange={(e) => setNewPkgTickets(e.target.value)}
                  placeholder="Jumlah tiket"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs font-mono text-white"
                />
              </div>
              <input
                type="text"
                value={newPkgBadge}
                onChange={(e) => setNewPkgBadge(e.target.value)}
                placeholder="Label opsional (mis. Terlaris)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0B0C0E] text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah paket</span>
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl bg-[#121418] border border-[#262B35] divide-y divide-[#262B35]">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="p-4 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{pkg.name}</div>
                    <div className="font-mono text-[#F59E0B]">
                      {formatRupiah(pkg.amount)} → {pkg.tickets} Tiket
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePackage(pkg.id)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-500/15"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: KELOLA KODE REDEEM */}
        {tab === 'redeem' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateRedeem}
              className="lg:col-span-5 rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-4"
            >
              <h2 className="text-base font-semibold">Buat Kode Redeem Baru</h2>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="Kode promo (mis. AUREXFREE)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs font-mono text-white uppercase"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  required
                  value={newCodeTickets}
                  onChange={(e) => setNewCodeTickets(e.target.value)}
                  placeholder="Hadiah tiket"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs font-mono text-white"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={newCodeMaxUses}
                  onChange={(e) => setNewCodeMaxUses(e.target.value)}
                  placeholder="Kuota klaim"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs font-mono text-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-white text-[#0B0C0E] text-xs font-semibold"
              >
                Buat kode redeem
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl bg-[#121418] border border-[#262B35] divide-y divide-[#262B35]">
              {redeemCodes.map((rc) => (
                <div
                  key={rc.id}
                  className="p-4 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-mono font-semibold text-white">{rc.code}</div>
                    <div className="text-[#A1A1AA] font-mono">
                      +{rc.tickets_reward} Tiket · Terpakai {rc.used_count}/{rc.max_uses}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: BANNER SLIDER & POPUP UPDATE */}
        {tab === 'visuals' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Pengaturan Popup Pasca Login */}
            <form
              onSubmit={handleSavePopup}
              className="lg:col-span-6 rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Popup Informasi Update</h2>
                <label className="inline-flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={popupEnabled}
                    onChange={(e) => setPopupEnabled(e.target.checked)}
                    className="accent-white"
                  />
                  <span>{popupEnabled ? 'Aktif' : 'Nonaktif'}</span>
                </label>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={popupBannerUrl}
                  onChange={(e) => setPopupBannerUrl(e.target.value)}
                  placeholder="URL banner balok (16:9)"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#171A20] border border-[#262B35] text-xs font-mono text-white"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#171A20] border border-[#262B35] text-xs cursor-pointer shrink-0">
                  {uploadingAsset ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Unggah</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadImage(e.target.files?.[0], setPopupBannerUrl)
                    }
                  />
                </label>
              </div>

              <input
                type="text"
                required
                value={popupTitle}
                onChange={(e) => setPopupTitle(e.target.value)}
                placeholder="Judul popup"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-sm text-white"
              />

              <textarea
                rows={4}
                required
                value={popupContent}
                onChange={(e) => setPopupContent(e.target.value)}
                placeholder="Deskripsi info update di bawah banner..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs text-white"
              />

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-white text-[#0B0C0E] text-xs font-semibold"
              >
                Simpan popup update
              </button>
            </form>

            {/* Kelola Banner Slider Dashboard */}
            <div className="lg:col-span-6 rounded-2xl bg-[#121418] border border-[#262B35] p-6 space-y-4">
              <h2 className="text-base font-semibold">Banner Slider Dashboard</h2>

              <form onSubmit={handleAddBanner} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newBannerUrl}
                    onChange={(e) => setNewBannerUrl(e.target.value)}
                    placeholder="URL gambar banner promo"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#171A20] border border-[#262B35] text-xs font-mono text-white"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#171A20] border border-[#262B35] text-xs cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e.target.files?.[0], setNewBannerUrl)
                      }
                    />
                  </label>
                </div>

                <input
                  type="text"
                  value={newBannerTitle}
                  onChange={(e) => setNewBannerTitle(e.target.value)}
                  placeholder="Judul banner (opsional)"
                  className="w-full px-3 py-2 rounded-xl bg-[#171A20] border border-[#262B35] text-xs text-white"
                />

                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-white text-[#0B0C0E] text-xs font-semibold"
                >
                  Pasang banner baru
                </button>
              </form>

              <div className="divide-y divide-[#262B35] pt-2">
                {banners.map((bn) => (
                  <div
                    key={bn.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="truncate">{bn.title || bn.image_url}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('site_banners').delete().eq('id', bn.id);
                        loadAllAdmin();
                      }}
                      className="text-red-400 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
