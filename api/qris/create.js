import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method tidak diizinkan' });
  }

  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const dipayApiKey = process.env.DIPAYUK_API_KEY;

    if (!supabaseUrl || !serviceRoleKey || !dipayApiKey) {
      return res.status(500).json({ error: 'Konfigurasi server QRIS belum lengkap' });
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) {
      return res.status(401).json({ error: 'Token sesi tidak ditemukan' });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData?.user) {
      return res.status(401).json({ error: 'Sesi pengguna tidak valid' });
    }

    const user = userData.user;
    const { package_id } = req.body || {};

    const { data: pkg, error: pkgErr } = await supabaseAdmin
      .from('topup_packages')
      .select('*')
      .eq('id', package_id)
      .eq('is_active', true)
      .single();

    if (pkgErr || !pkg) {
      return res.status(404).json({ error: 'Paket top up tidak ditemukan' });
    }

    const refCode = `AUR-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const callbackUrl = `${proto}://${host}/api/qris/webhook`;

    const query = new URLSearchParams({
      apikey: dipayApiKey,
      amount: String(pkg.amount),
      ref: refCode,
      note: `Topup ${pkg.tickets} Tiket AUREX`,
      callback_url: callbackUrl,
      fee_by: 'merchant',
      qris_type: 'qris'
    });

    const dipayRes = await fetch(`https://www.dipayuk.com/api/create?${query.toString()}`);
    const dipayJson = await dipayRes.json();

    if (!dipayRes.ok || dipayJson.error) {
      return res.status(400).json({
        error: dipayJson.error || 'Gagal membuat tagihan QRIS di Dipayuk'
      });
    }

    const { data: savedInvoice, error: insertErr } = await supabaseAdmin
      .from('topup_invoices')
      .insert({
        user_id: user.id,
        package_id: pkg.id,
        ref_code: refCode,
        dipay_invoice_id: dipayJson.id,
        amount: Number(dipayJson.amount || pkg.amount),
        total_amount: Number(dipayJson.total || pkg.amount),
        unique_code: Number(dipayJson.unique_code || 0),
        tickets_granted: pkg.tickets,
        qris_image: dipayJson.qris_image,
        pay_url: dipayJson.pay_url,
        status: 'pending',
        expires_at: dipayJson.expires_at || null
      })
      .select()
      .single();

    if (insertErr) {
      return res.status(500).json({ error: 'Gagal menyimpan tagihan transaksi' });
    }

    return res.status(200).json({ invoice: savedInvoice });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Kesalahan server internal' });
  }
}
