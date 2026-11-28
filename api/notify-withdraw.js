import { createClient } from '@supabase/supabase-js';

function maskPhoneNumber(rawNumber) {
  const clean = String(rawNumber || '').replace(/\s+/g, '');
  if (clean.length < 7) return '08**';
  return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
}

function maskUserName(name) {
  const clean = String(name || 'Member').trim();
  if (clean.length <= 3) return `${clean}***`;
  return `${clean.slice(0, 3)}***`;
}

function formatRupiah(num) {
  return `Rp ${Number(num || 0).toLocaleString('id-ID')}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method tidak diizinkan' });
  }

  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const channelId = process.env.TELEGRAM_CHANNEL_ID;

    if (!supabaseUrl || !serviceRoleKey || !botToken || !channelId) {
      return res.status(200).json({ ok: false, skipped: 'Telegram env belum diatur' });
    }

    const { withdrawal_id } = req.body || {};
    if (!withdrawal_id) {
      return res.status(400).json({ error: 'withdrawal_id wajib diisi' });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const { data: wd } = await supabaseAdmin
      .from('withdrawals')
      .select('*, profiles(display_name)')
      .eq('id', withdrawal_id)
      .maybeSingle();

    if (!wd || wd.telegram_notified) {
      return res.status(200).json({ ok: true, already_sent: true });
    }

    const maskedPhone = maskPhoneNumber(wd.ewallet_number);
    const maskedUser = maskUserName(wd.profiles?.display_name || wd.account_name);
    const maskedReceiver = maskUserName(wd.account_name);

    const text = [
      '<b>PENGAJUAN PENARIKAN SALDO — AUREX</b>',
      '',
      `• <b>Member:</b> ${maskedUser}`,
      `• <b>Jumlah:</b> ${formatRupiah(wd.amount)} (Terima Bersih)`,
      `• <b>E-Wallet:</b> ${wd.ewallet_type}`,
      `• <b>Nomor Tujuan:</b> <code>${maskedPhone}</code>`,
      `• <b>Penerima:</b> ${maskedReceiver}`,
      '• <b>Status:</b> Menunggu Konfirmasi Admin'
    ].join('\n');

    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: channelId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });

    if (tgRes.ok) {
      await supabaseAdmin
        .from('withdrawals')
        .update({ telegram_notified: true })
        .eq('id', wd.id);
    }

    return res.status(200).json({ ok: tgRes.ok });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
