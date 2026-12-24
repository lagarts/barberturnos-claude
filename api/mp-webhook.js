// POST /api/mp-webhook  ← Mercado Pago avisa acá cuando cambia una suscripción o se cobra una cuota.
// Nunca se confía en lo que dice el aviso: siempre se consulta el dato real a Mercado Pago con el token privado.
const crypto = require('crypto');
const { env, db, mp, send, isUuid, money } = require('./_lib');

const GRACE_MS = 3 * 864e5;     // 3 días de gracia si el cobro se demora
const DAY = 864e5;

function validSignature(req, dataId) {
  const secret = env('MP_WEBHOOK_SECRET');
  if (!secret) return true;                                  // sin secreto configurado: se confía solo en la consulta a MP
  const sig = String(req.headers['x-signature'] || ''), reqId = String(req.headers['x-request-id'] || '');
  const ts = (/(?:^|,)\s*ts=([^,]+)/.exec(sig) || [])[1], v1 = (/(?:^|,)\s*v1=([^,]+)/.exec(sig) || [])[1];
  if (!ts || !v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? String(dataId).toLowerCase() : String(dataId);
  const manifest = 'id:' + id + ';request-id:' + reqId + ';ts:' + ts + ';';
  const mine = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  const a = Buffer.from(mine), b = Buffer.from(v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function saveSub(userId, pre) {
  await db('subscriptions?on_conflict=user_id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: {
    user_id: userId, mp_preapproval_id: pre.id, status: pre.status,
    next_payment_date: pre.next_payment_date || null, payer_email: pre.payer_email || null, updated_at: new Date().toISOString()
  } });
}

async function onPreapproval(id) {
  const pre = await mp('/preapproval/' + encodeURIComponent(id));
  const uid = pre && pre.external_reference;
  if (!isUuid(uid)) return 'sin_referencia';
  const prof = (await db('profiles?id=eq.' + uid + '&select=id'))[0];
  if (!prof) return 'sin_perfil';
  const cur = (await db('subscriptions?user_id=eq.' + uid + '&select=mp_preapproval_id'))[0];
  // un aviso de una suscripción vieja (ya reemplazada) no debe pisar la actual, salvo que esté autorizada
  if (cur && cur.mp_preapproval_id && cur.mp_preapproval_id !== pre.id && pre.status !== 'authorized') return 'suscripcion_vieja';
  await saveSub(uid, pre);
  return 'ok:' + pre.status;
}

async function onAuthorizedPayment(id) {
  const ap = await mp('/authorized_payments/' + encodeURIComponent(id));
  if (!ap || ap.status !== 'processed' || !ap.payment || ap.payment.status !== 'approved') return 'sin_aprobar';
  const pre = await mp('/preapproval/' + encodeURIComponent(ap.preapproval_id));
  const uid = pre && pre.external_reference;
  if (!isUuid(uid)) return 'sin_referencia';
  const prof = (await db('profiles?id=eq.' + uid + '&select=paid_until,trial_end'))[0];
  if (!prof) return 'sin_perfil';

  // idempotente: Mercado Pago puede avisar dos veces el mismo cobro
  const ins = await db('payments?on_conflict=mp_id', { method: 'POST', prefer: 'resolution=ignore-duplicates,return=representation', body: {
    user_id: uid, ts: Date.parse(ap.date_created) || Date.now(), method: 'Mercado Pago', amount: money(ap.transaction_amount), mp_id: 'ap-' + id
  } });
  if (!ins || !ins.length) return 'duplicado';

  const now = Date.now(), next = Date.parse(pre.next_payment_date) || 0;
  const periodEnd = next > now + 10 * DAY ? next : now + 30 * DAY;      // si MP todavía no actualizó la fecha, 30 días
  const paid = Math.max(Date.parse(prof.paid_until) || 0, periodEnd + GRACE_MS);
  await db('profiles?id=eq.' + uid, { method: 'PATCH', prefer: 'return=minimal', body: { paid_until: new Date(paid).toISOString() } });
  await saveSub(uid, pre);
  return 'cobro_ok';
}

module.exports = async (req, res) => {
  if (req.method !== 'POST' && req.method !== 'GET') return send(res, 405, { error: 'method' });
  const q = req.query || {}, body = (req.body && typeof req.body === 'object') ? req.body : {};
  const type = String(q.type || q.topic || body.type || body.topic || '');
  const dataId = String((body.data && body.data.id) || q['data.id'] || q.id || '');
  if (!dataId) return send(res, 200, { ok: true, ignored: 'sin_id' });
  try {
    // Si el aviso trae firma, tiene que ser válida. Si no la trae (avisos configurados al crear la suscripción),
    // se acepta igual: cada dato se vuelve a pedir a Mercado Pago, así que un aviso falso no otorga nada.
    if (req.headers['x-signature'] && !validSignature(req, String(q['data.id'] || dataId))) return send(res, 401, { error: 'firma' });
    let r = 'ignorado:' + type;
    if (type === 'subscription_preapproval' || type === 'preapproval') r = await onPreapproval(dataId);
    else if (type === 'subscription_authorized_payment' || type === 'authorized_payment') r = await onAuthorizedPayment(dataId);
    console.log('mp-webhook', type, dataId, r);
    return send(res, 200, { ok: true, result: r });
  } catch (e) {
    console.error('mp-webhook', type, dataId, e && e.message);
    return send(res, 500, { error: 'reintentar' });          // MP vuelve a intentar más tarde
  }
};
