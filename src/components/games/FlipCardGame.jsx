import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Layers, Ticket } from 'lucide-react';
import { formatRupiah } from '../../utils/formatters';

export default function FlipCardGame({
  tickets,
  spinning,
  onPlay,
  lastBatchResults
}) {
  const [pickedCard, setPickedCard] = useState(0);
  const cards = ['Kartu A', 'Kartu B', 'Kartu C', 'Kartu D'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-white">
            Flip Card
          </h3>
          <p className="text-xs text-[#A1A1AA]">
            Pilih 1 dari 4 kartu tertutup lalu balik kartu untuk klaim saldo di baliknya
          </p>
        </div>
        <span className="text-xs font-mono text-[#F59E0B]">
          Pilihan: {cards[pickedCard]}
        </span>
      </div>

      {/* 4 Kartu */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {cards.map((title, idx) => {
          const isPicked = pickedCard === idx;
          const resultForCard =
            idx === pickedCard ? lastBatchResults?.[0] : null;

          return (
            <motion.button
              key={title}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setPickedCard(idx)}
              className={`aspect-[3/4] rounded-2xl p-4 border flex flex-col items-center justify-between text-center transition-colors ${
                isPicked
                  ? 'bg-[#1E222A] border-white'
                  : 'bg-[#121418] border-[#262B35] hover:border-[#52525B]'
              }`}
            >
              <span className="text-[11px] font-mono text-[#A1A1AA]">{title}</span>

              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                  resultForCard
                    ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                    : isPicked
                    ? 'bg-white text-[#0B0C0E]'
                    : 'bg-[#171A20] text-[#71717A]'
                }`}
              >
                <Layers className="w-5 h-5" strokeWidth={1.5} />
              </div>

              {resultForCard ? (
                <span className="text-sm font-mono font-semibold text-[#F59E0B] tabular-nums">
                  {formatRupiah(resultForCard.amount)}
                </span>
              ) : (
                <span className="text-xs font-medium text-white">
                  {isPicked ? 'Terpilih' : 'Tertutup'}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Tombol Balik 1x & 5x */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={spinning || tickets < 1}
          onClick={() => onPlay('Flip Card', 1)}
          className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:opacity-40 text-[#0B0C0E] text-sm font-semibold transition-colors"
        >
          <Ticket className="w-4 h-4" strokeWidth={1.75} />
          <span>{spinning ? 'Membalik kartu...' : 'Balik 1x (1 Tiket)'}</span>
        </button>

        <button
          type="button"
          disabled={spinning || tickets < 5}
          onClick={() => onPlay('Flip Card', 5)}
          className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#1E222A] hover:bg-[#272C36] border border-[#F59E0B]/40 disabled:opacity-40 text-[#F59E0B] text-sm font-semibold transition-colors"
        >
          <Ticket className="w-4 h-4" strokeWidth={1.75} />
          <span>{spinning ? 'Memproses 5x...' : 'Balik 5x Sekaligus (5 Tiket)'}</span>
        </button>
      </div>
    </div>
  );
}
