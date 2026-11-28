import React, { useState, useEffect } from 'react';
import { Ticket } from 'lucide-react';

const SEGMENTS = [
  { id: 1, label: 'Rp 250', bg: '#171A20', text: '#FAFAFA' },
  { id: 2, label: 'Rp 500', bg: '#222630', text: '#FAFAFA' },
  { id: 3, label: 'Rp 1.000', bg: '#171A20', text: '#FBBF24' },
  { id: 4, label: 'Rp 2.000', bg: '#222630', text: '#FAFAFA' },
  { id: 5, label: 'Rp 5.000', bg: '#171A20', text: '#FBBF24' },
  { id: 6, label: 'Rp 10.000', bg: '#222630', text: '#FAFAFA' },
  { id: 7, label: 'Rp 50.000', bg: '#171A20', text: '#F59E0B' },
  { id: 8, label: 'Rp 100.000', bg: '#F59E0B', text: '#0B0C0E' }
];

export default function FortuneWheelGame({
  tickets,
  spinning,
  onPlay,
  lastBatchResults
}) {
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!lastBatchResults || lastBatchResults.length === 0) return;
    const targetPrize = lastBatchResults[lastBatchResults.length - 1];
    const segIndex = SEGMENTS.findIndex((s) => s.id === targetPrize.prize_id);
    const validIndex = segIndex >= 0 ? segIndex : 0;
    const sliceAngle = 360 / SEGMENTS.length;
    const targetCenterAngle = validIndex * sliceAngle + sliceAngle / 2;

    setRotation((prev) => {
      const currentMod = prev % 360;
      const deltaToTop = (360 - targetCenterAngle - currentMod + 360) % 360;
      return prev + 1440 + deltaToTop;
    });
  }, [lastBatchResults]);

  const sliceDeg = 360 / SEGMENTS.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-white">
            Fortune Wheel
          </h3>
          <p className="text-xs text-[#A1A1AA]">
            Putar roda presisi 8 segmen untuk menentukan nominal saldo yang didapat
          </p>
        </div>
      </div>

      {/* Roda Putar SVG */}
      <div className="relative flex items-center justify-center py-2">
        {/* Penunjuk Atas */}
        <div className="absolute top-0 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-white" />

        <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-full p-2 bg-[#171A20] border border-[#262B35] shadow-2xl">
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full rounded-full"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: 'transform 2.4s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            {SEGMENTS.map((seg, i) => {
              const startAngle = (i * sliceDeg - 90) * (Math.PI / 180);
              const endAngle = ((i + 1) * sliceDeg - 90) * (Math.PI / 180);
              const x1 = 100 + 100 * Math.cos(startAngle);
              const y1 = 100 + 100 * Math.sin(startAngle);
              const x2 = 100 + 100 * Math.cos(endAngle);
              const y2 = 100 + 100 * Math.sin(endAngle);

              const midAngle = i * sliceDeg + sliceDeg / 2;

              return (
                <g key={seg.id}>
                  <path
                    d={`M100,100 L${x1},${y1} A100,100 0 0,1 ${x2},${y2} Z`}
                    fill={seg.bg}
                    stroke="#262B35"
                    strokeWidth="0.8"
                  />
                  <text
                    x="100"
                    y="30"
                    fill={seg.text}
                    fontSize="8.5"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                    textAnchor="middle"
                    transform={`rotate(${midAngle} 100 100)`}
                  >
                    {seg.label}
                  </text>
                </g>
              );
            })}
            <circle cx="100" cy="100" r="18" fill="#0B0C0E" stroke="#FFFFFF" strokeWidth="2" />
          </svg>
        </div>
      </div>

      {/* Tombol Putar 1x & 5x */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={spinning || tickets < 1}
          onClick={() => onPlay('Fortune Wheel', 1)}
          className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:opacity-40 text-[#0B0C0E] text-sm font-semibold transition-colors"
        >
          <Ticket className="w-4 h-4" strokeWidth={1.75} />
          <span>{spinning ? 'Memutar roda...' : 'Putar 1x (1 Tiket)'}</span>
        </button>

        <button
          type="button"
          disabled={spinning || tickets < 5}
          onClick={() => onPlay('Fortune Wheel', 5)}
          className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#1E222A] hover:bg-[#272C36] border border-[#F59E0B]/40 disabled:opacity-40 text-[#F59E0B] text-sm font-semibold transition-colors"
        >
          <Ticket className="w-4 h-4" strokeWidth={1.75} />
          <span>{spinning ? 'Memutar 5x...' : 'Putar 5x Sekaligus (5 Tiket)'}</span>
        </button>
      </div>
    </div>
  );
}
