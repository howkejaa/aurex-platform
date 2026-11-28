import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

export const config = {
  api: {
    bodyParser: false
  }
};

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const dipayApiKey = process.env.DIPAYUK_API_KEY;

    const rawBody = await readRawBody(req);
    const incomingSig = String(req.headers['x-dipay-signature'] || '');
    const expectedSig = crypto
      .createHmac('sha256', dipayApiKey)
      .update(rawBody)
      .digest('hex');

    if (
      incomingSig.length !== expectedSig.length ||
      !crypto.timingSafeEqual(Buffer.from(incomingSig), Buffer.from(expectedSig))
    ) {
      return res.status(401).send('Invalid signature');
    }

    const payload = JSON.parse(rawBody);
    if (payload.status === 'paid' && !payload.sandbox) {
      const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
      await supabaseAdmin.rpc('fulfill_aurex_topup', {
        p_dipay_id: payload.id || null,
        p_ref_code: payload.ref || null
      });
    }

    return res.status(200).send('OK');
  } catch {
    return res.status(500).send('Webhook Error');
  }
}
