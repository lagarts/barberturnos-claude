// POST /api/subscribe  → crea la suscripción mensual en Mercado Pago y devuelve el link para pagar.
// Si al dueño le quedan días de mes gratis, el primer cobro se programa para cuando termine.
const { env, db, mp, userFromRequest, send } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  try {
    const user = await userFromRequest(req);
    if (!user) return send(res, 401, { error: 'auth' });
    const site = env('SITE_URL').replace(/\/$/, '');
    if (!/^https:\/\//.test(site) || !env('MP_ACCESS_TOKEN')) return send(res, 500, { error: 'config' });

    const prof = (await db('profiles?id=eq.' + user.id + '&select=trial_end'))[0];
    if (!prof) return send(res, 404, { error: 'profile' });
    const old = (await db('subscriptions?user_id=eq.' + user.id + '&select=status'))[0];
    if (old && old.status === 'authorized') return send(res, 409, { error: 'already_active' });

    const price = Number(env('MP_PRICE') || 15000);
    const rec = { frequency: 1, frequency_type: 'months', transaction_amount: price, currency_id: 'ARS' };
    const trialEnd = Date.parse(prof.trial_end);
    if (trialEnd > Date.now() + 3600 * 1000) rec.start_date = new Date(trialEnd).toISOString();

    const pre = await mp('/preapproval', { method: 'POST', body: {
      reason: 'Barber Turnos - suscripcion mensual',
      external_reference: user.id,
      payer_email: user.email,
      auto_recurring: rec,
      back_url: site + '/?pago=ok',
      notification_url: site + '/api/mp-webhook',
      status: 'pending'
    } });

    await db('subscriptions?on_conflict=user_id', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: {
      user_id: user.id, mp_preapproval_id: pre.id, status: 'pending', next_payment_date: null, payer_email: user.email, updated_at: new Date().toISOString()
    } });
    return send(res, 200, { init_point: pre.init_point });
  } catch (e) {
    console.error('subscribe', e && e.message);
    return send(res, 502, { error: 'mercadopago' });
  }
};
