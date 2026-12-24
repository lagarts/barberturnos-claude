// Utilidades compartidas por las funciones de Vercel (los archivos que empiezan con "_" no son endpoints).
const crypto = require('crypto');

const env = n => (process.env[n] || '').trim();
const sbUrl = () => env('SUPABASE_URL').replace(/\/$/, '');

function sbHeaders(extra, key) {
  const k = key || env('SUPABASE_SERVICE_ROLE_KEY');
  const h = Object.assign({ apikey: k, 'Content-Type': 'application/json' }, extra || {});
  if (k.startsWith('eyJ') && !h.Authorization) h.Authorization = 'Bearer ' + k;   // clave "legacy" (JWT)
  return h;
}

// Llamada a la base con permisos de servidor (salta las reglas RLS: solo se usa acá, nunca en el navegador).
async function db(path, opts) {
  opts = opts || {};
  const r = await fetch(sbUrl() + '/rest/v1/' + path, {
    method: opts.method || 'GET',
    headers: sbHeaders(opts.prefer ? { Prefer: opts.prefer } : {}),
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
  });
  const t = await r.text();
  if (!r.ok) throw new Error('supabase ' + r.status + ' ' + t.slice(0, 300));
  return t ? JSON.parse(t) : null;
}

// Quién está llamando: valida el token de sesión del dueño contra Supabase Auth.
async function userFromRequest(req) {
  const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok) return null;
  const key = env('SUPABASE_ANON_KEY') || env('SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(sbUrl() + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + tok } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? { id: u.id, email: u.email } : null;
}

async function mp(path, opts) {
  opts = opts || {};
  const headers = { Authorization: 'Bearer ' + env('MP_ACCESS_TOKEN'), 'Content-Type': 'application/json' };
  if ((opts.method || 'GET') === 'POST') headers['X-Idempotency-Key'] = crypto.randomUUID();
  const r = await fetch('https://api.mercadopago.com' + path, {
    method: opts.method || 'GET', headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
  });
  const t = await r.text();
  let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) { const er = new Error('mercadopago ' + r.status + ' ' + t.slice(0, 300)); er.status = r.status; throw er; }
  return j;
}

const send = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ''));
const money = n => '$ ' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

module.exports = { env, db, mp, userFromRequest, send, isUuid, money };
