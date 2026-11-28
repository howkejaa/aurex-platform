import React, { useState, useEffect } from 'react';
import { X, AlertCircle, CheckCircle2, Loader2, Gift } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export default function AuthModal({ initialMode = 'register', onClose }) {
  const [mode, setMode] = useState(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('ref');
    if (refParam) {
      setReferralCode(refParam.toUpperCase());
      setMode('register');
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg('Koneksi database belum dikonfigurasi.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith('@gmail.com')) {
      setErrorMsg('Pendaftaran dan akses hanya menggunakan alamat @gmail.com.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });
        if (error) throw error;
        onClose();
      } else {
        if (displayName.trim().length < 2) {
          throw new Error('Nama tampilan minimal 2 karakter.');
        }

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              display_name: displayName.trim(),
              referral_code: referralCode.trim().toUpperCase()
            }
          }
        });

        if (error) throw error;

        if (data?.session) {
          onClose();
        } else {
          setInfoMsg(
            `Tautan aktivasi telah dikirim ke ${cleanEmail}. Buka Gmail Anda dan klik tautan verifikasi untuk langsung menerima 3 Tiket Gratis.`
          );
        }
      }
    } catch (err) {
      setErrorMsg(
        err.message === 'Invalid login credentials'
          ? 'Email Gmail atau kata sandi salah.'
          : err.message || 'Terjadi kendala saat memproses akun.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#121418] border border-[#262B35] p-6 sm:p-8 space-y-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <img
              src="/logo.png"
              alt="AUREX"
              className="h-8 w-auto max-w-[160px] object-contain"
            />
            <p className="text-xs text-[#A1A1AA]">
              {mode === 'login'
                ? 'Masuk ke brankas & ruang permainan Anda'
                : 'Daftar dengan Gmail untuk klaim 3 Tiket Gratis'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-[#1E222A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Switcher Masuk / Daftar */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-[#171A20] border border-[#262B35]">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
              setInfoMsg('');
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-white text-[#0B0C0E]'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Daftar baru
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
              setInfoMsg('');
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-white text-[#0B0C0E]'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Masuk akun
          </button>
        </div>

        {mode === 'register' && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 flex items-center gap-2.5 text-xs text-[#FBBF24]">
            <Gift className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>Bonus 3 Tiket Gratis otomatis masuk setelah verifikasi Gmail</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#D4D4D8]">
                Nama panggilan
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nama Anda"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-sm text-white focus:outline-none focus:border-white"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#D4D4D8]">
              Alamat Gmail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="namaanda@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-sm font-mono text-white focus:outline-none focus:border-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#D4D4D8]">
              Kata sandi
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-sm text-white focus:outline-none focus:border-white"
            />
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A1A1AA]">
                Kode referral teman (opsional)
              </label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="Contoh: AUR12AB34"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#171A20] border border-[#262B35] text-xs font-mono text-white focus:outline-none focus:border-white"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:opacity-50 text-[#0B0C0E] text-sm font-semibold transition-colors"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {mode === 'login' ? 'Masuk ke AUREX' : 'Daftar & Klaim 3 Tiket Gratis'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
