import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles } from 'lucide-react';

export default function UpdatePopupModal({ isOpen, settings, onClose }) {
  if (!isOpen || !settings) return null;

  const hasBanner = Boolean(settings.popup_banner_url?.trim());

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-lg rounded-2xl bg-[#121418] border border-[#262B35] shadow-2xl overflow-hidden"
        >
          {/* Tombol X Penutup Popup */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup informasi"
            className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-[#0B0C0E]/90 border border-[#262B35] text-white hover:bg-white hover:text-[#0B0C0E] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>

          {/* Banner Berbentuk Balok Persegi Panjang */}
          {hasBanner ? (
            <div className="w-full aspect-[16/9] bg-[#171A20] border-b border-[#262B35] overflow-hidden">
              <img
                src={settings.popup_banner_url}
                alt={settings.popup_title}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-full h-36 bg-[#171A20] border-b border-[#262B35] px-6 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#F59E0B] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-mono text-[#F59E0B] block">
                  Informasi platform
                </span>
                <span className="text-sm font-medium text-white truncate block">
                  Pembaruan Resmi AUREX
                </span>
              </div>
            </div>
          )}

          {/* Informasi Update di Bawah Banner */}
          <div className="p-6 space-y-4">
            <div className="space-y-2 min-w-0">
              <h2 className="text-lg sm:text-xl font-semibold text-white leading-snug break-words">
                {settings.popup_title || 'Pembaruan AUREX'}
              </h2>
              <div className="max-h-48 overflow-y-auto pr-1 text-sm text-[#A1A1AA] leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                {settings.popup_content}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white hover:bg-[#E4E4E7] text-[#0B0C0E] text-sm font-semibold transition-colors"
              >
                Mengerti & lanjutkan
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
