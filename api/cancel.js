// POST /api/cancel  → el dueño cancela el cobro automático (su cuenta sigue activa hasta lo ya pagado).
const { db, mp, userFromRequest, send } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  try {
    const user = await userFromRequest(req);
    if (!user) return send(res, 401, { error: 'auth' });
    const sub = (await db('subscriptions?user_id=eq.' + user.id + '&select=mp_preapproval_id,status'))[0];
    if (!sub || !sub.mp_preapproval_id) return send(res, 404, { error: 'no_subscription' });
    if (sub.status !== 'cancelled') await mp('/preapproval/' + encodeURIComponent(sub.mp_preapproval_id), { method: 'PUT', body: { status: 'cancelled' } });
    await db('subscriptions?user_id=eq.' + user.id, { method: 'PATCH', prefer: 'return=minimal', body: { status: 'cancelled', updated_at: new Date().toISOString() } });
    return send(res, 200, { ok: true });
  } catch (e) {
    console.error('cancel', e && e.message);
    return send(res, 502, { error: 'mercadopago' });
  }
};
