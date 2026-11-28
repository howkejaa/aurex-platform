export function formatRupiah(amount) {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function maskPhone(num) {
  const clean = String(num || '').replace(/\s+/g, '');
  if (clean.length < 7) return '08**';
  return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
}
