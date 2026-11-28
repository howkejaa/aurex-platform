import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Unlock, Ticket } from 'lucide-react';
import { formatRupiah } from '../../utils/formatters';

export default function MysteryVaultGame({
  tickets,
  spinning,
  onPlay,
  lastBatchResults
}) {
  const [selectedVault, setSelectedVault] = useState(0);

  const vaults = ['01', '02', '03', '04', '05', '06'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-white">
            Mystery Vault
          </h3>
          <p className="text-xs text-[#A1A1AA]">
            Pilih nomor brankas target lalu buka kunci untuk mengungkap hadiah saldo
          </p>
        </div>
        <span className="text-xs font-mono text-[#F59E0B] tabular-nums">
          Brankas terpilih: #{vaults[selectedVault]}
        </span>
      </div>

      {/* Grid 6 Pintu Brankas */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
        {vaults.map((code, idx) => {
          const isSelected = selectedVault === idx;
          const revealedPrize = lastBatchResults?.[idx];

          return (
            <motion.button
              key={code}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedVault(idx)}
              className={`relative rounded-2xl p-5 border text-left transition-colors min-w-0 ${
                isSelected
                  ? 'bg-[#1E222A] border-white'
                  : 'bg-[#121418] border-[#262B35] hover:border-[#52525B]'
              }`}
            >
              <div className="flex items-center justify-between mb-5">
                <span className="text-xs font-mono text-[#A1A1AA] tabular-nums">
                  Vault {code}
                </span>
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    revealedPrize
                      ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                      : isSelected
                      ? 'bg-white text-[#0B0C0E]'
                      : 'bg-[#171A20] text-[#A1A1AA]'
                  }`}
                >
                  {revealedPrize ? (
                    <Unlock className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <Lock className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </div>
              </div>

              {revealedPrize ? (
                <div className="space-y-0.5">
                  <span className="text-[11px] text-[#A1A1AA] block">Terbuka</span>
                  <span className="text-base font-mono font-semibold text-[#F59E0B] tabular-nums block">
                    {formatRupiah(revealedPrize.amount)}
                  </span>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <span className="text-sm font-medium text-white block">
                    {isSelected ? 'Siap dibuka' : 'Terkunci'}
                  </span>
                  <span className="text-[11px] text-[#71717A] block">
                    Ketuk untuk pilih
                  </span>
                </div>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Tombol Aksi Main 1x & Main 5x */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          disabled={spinning || tickets < 1}
          onClick={() => onPlay('Mystery Vault', 1)}
          className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:opacity-40 text-[#0B0C0E] text-sm font-semibold transition-colors"
        >
          <Ticket className="w-4 h-4" strokeWidth={1.75} />
          <span>{spinning ? 'Membuka brankas...' : 'Buka 1x (1 Tiket)'}</span>
        </button>

        <button
          type="button"
          disabled={spinning || tickets < 5}
          onClick={() => onPlay('Mystery Vault', 5)}
          className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#1E222A] hover:bg-[#272C36] border border-[#F59E0B]/40 disabled:opacity-40 text-[#F59E0B] text-sm font-semibold transition-colors"
        >
          <Ticket className="w-4 h-4" strokeWidth={1.75} />
          <span>{spinning ? 'Memproses 5x...' : 'Buka 5x Sekaligus (5 Tiket)'}</span>
        </button>
      </div>
    </div>
  );
}
