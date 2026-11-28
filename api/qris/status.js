import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method tidak diizinkan' });
  }

  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const dipayApiKey = process.env.DIPAYUK_API_KEY;

    const invoiceId = req.query?.id;
    if (!invoiceId) {
      return res.status(400).json({ error: 'ID tagihan wajib diisi' });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const { data: localInv } = await supabaseAdmin
      .from('topup_invoices')
      .select('*')
      .eq('dipay_invoice_id', invoiceId)
      .maybeSingle();

    if (!localInv) {
      return res.status(404).json({ error: 'Tagihan tidak ditemukan' });
    }

    if (localInv.status === 'paid') {
      return res.status(200).json({
        status: 'paid',
        tickets_granted: localInv.tickets_granted
      });
    }

    const query = new URLSearchParams({
      apikey: dipayApiKey,
      id: invoiceId
    });

    const dipayRes = await fetch(`https://www.dipayuk.com/api/status?${query.toString()}`);
    const dipayJson = await dipayRes.json();

    if (!dipayRes.ok || dipayJson.error) {
      return res.status(200).json({ status: localInv.status });
    }

    if (dipayJson.status === 'paid' && !dipayJson.sandbox) {
      await supabaseAdmin.rpc('fulfill_aurex_topup', {
        p_dipay_id: dipayJson.id,
        p_ref_code: dipayJson.ref
      });
      return res.status(200).json({
        status: 'paid',
        tickets_granted: localInv.tickets_granted
      });
    }

    if (dipayJson.status === 'expired') {
      await supabaseAdmin
        .from('topup_invoices')
        .update({ status: 'expired' })
        .eq('id', localInv.id);
    }

    return res.status(200).json({ status: dipayJson.status || localInv.status });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Gagal memeriksa status' });
  }
}
