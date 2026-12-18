(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
  const fmt = n => money.format(n || 0);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p2 = n => String(n).padStart(2, '0');
  const dayKey = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const parseKey = k => { const a = k.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); };
  const mins = t => p2(Math.floor(t / 60)) + ':' + p2(t % 60);
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SERVICES = [
    { id: 'corte', name: 'Corte', price: 12000, dur: 30 },
    { id: 'cb', name: 'Corte + barba', price: 17000, dur: 60 },
    { id: 'barba', name: 'Barba', price: 8000, dur: 30 },
    { id: 'perfilado', name: 'Perfilado', price: 6000, dur: 30 },
    { id: 'nino', name: 'Corte niño', price: 9000, dur: 30 }
  ];
  const METHODS = [
    { id: 'efectivo', name: 'Efectivo' },
    { id: 'transferencia', name: 'Transferencia' },
    { id: 'tarjeta', name: 'Tarjeta' }
  ];
  const COLORS = ['var(--gold)', 'var(--red)', 'var(--blue)', '#6fbf73', '#a98bd8', '#e8873a', '#4fc3c8', '#d97bb0'];
  const MAX_BARBERS = 8;
  // Posición (en píxeles de cada foto) de los sillones y espejos según la cantidad de barberos
  const LAYOUT = {"1":{"w":562,"h":941,"chairs":[283],"mirrors":[277],"sign":[279,1.0],"logos":[[284,600,162,189]]},"2":{"w":1250,"h":941,"chairs":[395,875],"mirrors":[420,833],"sign":[625,0.62],"logos":[[391,598,162,189],[877,600,150,189]]},"3":{"w":1672,"h":941,"chairs":[395,845,1297],"mirrors":[420,839,1255],"sign":[841,1.0],"logos":[[391,598,162,189],[846,600,162,189],[1299,600,150,189]]},"4":{"w":2094,"h":941,"chairs":[395,845,1267,1719],"mirrors":[420,839,1261,1677],"sign":[1047,1.0],"logos":[[391,598,162,189],[846,600,162,189],[1268,600,162,189],[1721,600,150,189]]},"5":{"w":2516,"h":941,"chairs":[395,845,1267,1689,2141],"mirrors":[420,839,1261,1683,2099],"sign":[1258,1.0],"logos":[[391,598,162,189],[846,600,162,189],[1268,600,162,189],[1690,600,162,189],[2143,600,150,189]]},"6":{"w":2938,"h":941,"chairs":[395,845,1267,1689,2111,2563],"mirrors":[420,839,1261,1683,2105,2521],"sign":[1469,1.0],"logos":[[391,598,162,189],[846,600,162,189],[1268,600,162,189],[1690,600,162,189],[2112,600,162,189],[2565,600,150,189]]},"7":{"w":3360,"h":941,"chairs":[395,845,1267,1689,2111,2533,2985],"mirrors":[420,839,1261,1683,2105,2527,2943],"sign":[1680,1.0],"logos":[[391,598,162,189],[846,600,162,189],[1268,600,162,189],[1690,600,162,189],[2112,600,162,189],[2534,600,162,189],[2987,600,150,189]]},"8":{"w":3782,"h":941,"chairs":[395,845,1267,1689,2111,2533,2955,3407],"mirrors":[420,839,1261,1683,2105,2527,2949,3365],"sign":[1891,1.0],"logos":[[391,598,162,189],[846,600,162,189],[1268,600,162,189],[1690,600,162,189],[2112,600,162,189],[2534,600,162,189],[2956,600,162,189],[3409,600,150,189]]}};
  const svc = id => SERVICES.find(s => s.id === id) || SERVICES[0];
  const DAY_MS = 864e5;
  const TRIAL_DAYS = 30;
  const DAYS = [{ n: 'Lunes', d: 1 }, { n: 'Martes', d: 2 }, { n: 'Miércoles', d: 3 }, { n: 'Jueves', d: 4 }, { n: 'Viernes', d: 5 }, { n: 'Sábado', d: 6 }, { n: 'Domingo', d: 0 }];
  const DAY3 = { 0: 'Dom', 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie', 6: 'Sáb' };
  const DURS = [15, 20, 30, 45, 60, 75, 90, 120];
  const STEPS = [15, 20, 30, 45, 60];
  const durLabel = m => m < 60 ? m + ' min' : (m % 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : Math.floor(m / 60) + ' h');
  const svcOf = (b, id) => (b.services || []).find(s => s.id === id) || (b.services || [])[0] || SERVICES[0];
  const PLANS = {
    mp: { name: 'Mercado Pago', price: '$ 15.000', per: 'por mes', note: 'Pesos argentinos' },
    paypal: { name: 'PayPal', price: 'US$ 10', per: 'por mes', note: 'Dólares' }
  };
  function defaultServices() { return SERVICES.map(x => ({ id: x.id, name: x.name, price: x.price, dur: x.dur, on: true })); }
  function defaultSched(open, close, step) {
    return { step: step || 30, days: [0, 1, 2, 3, 4, 5, 6].map(() => ({ on: true, open: open || 540, close: close || 1200 })) };
  }
  function newBarber(id, name) { return { id: id, name: name, commission: 0, services: defaultServices(), sched: defaultSched() }; }

  /* ---------- almacenamiento ---------- */
  // Con Supabase configurado (config.js) los datos viven en la nube. Sin configurar, la app funciona
  // en modo prueba y guarda todo solo en este navegador (también se usa para la cuenta de ejemplo).
  const CFG = window.BT_CONFIG || {};
  const SB_OK = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && !/TU-PROYECTO|PEGAR/i.test(CFG.SUPABASE_URL + CFG.SUPABASE_ANON_KEY) && window.supabase && window.supabase.createClient);
  const sb = SB_OK ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
  const KEY = 'barberturnos.local.v1';
  let mem = null;
  function loadLocal() {
    try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch (e) {}
    return mem;
  }
  const cdb = { users: {}, shops: {}, session: null };        // datos de la nube (solo en memoria)
  let db = sb ? cdb : (loadLocal() || { users: {}, shops: {}, session: null });
  const isCloud = () => !!sb && db === cdb;
  const cloud = { uid: null, email: null, snap: null, timer: null, busy: false, again: false, failed: 0, poll: null, errAt: 0 };
  function save() {
    if (isCloud()) { queueSync(); return; }
    mem = db; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }

  function slugify(s) {
    s = String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || 'barberia';
  }
  function uniqueSlug(base) {
    const taken = {};
    Object.keys(db.users).forEach(e => { if (db.users[e].slug) taken[db.users[e].slug] = 1; });
    let s = base, i = 2;
    while (taken[s]) { s = base + '-' + i; i++; }
    return s;
  }
  function migrate() {
    Object.keys(db.users).forEach(e => {
      const u = db.users[e];
      if (!u.slug) u.slug = uniqueSlug(slugify(u.shop));
      if (!u.trialEnd) u.trialEnd = Date.now() + TRIAL_DAYS * DAY_MS;
      if (!u.payments) u.payments = [];
      if (u.phone == null) u.phone = '';
      if (u.address == null) u.address = '';
      const s = db.shops[e];
      if (s) {
        if (!s.appts) s.appts = [];
        const H = s.hours || { open: 540, close: 1200, step: 30 };
        s.barbers.forEach(b => {
          if (b.commission == null) b.commission = 0;
          if (!b.services) b.services = defaultServices();
          if (!b.sched) b.sched = defaultSched(H.open, H.close, H.step);
        });
      }
    });
  }
  migrate(); save();

  function hashPw(pw, salt) {
    const s = salt + '|' + pw;
    try {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(b =>
        Array.from(new Uint8Array(b)).map(x => p2(x.toString(16))).join(''));
    } catch (e) {
      return Promise.resolve('p:' + btoa(unescape(encodeURIComponent(s))));
    }
  }
  function newShop(names) {
    return { barbers: names.map((n, i) => newBarber('b' + (i + 1), n)), cuts: [], appts: [] };
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- contexto ---------- */
  let mode = 'owner';          // 'owner' | 'client'
  let ctxEmail = null;
  const user = () => db.users[ctxEmail];
  const shop = () => db.shops[ctxEmail];
  let sel = -1;
  let view = { b: 0, day: dayKey(new Date()), renaming: false, confirm: null };
  let ag = { day: dayKey(new Date()), f: -1, confirm: null };

  const hhmm = ts => { const d = new Date(ts); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  function cutsOf(bid, key) {
    return shop().cuts.filter(c => c.b === bid && dayKey(new Date(c.ts)) === key).sort((a, b) => a.ts - b.ts);
  }
  const sum = list => list.reduce((t, c) => t + c.price, 0);
  function ownerShare(c) {
    const b = shop().barbers.find(x => x.id === c.b);
    const pct = c.pct != null ? c.pct : (b ? (b.commission || 0) : 0);
    return Math.round(c.price * pct / 100);
  }
  const sumOwner = list => list.reduce((t, c) => t + ownerShare(c), 0);

  /* ---------- turnos: horarios libres ---------- */
  function slotsFor(s, bid, key, dur, margin) {
    const b = s.barbers.find(x => x.id === bid), out = [], now = new Date();
    if (!b) return out;
    const cfg = b.sched.days[parseKey(key).getDay()];
    if (!cfg || !cfg.on) return out;                       // ese día no atiende
    const isToday = key === dayKey(now);
    const nowMin = now.getHours() * 60 + now.getMinutes() + (margin || 0);
    const busy = s.appts.filter(a => a.b === bid && a.date === key && a.status !== 'cancelado');
    for (let t = cfg.open; t + dur <= cfg.close; t += b.sched.step) {
      const free = !(isToday && t < nowMin) && busy.every(a => t + dur <= a.start || t >= a.start + a.dur);
      out.push({ t: t, free: free });
    }
    return out;
  }
  function nextFree(s, bid) {
    const b = s.barbers.find(x => x.id === bid);
    const dur = Math.min.apply(null, (b.services || []).map(x => x.dur).concat([120]));
    const d = new Date();
    for (let i = 0; i < 14; i++) {
      const k = dayKey(d);
      const f = slotsFor(s, bid, k, dur, 15).find(x => x.free);
      if (f) return { key: k, t: f.t };
      d.setDate(d.getDate() + 1);
    }
    return null;
  }
  function dayWord(key) {
    if (key === dayKey(new Date())) return 'Hoy';
    const t = new Date(); t.setDate(t.getDate() + 1);
    if (key === dayKey(t)) return 'Mañana';
    return parseKey(key).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric' }).replace('.', '');
  }

  /* ---------- pantallas ---------- */
  const VIEWS = ['v-boot', 'v-auth', 'v-salon', 'v-agenda', 'v-report', 'v-panel', 'v-config', 'v-admin', 'v-barber', 'v-book'];
  function show(id) {
    VIEWS.forEach(v => { const n = $('#' + v); if (n) n.hidden = (v !== id); });
    window.scrollTo(0, 0);
  }
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
  }
  function mountStage(slot) {
    $(slot).appendChild($('#stageblock'));
    requestAnimationFrame(initScroll);
  }
  function clearHash() {
    if (location.hash) { try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) { location.hash = ''; } }
  }

  /* ---------- auth ---------- */
  function setTab(which) {
    const login = which === 'login';
    $('#tab-login').setAttribute('aria-selected', login);
    $('#tab-reg').setAttribute('aria-selected', !login);
    $('#form-login').hidden = !login; $('#form-reg').hidden = login;
  }
  $('#tab-login').onclick = () => setTab('login');
  $('#tab-reg').onclick = () => setTab('reg');

  const setBusy = (btn, on, txt) => { if (!btn) return; if (on) { btn.dataset.t = btn.textContent; btn.textContent = txt || 'Un momento…'; btn.disabled = true; } else { btn.textContent = btn.dataset.t || btn.textContent; btn.disabled = false; } };
  function authMsg(e) {
    const m = String((e && e.message) || e || '');
    if (/already registered|already been registered/i.test(m)) return 'Ya existe una cuenta con ese email. Probá ingresar.';
    if (/invalid login/i.test(m)) return 'Email o contraseña incorrectos.';
    if (/not confirmed/i.test(m)) return 'Falta confirmar tu email. Revisá tu casilla (y el spam).';
    if (/at least \d+ characters|weak/i.test(m)) return 'La contraseña es muy corta o muy simple. Probá con otra.';
    if (/rate limit|too many/i.test(m)) return 'Hiciste muchos intentos. Esperá unos minutos y probá de nuevo.';
    if (/fetch|network|failed/i.test(m)) return 'No pudimos conectarnos. Revisá tu internet y probá de nuevo.';
    return 'No se pudo completar. Probá de nuevo.';
  }
  function say(el, msg, ok) { el.textContent = msg; el.classList.toggle('ok', !!ok); }

  $('#form-reg').addEventListener('submit', e => {
    e.preventDefault();
    const shopName = $('#rg-shop').value.trim(), owner = $('#rg-owner').value.trim();
    const email = $('#rg-email').value.trim().toLowerCase(), pw = $('#rg-pass').value;
    const err = $('#rg-err'); say(err, '');
    if (!shopName || !owner) { say(err, 'Completá el nombre de la barbería y el tuyo.'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say(err, 'El email no parece válido. Revisalo.'); return; }
    if (pw.length < 6) { say(err, 'La contraseña necesita al menos 6 caracteres.'); return; }
    if (sb) { cloudRegister(shopName, owner, email, pw, err, e.target.querySelector('[type=submit]')); return; }
    if (db.users[email]) { say(err, 'Ya existe una cuenta con ese email. Probá ingresar.'); return; }
    const salt = uid();
    hashPw(pw, salt).then(h => {
      db.users[email] = { shop: shopName, owner: owner, salt: salt, hash: h, demo: false, slug: uniqueSlug(slugify(shopName)),
        phone: '', address: '', trialEnd: Date.now() + TRIAL_DAYS * DAY_MS, paidUntil: 0, payments: [] };
      db.shops[email] = newShop(['Barbero 1', 'Barbero 2', 'Barbero 3']);
      db.session = email; save(); enterOwner();
      toast('Cuenta creada. Renombrá a tus barberos desde su caja.');
    });
  });
  $('#form-login').addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#li-email').value.trim().toLowerCase(), pw = $('#li-pass').value, err = $('#li-err'); say(err, '');
    if (sb) { cloudLogin(email, pw, err, e.target.querySelector('[type=submit]')); return; }
    const u = db.users[email];
    if (!u) { say(err, 'No encontramos una cuenta con ese email.'); return; }
    hashPw(pw, u.salt).then(h => {
      if (h !== u.hash) { say(err, 'La contraseña no coincide. Probá de nuevo.'); return; }
      db.session = email; save(); enterOwner();
    });
  });

  /* ---------- cuentas en la nube (Supabase Auth) ---------- */
  async function cloudRegister(shopName, owner, email, pw, err, btn) {
    setBusy(btn, true, 'Creando cuenta…');
    try {
      let slug = slugify(shopName); if (slug.length < 3) slug = 'barberia-' + slug;
      if (/^demo-/.test(slug)) slug = 'b-' + slug;
      const free = await sb.rpc('slug_free', { p_slug: slug });
      if (free.data === false) slug = slug.slice(0, 34) + '-' + Math.random().toString(36).slice(2, 5);
      const r = await sb.auth.signUp({ email: email, password: pw, options: { data: { shop: shopName, owner: owner, slug: slug }, emailRedirectTo: location.origin + location.pathname } });
      if (r.error) { say(err, authMsg(r.error)); return; }
      if (r.data.user && r.data.user.identities && r.data.user.identities.length === 0) { say(err, 'Ya existe una cuenta con ese email. Probá ingresar.'); return; }
      if (!r.data.session) { say(err, 'Te mandamos un email para confirmar la cuenta. Confirmalo y después ingresá.', true); return; }
      await afterLogin(r.data.session);
      toast('Cuenta creada. Tenés 30 días gratis. Renombrá a tus barberos desde su caja.');
    } catch (ex) { say(err, authMsg(ex)); }
    finally { setBusy(btn, false); }
  }
  async function cloudLogin(email, pw, err, btn) {
    setBusy(btn, true, 'Ingresando…');
    try {
      const r = await sb.auth.signInWithPassword({ email: email, password: pw });
      if (r.error) { say(err, authMsg(r.error)); return; }
      await afterLogin(r.data.session);
    } catch (ex) { say(err, authMsg(ex)); }
    finally { setBusy(btn, false); }
  }
  async function afterLogin(session) { await loadCloud(session); enterOwner(); }
  $('#li-forgot').onclick = async () => {
    const email = $('#li-email').value.trim().toLowerCase(), err = $('#li-err');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say(err, 'Escribí tu email arriba y volvé a tocar acá.'); return; }
    try {
      const r = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      say(err, r.error ? authMsg(r.error) : 'Si ese email tiene cuenta, te mandamos un link para elegir una contraseña nueva.', !r.error);
    } catch (ex) { say(err, authMsg(ex)); }
  };
  if (!sb) $('#li-forgot').hidden = true;
  if (sb) {
    sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { $('#rec-bg').hidden = false; const f = $('#rec-pass'); if (f) f.focus(); } });
    $('#rec-form').addEventListener('submit', async e => {
      e.preventDefault();
      const pw = $('#rec-pass').value, err = $('#rec-err');
      if (pw.length < 6) { say(err, 'La contraseña necesita al menos 6 caracteres.'); return; }
      const r = await sb.auth.updateUser({ password: pw });
      if (r.error) { say(err, authMsg(r.error)); return; }
      $('#rec-bg').hidden = true; $('#rec-pass').value = ''; toast('Contraseña actualizada');
    });
  }

  /* ---------- sincronización con Supabase ---------- */
  const toRows = {
    barbers: S => S.barbers.map((b, i) => ({ user_id: cloud.uid, id: b.id, name: b.name, commission: b.commission || 0, pos: i, services: b.services, sched: b.sched })),
    cuts: S => S.cuts.map(c => ({ user_id: cloud.uid, id: c.id, barber_id: c.b, ts: c.ts, service: c.service, price: c.price, method: c.method, client: c.client || '', pct: c.pct == null ? null : c.pct })),
    appts: S => S.appts.map(a => ({ user_id: cloud.uid, id: a.id, barber_id: a.b, day: a.date, start_min: a.start, dur: a.dur, service: a.service, price: a.price, name: a.name, phone: a.phone || '', status: a.status, src: a.src || '' }))
  };
  const fromRow = {
    barbers: r => ({ id: r.id, name: r.name, commission: r.commission, services: r.services, sched: r.sched }),
    cuts: r => ({ id: r.id, b: r.barber_id, ts: Number(r.ts), service: r.service, price: r.price, method: r.method, client: r.client || '', pct: r.pct }),
    appts: r => ({ id: r.id, b: r.barber_id, date: r.day, start: r.start_min, dur: r.dur, service: r.service, price: r.price, name: r.name, phone: r.phone || '', status: r.status, src: r.src || '' })
  };
  const snapOf = rows => { const o = {}; rows.forEach(r => { o[r.id] = JSON.stringify(r); }); return o; };
  const profRow = u => ({ shop: u.shop, owner: u.owner || '', phone: u.phone || '', address: u.address || '', slug: u.slug, logo: u.logo || null });
  function userOf(p, pays) {
    return { shop: p.shop, owner: p.owner, demo: false, isAdmin: !!p.is_admin, lifetime: !!p.lifetime, slug: p.slug, phone: p.phone || '', address: p.address || '', logo: p.logo || undefined,
      trialEnd: p.trial_end ? Date.parse(p.trial_end) : 0, paidUntil: p.paid_until ? Date.parse(p.paid_until) : 0,
      payments: (pays || []).map(x => ({ ts: Number(x.ts), method: x.method, amount: x.amount })) };
  }
  const subOf = r => r ? { status: r.status, next: r.next_payment_date ? Date.parse(r.next_payment_date) : 0 } : null;
  async function fetchAll(table) {
    let out = [], from = 0;
    for (;;) {
      const r = await sb.from(table).select('*').eq('user_id', cloud.uid).order('id').range(from, from + 999);
      if (r.error) throw r.error;
      out = out.concat(r.data); if (r.data.length < 1000) break; from += 1000;
    }
    return out;
  }
  async function loadCloud(session) {
    cloud.uid = session.user.id; cloud.email = String(session.user.email || 'cuenta').toLowerCase(); cloud.snap = null;
    const pr = await sb.from('profiles').select('*').eq('id', cloud.uid).maybeSingle();
    if (pr.error || !pr.data) throw (pr.error || new Error('Sin perfil'));
    const res = await Promise.all([fetchAll('barbers'), fetchAll('cuts'), fetchAll('appts'),
      sb.from('payments').select('*').eq('user_id', cloud.uid).order('ts', { ascending: false }).limit(24),
      sb.from('subscriptions').select('*').eq('user_id', cloud.uid).maybeSingle()]);
    db = cdb; cdb.users = {}; cdb.shops = {};
    cdb.users[cloud.email] = userOf(pr.data, res[3].data);
    cdb.users[cloud.email].sub = subOf(res[4] && res[4].data);
    const S = { barbers: res[0].sort((x, y) => x.pos - y.pos).map(fromRow.barbers), cuts: res[1].map(fromRow.cuts), appts: res[2].map(fromRow.appts) };
    cdb.shops[cloud.email] = S; cdb.session = cloud.email;
    migrate();
    cloud.snap = { barbers: {}, cuts: {}, appts: {}, profile: JSON.stringify(profRow(cdb.users[cloud.email])) };
    // lo que viene del servidor ya está guardado; lo que migrate() sumó (barberos nuevos) se sube
    cloud.snap.cuts = snapOf(toRows.cuts({ cuts: res[1].map(fromRow.cuts) }));
    cloud.snap.appts = snapOf(toRows.appts({ appts: S.appts }));
    cloud.snap.barbers = snapOf(toRows.barbers({ barbers: res[0].map(fromRow.barbers) }));
    if (!S.barbers.length) { S.barbers = newShop(['Barbero 1', 'Barbero 2', 'Barbero 3']).barbers; }
    queueSync();
    clearInterval(cloud.poll); cloud.poll = setInterval(refreshCloud, 30000);
  }
  function stopCloud() { clearInterval(cloud.poll); clearTimeout(cloud.timer); cloud.timer = null; cloud.uid = null; cloud.snap = null; cloud.busy = false; cloud.again = false; }
  function queueSync() {
    if (!cloud.uid || !cloud.snap) return;
    clearTimeout(cloud.timer); cloud.timer = setTimeout(() => { cloud.timer = null; syncNow(); }, 400);
  }
  async function pushProfile() {
    const u = cdb.users[cloud.email], row = profRow(u), j = JSON.stringify(row);
    if (j === cloud.snap.profile) return null;
    const r = await sb.from('profiles').update(row).eq('id', cloud.uid);
    if (r.error) return r.error;
    cloud.snap.profile = j; return null;
  }
  async function syncNow() {
    if (!cloud.uid || !cloud.snap) return;
    if (cloud.busy) { cloud.again = true; return; }
    cloud.busy = true;
    let retry = false;
    try {
      const S = cdb.shops[cloud.email];
      for (const t of ['barbers', 'cuts', 'appts']) {
        const rows = toRows[t](S), snap = cloud.snap[t], cur = {}, up = [];
        rows.forEach(r => { const j = JSON.stringify(r); cur[r.id] = 1; if (snap[r.id] !== j) up.push([r, j]); });
        const del = Object.keys(snap).filter(id => !cur[id]);
        for (let i = 0; i < up.length; i += 300) {
          const part = up.slice(i, i + 300);
          const r = await sb.from(t).upsert(part.map(x => x[0]), { onConflict: 'user_id,id' });
          if (r.error) throw r.error;
          part.forEach(x => { snap[x[0].id] = x[1]; });
        }
        for (let i = 0; i < del.length; i += 100) {
          const part = del.slice(i, i + 100);
          const r = await sb.from(t).delete().eq('user_id', cloud.uid).in('id', part);
          if (r.error) throw r.error;
          part.forEach(id => { delete snap[id]; });
        }
      }
      const pe = await pushProfile(); if (pe) throw pe;
      cloud.failed = 0;
    } catch (ex) {
      cloud.failed++;
      if (ex && (ex.code === '42501' || /row-level security/i.test(ex.message || ''))) {
        if (Date.now() - cloud.errAt > 20000) { cloud.errAt = Date.now(); toast('Tu suscripción venció: los cambios nuevos no se guardan.'); }
        gate();
      } else {
        retry = true;
        if (Date.now() - cloud.errAt > 20000) { cloud.errAt = Date.now(); toast('No se pudo guardar. Reintentando…'); }
      }
    } finally {
      cloud.busy = false;
      if (cloud.again) { cloud.again = false; queueSync(); }
      else if (retry && cloud.uid) { clearTimeout(cloud.timer); cloud.timer = setTimeout(() => { cloud.timer = null; syncNow(); }, Math.min(30000, 3000 * cloud.failed)); }
    }
  }
  async function refreshCloud(force) {
    if (!cloud.uid || !cloud.snap || cloud.busy || cloud.timer || (document.hidden && !force)) return;
    if (!$('#sheet-bg').hidden || !$('#sheet2-bg').hidden) return;
    try {
      const res = await Promise.all([sb.from('profiles').select('*').eq('id', cloud.uid).maybeSingle(), fetchAll('appts'),
        sb.from('payments').select('*').eq('user_id', cloud.uid).order('ts', { ascending: false }).limit(24),
        sb.from('subscriptions').select('*').eq('user_id', cloud.uid).maybeSingle()]);
      if (cloud.busy || cloud.timer || !cloud.uid || res[0].error || !res[0].data) return;
      const u = cdb.users[cloud.email], S = cdb.shops[cloud.email];
      let changed = false;
      const nu = userOf(res[0].data, res[2].data);
      if (nu.trialEnd !== u.trialEnd || nu.paidUntil !== u.paidUntil || nu.lifetime !== u.lifetime || nu.payments.length !== u.payments.length) { u.trialEnd = nu.trialEnd; u.paidUntil = nu.paidUntil; u.lifetime = nu.lifetime; u.payments = nu.payments; changed = true; }
      const nsub = subOf(res[3] && res[3].data);
      if (JSON.stringify(nsub) !== JSON.stringify(u.sub || null)) { u.sub = nsub; changed = true; }
      const na = res[1].map(fromRow.appts), ns = snapOf(toRows.appts({ appts: na })), os = cloud.snap.appts;
      const ks = Object.keys(ns);
      if (ks.length !== Object.keys(os).length || ks.some(k => ns[k] !== os[k])) { S.appts = na; cloud.snap.appts = ns; changed = true; }
      if (changed) { gate(); refreshCurrent(); }
    } catch (ex) { /* sin conexión: se reintenta en el próximo ciclo */ }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshCloud(); });
  window.addEventListener('pagehide', () => { if (cloud.timer) { clearTimeout(cloud.timer); cloud.timer = null; syncNow(); } });
  async function signOut() {
    if (sb && db === cdb) {
      if (cloud.timer) { clearTimeout(cloud.timer); cloud.timer = null; try { await syncNow(); } catch (e) {} }
      try { await sb.auth.signOut(); } catch (e) {}
      stopCloud(); cdb.users = {}; cdb.shops = {}; cdb.session = null;
    } else { db.session = null; save(); if (sb) db = cdb; }
    mode = 'owner'; sel = -1; setLight(-1); show('v-auth');
  }

  document.addEventListener('click', e => {
    if (e.target.closest('.js-out')) {
      closePay(); signOut(); return;
    }
    const g = e.target.closest('[data-go]');
    if (g) { go(g.dataset.go); return; }
    if (e.target.closest('[data-copy]')) { copyLink(); return; }
    if (e.target.closest('[data-preview]')) { location.hash = 'reservar-' + user().slug; return; }
  });

  /* ---------- link para clientes ---------- */
  const linkUrl = () => location.href.split('#')[0] + '#reservar-' + user().slug;
  function renderLinks() {
    const url = linkUrl();
    $$('[data-link]').forEach(el => {
      el.innerHTML = '<div><span class="label">Link para tus clientes</span>' +
        '<p class="fine" style="margin-top:4px">Compartilo por WhatsApp o ponelo en tu Instagram. Tus clientes ven los sillones, eligen barbero y sacan turno.</p></div>' +
        '<div class="linkurl" id="linkurl-' + (el.closest('section').id) + '">' + esc(url) + '</div>' +
        '<div class="acts2"><button class="btn btn-gold btn-sm" data-copy type="button">Copiar link</button>' +
        '<button class="btn btn-ghost btn-sm" data-preview type="button">Ver como cliente</button></div>';
    });
  }
  function copyLink() {
    const url = linkUrl();
    const fallback = () => {
      const box = $('#' + 'linkurl-' + (!$('#v-salon').hidden ? 'v-salon' : 'v-agenda'));
      if (box) { const r = document.createRange(); r.selectNodeContents(box); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      toast('Link seleccionado. Mantené apretado para copiarlo.');
    };
    try { navigator.clipboard.writeText(url).then(() => toast('Link copiado'), fallback); } catch (e) { fallback(); }
  }

  /* ---------- sillones ---------- */
  const stage = $('#stage'), scroller = $('#scroller');
  let chairPct = [], stageN = 0;
  const stageImg = $('#stage-img');
  function buildStage() {
    $$('.chair,.tag,.mirror', stage).forEach(n => n.remove());
    const cue = $('#cue'), bs = shop().barbers;
    const n = Math.min(MAX_BARBERS, Math.max(1, bs.length)), L = LAYOUT[n];
    stageN = n;
    const pct = x => (x / L.w * 100);
    stage.style.setProperty('--ar', (L.w / L.h).toFixed(4));
    stage.style.setProperty('--rx', pct(301).toFixed(3) + '%');
    stage.style.setProperty('--bw', pct(435).toFixed(3) + '%');
    stage.style.setProperty('--gx', pct(251).toFixed(3) + '%');
    const src = 'img/shop-' + n + '.jpg';
    if (stageImg.getAttribute('src') !== src) stageImg.setAttribute('src', src);
    chairPct = L.chairs.map(pct);
    bs.forEach((b, i) => {
      const m = document.createElement('div'); m.className = 'mirror'; m.id = 'mir' + i;
      m.style.left = pct(L.mirrors[i] - 125.5) + '%'; m.style.width = pct(251) + '%';
      stage.insertBefore(m, cue);
      const t = document.createElement('div'); t.className = 'tag'; t.id = 'tag' + i; t.style.left = chairPct[i] + '%'; t.style.setProperty('--c', COLORS[i]);
      stage.insertBefore(t, cue);
      const c = document.createElement('button'); c.className = 'chair'; c.type = 'button'; c.id = 'chair' + i;
      c.style.left = pct(L.chairs[i] - 175.5) + '%'; c.style.width = pct(351) + '%';
      c.addEventListener('click', ev => { ev.stopPropagation(); chairTap(i); });
      stage.insertBefore(c, cue);
    });
    decor();
    updateArrows();
  }
  /* cartel con el nombre del comercio y logo en las capas */
  const DEFAULT_LOGO = 'img/logo-default.png';
  const SIGN_SVG = '<svg viewBox="0 0 490 192" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="sg-p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a211a"/><stop offset="1" stop-color="#17110d"/></linearGradient>' +
    '<linearGradient id="sg-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d29a"/><stop offset="1" stop-color="#b98c4e"/></linearGradient></defs>' +
    '<path d="M44 40H190L214 22H276L300 40H446Q475 40 475 66V168Q475 188 452 188H38Q15 188 15 168V66Q15 40 44 40Z" fill="url(#sg-p)" stroke="#6b5230" stroke-width="1.5"/>' +
    '<rect x="22" y="54" width="150" height="5" rx="1" fill="url(#sg-g)"/><rect x="318" y="54" width="150" height="5" rx="1" fill="url(#sg-g)"/>' +
    '<rect x="42" y="171" width="100" height="4" rx="1" fill="url(#sg-g)"/><rect x="348" y="171" width="100" height="4" rx="1" fill="url(#sg-g)"/>' +
    '<g fill="none" stroke="url(#sg-g)" stroke-linecap="round" stroke-width="8"><path d="M213 8L260 66"/><path d="M277 8L230 66"/><circle cx="219" cy="82" r="13" stroke-width="6"/><circle cx="271" cy="82" r="13" stroke-width="6"/></g></svg>';
  let measureCtx = null;
  function textW(t) {
    try { measureCtx = measureCtx || document.createElement('canvas').getContext('2d'); measureCtx.font = '400 100px Bevan, Georgia, serif'; return measureCtx.measureText(t).width * 1.06; }
    catch (e) { return t.length * 78; }
  }
  function fitName(name) {
    const t = name.toUpperCase(), AV = 392;
    let lines = [t], f = Math.min(64, AV * 100 / textW(t));
    if (f < 34 && t.indexOf(' ') > 0) {
      const w = t.split(' ');
      let best = null;
      for (let i = 1; i < w.length; i++) {
        const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(textW(a), textW(b));
        if (!best || m < best.m) best = { a, b, m };
      }
      const f2 = Math.min(42, AV * 100 / best.m);
      if (f2 > f) { lines = [best.a, best.b]; f = f2; }
    }
    return { lines, f: f };
  }
  function decor() {
    $$('.sign,.logo-cape', stage).forEach(n => n.remove());
    const u = user(), L = LAYOUT[stageN || 1]; if (!u || !L) return;
    const pctX = x => (x / L.w * 100) + '%', pctY = y => (y / 941 * 100) + '%';
    const sg = document.createElement('div'); sg.className = 'sign';
    const sc = L.sign[1], sw = 490 * sc;
    sg.style.left = pctX(L.sign[0] - sw / 2); sg.style.width = pctX(sw); sg.style.top = pctY(4); sg.style.height = pctY(192 * sc);
    const fit = fitName(u.shop || '');
    sg.innerHTML = SIGN_SVG + '<div class="sign-name" style="font-size:' + (fit.f / 4.9).toFixed(2) + 'cqw">' + fit.lines.map(esc).join('<br>') + '</div>';
    stageImg.after(sg);
    L.logos.forEach((g, i) => {
      const im = document.createElement('img'); im.className = 'logo-cape'; im.alt = ''; im.draggable = false;
      const custom = !!u.logo;
      if (custom) {
        const d = 150; im.classList.add('custom'); im.src = u.logo;
        im.style.left = pctX(g[0] - d / 2); im.style.width = pctX(d); im.style.top = pctY(g[1] - d / 2); im.style.height = pctY(d);
      } else {
        im.src = DEFAULT_LOGO;
        const w = g[2] + 28, h = g[3] + 28;
        im.style.left = pctX(g[0] - w / 2); im.style.width = pctX(w); im.style.top = pctY(g[1] - h / 2); im.style.height = pctY(h);
      }
      stageImg.after(im);
    });
  }
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (typeof db !== 'undefined' && db.session !== undefined && stageN) { try { decor(); } catch (e) {} } }); } catch (e) {}
  function updateArrows() {
    const over = stage.offsetWidth > scroller.clientWidth + 2 && stageN > 1;
    $('#car-prev').hidden = !over; $('#car-next').hidden = !over;
  }
  function stepChair(dir) {
    const k = stage.clientWidth / LAYOUT[stageN].w, cur = scroller.scrollLeft + scroller.clientWidth / 2;
    const centers = LAYOUT[stageN].chairs.map(c => c * k);
    let idx = -1;
    if (dir > 0) idx = centers.findIndex(c => c > cur + 8);
    else centers.forEach((c, i) => { if (c < cur - 8) idx = i; });
    if (idx >= 0) centerOn(idx);
  }
  $('#car-prev').onclick = () => stepChair(-1);
  $('#car-next').onclick = () => stepChair(1);
  function initScroll() {
    if (stageN > 3) centerOn(0, true);
    else scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  }
  function chairTap(i) {
    if (sel === i) { mode === 'client' ? chooseBarber(i) : enterBarber(i); } else { select(i); }
  }
  function select(i) { sel = i; setLight(i); renderStageBlock(); centerOn(i); }
  function setLight(i) {
    if (i < 0) { stage.style.setProperty('--lo', '0'); return; }
    stage.style.setProperty('--lx', chairPct[i] + '%');
    stage.style.setProperty('--lo', '1');
  }
  function centerOn(i, instant) {
    const c = $('#chair' + i); if (!c) return;
    const target = c.offsetLeft + c.offsetWidth / 2 - scroller.clientWidth / 2;
    try { scroller.scrollTo({ left: Math.max(0, target), behavior: (reduceMotion || instant) ? 'auto' : 'smooth' }); } catch (e) { scroller.scrollLeft = Math.max(0, target); }
  }
  stage.addEventListener('click', () => { if (sel >= 0) { sel = -1; setLight(-1); renderStageBlock(); } });

  function renderStageBlock() {
    const s = shop(), today = dayKey(new Date());
    $('#cue .cue').textContent = mode === 'client' ? 'Elegí tu barbero' : 'Tocá un sillón';
    $('#cue').classList.toggle('off', sel >= 0);
    const chips = $('#chips'); chips.innerHTML = '';
    s.barbers.forEach((b, i) => {
      const tag = $('#tag' + i); tag.classList.toggle('on', sel === i);
      tag.innerHTML = '<i></i>' + esc(b.name);
      $('#chair' + i).setAttribute('aria-label', 'Sillón de ' + b.name + (sel === i
        ? (mode === 'client' ? '. Tocá de nuevo para sacar turno con él' : '. Tocá de nuevo para entrar a su caja')
        : '. Tocá para ver ' + (mode === 'client' ? 'su próximo horario libre' : 'sus cortes de hoy')));
      const mir = $('#mir' + i); mir.classList.toggle('on', sel === i);
      if (mode === 'client') {
        const nf = nextFree(s, b.id);
        mir.innerHTML = nf
          ? '<span class="k">Próximo libre</span><span class="n sm num">' + mins(nf.t) + '</span><span class="t">' + esc(dayWord(nf.key)) + '</span>'
          : '<span class="k">Sin turnos</span><span class="l">por ahora</span>';
      } else {
        const list = cutsOf(b.id, today), last = list[list.length - 1];
        mir.innerHTML = '<span class="k">Hoy</span><span class="n num">' + list.length + '</span><span class="k">' + (list.length === 1 ? 'corte' : 'cortes') + '</span><span class="t num">' + fmt(sum(list)) + '</span>' +
          (last ? '<span class="l num">Último ' + hhmm(last.ts) + '</span>' : '<span class="l">Sin cortes aún</span>');
      }
      const ch = document.createElement('button'); ch.type = 'button'; ch.className = 'chip'; ch.style.setProperty('--c', COLORS[i]);
      ch.setAttribute('aria-pressed', sel === i); ch.innerHTML = '<i></i>' + esc(b.name);
      ch.onclick = () => select(i);
      chips.appendChild(ch);
    });
    const pick = $('#pick');
    if (sel < 0) {
      pick.innerHTML = mode === 'client'
        ? '<p class="pick-empty">Tocá el sillón del barbero que quieras. Tocalo de nuevo para sacar turno con él. Deslizá la foto para ver los demás.</p>'
        : '';
      return;
    }
    const b = s.barbers[sel];
    if (mode === 'client') {
      const nf = nextFree(s, b.id);
      pick.innerHTML = '<div class="pick-card"><div class="who"><h2 style="--c:' + COLORS[sel] + '"><i></i>' + esc(b.name) + '</h2>' +
        '<p class="sub num">' + (nf ? 'Próximo turno libre: ' + esc(dayWord(nf.key)) + ' ' + mins(nf.t) : 'Sin turnos libres por ahora') + '</p></div>' +
        '<button class="btn btn-gold" id="pick-go" type="button">Elegir a ' + esc(b.name) + '</button></div>';
      $('#pick-go').onclick = () => chooseBarber(sel);
    } else {
      const l2 = cutsOf(b.id, today);
      pick.innerHTML = '<div class="pick-card"><div class="who"><h2 style="--c:' + COLORS[sel] + '"><i></i>' + esc(b.name) + '</h2>' +
        '<p class="sub num">' + l2.length + (l2.length === 1 ? ' corte' : ' cortes') + ' hoy · ' + fmt(sum(l2)) + '</p></div>' +
        '<button class="btn btn-gold" id="pick-go" type="button">Entrar a su caja</button></div>';
      $('#pick-go').onclick = () => enterBarber(sel);
    }
  }

  /* ---------- panel del dueño ---------- */
  function enterOwner() {
    ctxEmail = db.session; mode = 'owner'; sel = -1; clearHash();
    buildStage(); setLight(-1); go('salon');
  }
  function go(where) {
    mode = 'owner'; ctxEmail = db.session;
    if (where === 'agenda') { show('v-agenda'); renderAgenda(); }
    else if (where === 'report') { show('v-report'); renderReport(); }
    else if (where === 'panel') { show('v-panel'); renderPanel(); }
    else if (where === 'config') { show('v-config'); renderConfig(); }
    else if (where === 'admin' && isAdmin()) { adm.confirm = null; show('v-admin'); renderAdmin(); loadAdmin(); }
    else {
      if (!$('#slot-salon').contains($('#stageblock'))) { buildStage(); setLight(-1); sel = -1; }
      mountStage('#slot-salon'); show('v-salon'); renderSalon();
    }
    gate();
  }
  const NAV = [['salon', 'Salón', 'Salón'], ['agenda', 'Agenda', 'Agenda'], ['report', 'Reporte', 'Reporte de ventas'], ['panel', 'Panel', 'Panel de barberos'], ['config', 'Config.', 'Configuración']];
  const NAV_ADMIN = ['admin', 'Admin', 'Administrador del sistema'];
  const isAdmin = () => isCloud() && !!(db.users[db.session] && db.users[db.session].isAdmin);
  function renderNav() {
    const today = dayKey(new Date());
    const n = shop().appts.filter(a => a.date === today && a.status === 'pendiente').length;
    $$('[data-nav]').forEach(nav => {
      const act = nav.closest('section').dataset.section;
      const items = isAdmin() ? NAV.concat([NAV_ADMIN]) : NAV;
      nav.classList.toggle('s6', items.length > 5);
      nav.style.gridTemplateColumns = 'repeat(' + items.length + ', 1fr)';
      nav.innerHTML = items.map(x => '<button type="button" data-go="' + x[0] + '" aria-label="' + x[2] + '"' + (x[0] === act ? ' aria-current="page"' : '') + '>' +
        x[1] + (x[0] === 'agenda' && n ? '<span class="badge">' + n + '</span>' : '') + '</button>').join('');
    });
  }
  function renderHeader() {
    $$('.js-shop').forEach(n => { n.textContent = user().shop; });
    $$('.js-date').forEach(n => { n.textContent = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }); });
    renderNav(); renderLinks();
    if (stageN) { try { decor(); } catch (e) {} }
  }
  function renderSalon() {
    const today = dayKey(new Date());
    renderHeader();
    const all = shop().cuts.filter(c => dayKey(new Date(c.ts)) === today);
    $('#st-total').textContent = fmt(sum(all));
    $('#st-count').textContent = all.length;
    $('#st-avg').textContent = fmt(all.length ? Math.round(sum(all) / all.length) : 0);
    renderStageBlock();
  }

  function enterBarber(i) {
    view = { b: i, day: dayKey(new Date()), renaming: false, confirm: null };
    const goNow = () => { stage.classList.remove('entering'); renderBarber(); show('v-barber'); };
    if (reduceMotion) { goNow(); return; }
    stage.classList.add('entering');
    setTimeout(goNow, 380);
  }
  function renderBarber() {
    const s = shop(), b = s.barbers[view.b], today = dayKey(new Date()), isToday = view.day === today;
    $('#bb-shop').textContent = user().shop;
    const head = $('#bb-head');
    if (view.renaming) {
      head.innerHTML = '<form class="rename" id="rn-form"><input id="rn-input" type="text" maxlength="24" aria-label="Nombre del barbero" value="' + esc(b.name) + '"><button class="btn btn-gold btn-sm" type="submit">Guardar</button></form>';
      $('#rn-form').onsubmit = e => {
        e.preventDefault(); const v = $('#rn-input').value.trim();
        if (v) { b.name = v; save(); }
        view.renaming = false; renderBarber();
      };
      $('#rn-input').focus(); $('#rn-input').select();
    } else {
      head.innerHTML = '<h2 style="--c:' + COLORS[view.b] + '"><i></i><span>' + esc(b.name) + '</span></h2><button class="btn btn-ghost btn-sm" id="rn-go" type="button">Renombrar</button>';
      $('#rn-go').onclick = () => { view.renaming = true; renderBarber(); };
    }
    const d = parseKey(view.day);
    $('#d-name').textContent = isToday ? 'Hoy' : d.toLocaleDateString('es-AR', { weekday: 'long' });
    $('#d-full').textContent = d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
    $('#d-next').disabled = isToday;
    $('#dock').hidden = !isToday;

    const list = cutsOf(b.id, view.day), total = sum(list);
    const byM = METHODS.map(m => {
      const t = sum(list.filter(c => c.method === m.id));
      return '<div class="method"><span>' + m.name + '</span><b class="num">' + fmt(t) + '</b><div class="bar"><i style="width:' + (total ? Math.round(t / total * 100) : 0) + '%"></i></div></div>';
    }).join('');
    $('#bb-total').innerHTML = '<div><span class="label">Caja de ' + (isToday ? 'hoy' : 'ese día') + '</span><div class="big num">' + fmt(total) + '</div></div>' +
      '<div class="row2"><div><span class="label">Cortes</span><b class="num">' + list.length + '</b></div><div><span class="label">Promedio</span><b class="num">' + fmt(list.length ? Math.round(total / list.length) : 0) + '</b></div></div>' +
      (b.commission > 0 ? '<div class="row2 split"><div><span class="label">Dueño (' + b.commission + '%)</span><b class="num">' + fmt(sumOwner(list)) + '</b></div><div><span class="label">Para ' + esc(b.name) + '</span><b class="num">' + fmt(total - sumOwner(list)) + '</b></div></div>' : '') +
      '<div class="methods">' + byM + '</div>';
    $('#bb-n').textContent = list.length;
    const ul = $('#bb-list');
    if (!list.length) {
      ul.innerHTML = '<li class="empty"><b>Todavía no hay cortes</b>' + (isToday ? 'Registrá el primero con el botón de abajo.' : 'No se registraron cortes este día.') + '</li>';
    } else {
      ul.innerHTML = list.slice().reverse().map(c => {
        const m = METHODS.find(x => x.id === c.method);
        const acts = view.confirm === c.id
          ? '<span style="color:var(--red);font-size:14px">¿Anular este corte?</span><button class="link danger" data-yes="' + c.id + '" type="button">Sí, anular</button><button class="link" data-no="1" type="button">No</button>'
          : '<button class="link" data-del="' + c.id + '" type="button">Anular</button>';
        return '<li class="cut"><span class="time num">' + hhmm(c.ts) + '</span><div class="what"><b>' + esc(c.service) + '</b><span>' +
          (c.client ? esc(c.client) + ' · ' : '') + (m ? m.name : '') + '</span></div><span class="amt num">' + fmt(c.price) + '</span><div class="acts">' + acts + '</div></li>';
      }).join('');
    }
  }
  $('#bb-list').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.del) { view.confirm = t.dataset.del; renderBarber(); }
    else if (t.dataset.no) { view.confirm = null; renderBarber(); }
    else if (t.dataset.yes) {
      shop().cuts = shop().cuts.filter(c => c.id !== t.dataset.yes);
      view.confirm = null; save(); renderBarber(); toast('Corte anulado');
    }
  });
  $('#btn-back').onclick = () => { sel = view.b; mode = 'owner'; show('v-salon'); setLight(sel); renderSalon(); centerOn(sel); };
  $('#d-prev').onclick = () => { const d = parseKey(view.day); d.setDate(d.getDate() - 1); view.day = dayKey(d); view.confirm = null; renderBarber(); };
  $('#d-next').onclick = () => { const d = parseKey(view.day); d.setDate(d.getDate() + 1); if (dayKey(d) <= dayKey(new Date())) { view.day = dayKey(d); view.confirm = null; renderBarber(); } };

  /* ---------- registrar corte / cobrar turno ---------- */
  const form = { service: SERVICES[0].id, method: 'efectivo' };
  let sheetCtx = null, lastFocus = null;
  function radios(box, items, key, onPick) {
    box.innerHTML = items.map(it =>
      '<button type="button" class="opt" role="radio" aria-checked="' + (form[key] === it.id) + '" data-id="' + it.id + '">' + it.name + (it.price ? '<small class="num">' + fmt(it.price) + '</small>' : '') + '</button>').join('');
    box.onclick = e => {
      const t = e.target.closest('.opt'); if (!t) return;
      form[key] = t.dataset.id; radios(box, items, key, onPick); if (onPick) onPick(t.dataset.id);
    };
  }
  function openSheet(ctx) {
    sheetCtx = ctx; lastFocus = document.activeElement;
    const a = ctx.appt, bb = shop().barbers[ctx.b], svs = bb.services;
    const sv = a ? (svs.find(s => s.name === a.service) || svs[0]) : svs[0];
    form.service = sv.id; form.method = 'efectivo';
    const pickPrice = id => { $('#ct-price').value = svcOf(bb, id).price; };
    radios($('#opt-serv'), svs, 'service', pickPrice);
    radios($('#opt-meth'), METHODS, 'method');
    $('#ct-price').value = a ? a.price : sv.price;
    $('#ct-client').value = a ? a.name : '';
    $('#ct-err').textContent = '';
    $('#sh-title').textContent = a ? 'Cobrar turno de ' + shop().barbers[ctx.b].name : 'Registrar corte';
    $('#sheet-bg').hidden = false; $('#ct-price').focus();
  }
  function closeSheet() { $('#sheet-bg').hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $('#btn-add').onclick = () => openSheet({ b: view.b, appt: null, from: 'barber' });
  $('#ct-cancel').onclick = closeSheet;
  $('#sheet-bg').addEventListener('click', e => { if (e.target.id === 'sheet-bg') closeSheet(); });
  $('#form-cut').addEventListener('submit', e => {
    e.preventDefault();
    const price = Math.round(Number($('#ct-price').value));
    if (!(price > 0)) { $('#ct-err').textContent = 'Ingresá el precio cobrado.'; return; }
    const b = shop().barbers[sheetCtx.b], sv = svcOf(b, form.service);
    shop().cuts.push({ id: uid(), b: b.id, ts: Date.now(), service: sv.name, price: price, method: form.method, client: $('#ct-client').value.trim(), pct: b.commission || 0 });
    if (sheetCtx.appt) sheetCtx.appt.status = 'hecho';
    save(); $('#sheet-bg').hidden = true;
    if (sheetCtx.from === 'agenda') renderAgenda(); else renderBarber();
    toast('Corte guardado · ' + b.name + ' · ' + fmt(price));
  });

  /* ---------- formulario de turno (cliente y dueño) ---------- */
  function bookForm(root, pfx, st, o) {
    function dayList() {
      const out = [], d = new Date();
      for (let i = 0; i < 14; i++) { out.push({ key: dayKey(d), d: new Date(d), i: i }); d.setDate(d.getDate() + 1); }
      return out;
    }
    function draw() {
      const S = shop(), b = S.barbers[st.b], svs = b.services.filter(x => x.on !== false);
      const sv = svs.find(x => x.id === st.service) || svs[0];
      st.service = sv.id;
      const dl = dayList().map(x => Object.assign({ free: slotsFor(S, b.id, x.key, sv.dur, o.margin).some(f => f.free) }, x));
      if (!st.day || !dl.some(x => x.key === st.day)) { const f = dl.find(x => x.free); st.day = (f || dl[0]).key; }
      const sl = slotsFor(S, b.id, st.day, sv.dur, o.margin);
      if (st.time != null && !((sl.find(x => x.t === st.time) || {}).free)) st.time = null;
      const prev = root.querySelector('.days'), sx = prev ? prev.scrollLeft : 0;
      const anyFree = sl.some(x => x.free);
      root.innerHTML = '<form id="' + pfx + '-form" class="form" novalidate>' +
        '<div class="field"><span class="label" id="' + pfx + '-l1">Servicio</span><div class="opts" role="radiogroup" aria-labelledby="' + pfx + '-l1">' +
        svs.map(x => '<button type="button" class="opt" role="radio" aria-checked="' + (st.service === x.id) + '" data-svc="' + x.id + '">' + esc(x.name) + '<small class="num">' + fmt(x.price) + ' · ' + durLabel(x.dur) + '</small></button>').join('') +
        '</div></div>' +
        '<div class="field"><span class="label" id="' + pfx + '-l2">Día</span><div class="days" role="radiogroup" aria-labelledby="' + pfx + '-l2">' +
        dl.map(x => '<button type="button" class="day-chip" role="radio" aria-checked="' + (st.day === x.key) + '" data-day="' + x.key + '"' + (x.free ? '' : ' disabled') + '>' +
          '<span>' + (x.i === 0 ? 'Hoy' : x.d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')) + '</span><b class="num">' + x.d.getDate() + '</b></button>').join('') +
        '</div></div>' +
        '<div class="field"><span class="label" id="' + pfx + '-l3">Horario</span>' +
        (anyFree ? '<div class="times" role="radiogroup" aria-labelledby="' + pfx + '-l3">' +
          sl.map(x => '<button type="button" class="time-chip num" role="radio" aria-checked="' + (st.time === x.t) + '" data-time="' + x.t + '"' + (x.free ? '' : ' disabled') + '>' + mins(x.t) + '</button>').join('') + '</div>'
          : '<p class="none">' + (sl.length ? 'No quedan horarios libres este día. Probá con otro.' : 'Este barbero no atiende ese día. Probá con otro.') + '</p>') + '</div>' +
        '<div class="field"><label class="label" for="' + pfx + '-name">Nombre</label><input id="' + pfx + '-name" type="text" autocomplete="name" maxlength="40" placeholder="Nombre y apellido" value="' + esc(st.name) + '"></div>' +
        '<div class="field"><label class="label" for="' + pfx + '-phone">WhatsApp o teléfono' + (o.needPhone ? '' : ' (opcional)') + '</label><input id="' + pfx + '-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="11 5555 0000" value="' + esc(st.phone) + '"></div>' +
        '<p class="err" role="alert"></p>' +
        '<button class="btn btn-gold btn-block" type="submit">' + o.submitLabel + '</button></form>';
      const nd = root.querySelector('.days'); if (nd) nd.scrollLeft = sx;
    }
    root.onclick = e => {
      const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
      if (t.dataset.svc) { st.service = t.dataset.svc; draw(); }
      else if (t.dataset.day) { st.day = t.dataset.day; st.time = null; draw(); }
      else if (t.dataset.time) { st.time = +t.dataset.time; draw(); }
    };
    root.oninput = e => {
      if (e.target.id === pfx + '-name') st.name = e.target.value;
      if (e.target.id === pfx + '-phone') st.phone = e.target.value;
    };
    root.onsubmit = e => {
      e.preventDefault();
      const err = root.querySelector('.err');
      const S = shop(), b = S.barbers[st.b], sv = svcOf(b, st.service);
      if (st.time == null) { err.textContent = 'Elegí un horario.'; return; }
      if (!st.name.trim()) { err.textContent = 'Escribí tu nombre.'; return; }
      if ((o.needPhone || st.phone.trim()) && st.phone.replace(/\D/g, '').length < 8) { err.textContent = 'Revisá el teléfono: parece incompleto.'; return; }
      const ok = (slotsFor(S, b.id, st.day, sv.dur, o.margin).find(x => x.t === st.time) || {}).free;
      if (!ok) { st.time = null; draw(); root.querySelector('.err').textContent = 'Ese horario se acaba de ocupar. Elegí otro.'; return; }
      o.onSubmit(st);
    };
    draw();
    return { draw: draw };
  }
  function addAppt(st, src) {
    const S = shop(), b = S.barbers[st.b], sv = svcOf(b, st.service);
    const a = { id: uid(), b: b.id, date: st.day, start: st.time, dur: sv.dur, service: sv.name, price: sv.price, name: st.name.trim(), phone: st.phone.trim(), status: 'pendiente', src: src };
    S.appts.push(a); save(); return a;
  }

  /* ---------- reserva del cliente ---------- */
  let bkState = null;
  function route() {
    const m = /^#reservar-([a-z0-9-]+)$/.exec(location.hash);
    if (m) { showBook(m[1]); return; }
    if (sb && db !== cdb && !db.session) db = cdb;
    if (db.session && db.users[db.session]) enterOwner(); else show('v-auth');
  }
  function bookMissing(title, text, name, hideBack) {
    $('#bk-miss-t').textContent = title; $('#bk-miss-p').textContent = text;
    $('#bk-missing').hidden = false; $('#bk-main').hidden = true; $('#bk-shop').textContent = name;
    $('#bk-back').hidden = hideBack; show('v-book');
  }
  function showBook(slug) {
    mode = 'client'; sel = -1;
    $('#bk-form-wrap').hidden = true; $('#bk-done').hidden = true;
    if (sb && !/^demo-/.test(slug)) { showPublicBook(slug); return; }
    if (sb) { const l = loadLocal(); if (l) db = l; }     // la cuenta de ejemplo vive en este navegador
    const email = Object.keys(db.users).find(e => db.users[e].slug === slug);
    if (!email) { bookMissing('No encontramos esta barbería', 'Revisá que el link esté completo o pedile uno nuevo a la barbería.', 'Barber Turnos', !db.session); return; }
    ctxEmail = email; openBook(email, db.session !== email);
  }
  function openBook(email, hideBack) {
    if (subState(db.users[email]).kind === 'expired') {
      bookMissing('Turnos online no disponibles', 'Esta barbería no está tomando turnos online por ahora. Comunicate directamente con ella.', db.users[email].shop, hideBack); return;
    }
    $('#bk-missing').hidden = true; $('#bk-main').hidden = false;
    $('#bk-shop').textContent = db.users[email].shop;
    $('#bk-back').hidden = hideBack;
    buildStage(); setLight(-1); mountStage('#slot-book'); renderStageBlock(); show('v-book');
  }
  async function fetchPublic(slug) {
    const r = await sb.rpc('public_shop', { p_slug: slug });
    if (r.error || !r.data || !r.data.ok) return null;
    const d = r.data, key = 'public:' + slug;
    db.users[key] = { shop: d.shop, slug: d.slug, logo: d.logo || undefined, phone: d.phone || '', address: d.address || '', demo: false,
      trialEnd: d.active ? Date.now() + 365 * DAY_MS : 0, paidUntil: 0, payments: [] };
    db.shops[key] = { barbers: (d.barbers || []).map(b => ({ id: b.id, name: b.name, commission: 0, services: b.services, sched: b.sched })),
      cuts: [], appts: (d.busy || []).map((x, i) => ({ id: 'x' + i, b: x.b, date: x.date, start: x.start, dur: x.dur, status: 'pendiente' })) };
    return key;
  }
  async function showPublicBook(slug) {
    show('v-book'); $('#bk-main').hidden = true; $('#bk-missing').hidden = true; $('#bk-shop').textContent = 'Barber Turnos'; $('#bk-back').hidden = true;
    let key = null;
    try { key = await fetchPublic(slug); } catch (e) {}
    if (location.hash !== '#reservar-' + slug) return;
    const own = !!(db.session && db.users[db.session] && db.users[db.session].slug === slug);
    if (!key) { bookMissing('No encontramos esta barbería', 'Revisá que el link esté completo o pedile uno nuevo a la barbería.', 'Barber Turnos', !own); return; }
    if (!db.shops[key].barbers.length && db.users[key].trialEnd) { bookMissing('Turnos online no disponibles', 'Esta barbería todavía no cargó sus barberos.', db.users[key].shop, !own); return; }
    ctxEmail = key; openBook(key, !own);
  }
  $('#bk-back').onclick = () => { location.hash = ''; };
  $('#bk-change').onclick = () => { try { $('#stageblock').scrollIntoView({ behavior: 'smooth' }); } catch (e) {} };
  let bkForm = null;
  const isPublic = () => typeof ctxEmail === 'string' && ctxEmail.indexOf('public:') === 0;
  function chooseBarber(i) {
    const b = shop().barbers[i];
    bkState = { b: i, service: b.services[0].id, day: null, time: null, name: '', phone: '' };
    $('#bk-done').hidden = true; $('#bk-form-wrap').hidden = false;
    $('#bk-title').textContent = 'Turno con ' + b.name;
    bkForm = bookForm($('#bk-form'), 'bk', bkState, { margin: 15, needPhone: true, submitLabel: 'Confirmar turno', onSubmit: finishBooking });
    try { $('#bk-form-wrap').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); } catch (e) {}
    if (isPublic()) refreshBusy(false);
  }
  async function refreshBusy(redraw) {
    const key = ctxEmail;
    try {
      const r = await sb.rpc('public_shop', { p_slug: user().slug });
      if (!r.data || !r.data.ok || key !== ctxEmail) return;
      shop().appts = (r.data.busy || []).map((x, i) => ({ id: 'x' + i, b: x.b, date: x.date, start: x.start, dur: x.dur, status: 'pendiente' }));
      if (bkForm && !$('#bk-form-wrap').hidden) bkForm.draw();
      renderStageBlock();
    } catch (e) {}
  }
  function finishBooking(st) {
    if (!isPublic()) { addAppt(st, 'online'); bookDone(st); return; }
    const S = shop(), b = S.barbers[st.b], btn = $('#bk-form button[type=submit]'), err = $('#bk-form .err');
    setBusy(btn, true, 'Reservando…');
    sb.rpc('public_book', { p_slug: user().slug, p_barber: b.id, p_day: st.day, p_start: st.time, p_service: st.service, p_name: st.name.trim(), p_phone: st.phone.trim() })
      .then(r => {
        const d = r.data;
        if (r.error || !d || !d.ok) {
          const taken = d && d.error === 'taken';
          if (taken) st.time = null;
          if (taken || (d && d.error === 'closed')) refreshBusy(true);
          setTimeout(() => {
            const e2 = $('#bk-form .err'); if (e2) e2.textContent = taken ? 'Ese horario se acaba de ocupar. Elegí otro.' :
              (d && d.error === 'inactive') ? 'Esta barbería no está tomando turnos online por ahora.' : 'No pudimos guardar el turno. Probá de nuevo en un momento.';
          }, 50);
          setBusy(btn, false); return;
        }
        S.appts.push({ id: d.id, b: b.id, date: st.day, start: st.time, dur: d.dur, status: 'pendiente' });
        bookDone(st);
      }, () => { setBusy(btn, false); if (err) err.textContent = 'No pudimos conectarnos. Revisá tu internet y probá de nuevo.'; });
  }
  function bookDone(st) {
    const S = shop(), b = S.barbers[st.b], sv = svcOf(b, st.service), d = parseKey(st.day);
    $('#bk-form-wrap').hidden = true;
    const box = $('#bk-done'); box.hidden = false;
    box.innerHTML = '<h2 class="title">Turno confirmado</h2>' +
      '<dl class="summary">' +
      '<div><dt>Barbería</dt><dd>' + esc(user().shop) + '</dd></div>' +
      '<div><dt>Barbero</dt><dd>' + esc(b.name) + '</dd></div>' +
      '<div><dt>Servicio</dt><dd>' + esc(sv.name) + ' · ' + fmt(sv.price) + '</dd></div>' +
      '<div><dt>Cuándo</dt><dd class="num">' + esc(d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })) + ', ' + mins(st.time) + '</dd></div>' +
      '<div><dt>A nombre de</dt><dd>' + esc(st.name.trim()) + '</dd></div></dl>' +
      '<p class="fine" style="margin:0 0 14px">Si no podés venir, avisale a la barbería con tiempo.</p>' +
      '<button class="btn btn-block" id="bk-again" type="button">Sacar otro turno</button>';
    $('#bk-again').onclick = () => { box.hidden = true; sel = -1; setLight(-1); renderStageBlock(); try { $('#stageblock').scrollIntoView({ behavior: 'smooth' }); } catch (e) {} };
    renderStageBlock();
    try { box.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); } catch (e) {}
  }

  /* ---------- agenda del dueño ---------- */
  function renderAgenda() {
    const S = shop(), today = dayKey(new Date()), isToday = ag.day === today;
    if (ag.f >= S.barbers.length) ag.f = -1;
    renderHeader();
    const d = parseKey(ag.day);
    $('#ag-name').textContent = isToday ? 'Hoy' : d.toLocaleDateString('es-AR', { weekday: 'long' });
    $('#ag-full').textContent = d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
    const chips = $('#ag-chips'); chips.innerHTML = '';
    const mk = (label, idx, color) => {
      const c = document.createElement('button'); c.type = 'button'; c.className = 'chip';
      if (color) c.style.setProperty('--c', color);
      c.setAttribute('aria-pressed', ag.f === idx);
      c.innerHTML = (color ? '<i></i>' : '') + esc(label);
      c.onclick = () => { ag.f = idx; ag.confirm = null; renderAgenda(); };
      chips.appendChild(c);
    };
    mk('Todos', -1, null);
    S.barbers.forEach((b, i) => mk(b.name, i, COLORS[i]));

    const list = S.appts.filter(a => a.date === ag.day && S.barbers.some(b => b.id === a.b) && (ag.f < 0 || S.barbers[ag.f].id === a.b))
      .sort((x, y) => x.start - y.start);
    const act = list.filter(a => a.status !== 'cancelado').length;
    $('#ag-n').textContent = act + (act === 1 ? ' turno' : ' turnos');
    const ul = $('#ag-list');
    if (!list.length) {
      ul.innerHTML = '<li class="empty"><b>No hay turnos para este día</b>Cuando un cliente reserve con tu link, aparece acá. También podés cargar uno con el botón de abajo.</li>';
      return;
    }
    ul.innerHTML = list.map(a => {
      const bi = Math.max(0, S.barbers.findIndex(b => b.id === a.b)), bar = S.barbers[bi];
      let acts;
      if (a.status === 'hecho') acts = '<span class="pill ok">Atendido</span>';
      else if (a.status === 'cancelado') acts = '<span class="pill">Cancelado</span>';
      else if (ag.confirm === a.id) acts = '<span style="color:var(--red);font-size:14px">¿Cancelar este turno?</span><button class="link danger" data-yes="' + a.id + '" type="button">Sí, cancelar</button><button class="link" data-no="1" type="button">No</button>';
      else acts = '<button class="btn btn-gold btn-sm" data-pay="' + a.id + '" type="button">Cobrar</button><button class="link" data-cx="' + a.id + '" type="button">Cancelar turno</button>' +
        (a.src === 'online' ? '<span class="pill new">Online</span>' : '');
      return '<li class="appt ' + (a.status === 'hecho' ? 'done' : a.status === 'cancelado' ? 'cancel' : '') + '">' +
        '<div class="time num">' + mins(a.start) + '<small>' + mins(a.start + a.dur) + '</small></div>' +
        '<div class="what"><b>' + esc(a.name) + '</b><span>' + esc(a.service) + ' · ' + fmt(a.price) + '</span>' +
        '<span><span class="who-b" style="--c:' + COLORS[bi] + '"><i></i>' + esc(bar.name) + '</span>' + (a.phone ? ' · ' + esc(a.phone) : '') + '</span></div>' +
        '<div class="acts">' + acts + '</div></li>';
    }).join('');
  }
  $('#ag-list').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const find = id => shop().appts.find(a => a.id === id);
    if (t.dataset.pay) {
      const a = find(t.dataset.pay); const bi = shop().barbers.findIndex(b => b.id === a.b);
      openSheet({ b: Math.max(0, bi), appt: a, from: 'agenda' });
    } else if (t.dataset.cx) { ag.confirm = t.dataset.cx; renderAgenda(); }
    else if (t.dataset.no) { ag.confirm = null; renderAgenda(); }
    else if (t.dataset.yes) { find(t.dataset.yes).status = 'cancelado'; ag.confirm = null; save(); renderAgenda(); toast('Turno cancelado'); }
  });
  $('#ag-prev').onclick = () => { const d = parseKey(ag.day); d.setDate(d.getDate() - 1); ag.day = dayKey(d); ag.confirm = null; renderAgenda(); };
  $('#ag-next').onclick = () => {
    const d = parseKey(ag.day); d.setDate(d.getDate() + 1);
    const lim = new Date(); lim.setDate(lim.getDate() + 60);
    if (dayKey(d) <= dayKey(lim)) { ag.day = dayKey(d); ag.confirm = null; renderAgenda(); }
  };

  /* turno cargado por el dueño */
  let ns = null, nsForm = null;
  function openNewAppt() {
    lastFocus = document.activeElement;
    ns = { b: ag.f >= 0 ? ag.f : 0, service: null, day: ag.day >= dayKey(new Date()) ? ag.day : null, time: null, name: '', phone: '' };
    drawOwnerBarbers();
    nsForm = bookForm($('#ow-form'), 'ow', ns, { margin: 0, needPhone: false, submitLabel: 'Guardar turno', onSubmit: st => {
      const a = addAppt(st, 'dueño'); ag.day = a.date; ag.f = -1;
      $('#sheet2-bg').hidden = true; renderAgenda(); toast('Turno guardado · ' + mins(a.start));
    } });
    $('#sheet2-bg').hidden = false;
  }
  function drawOwnerBarbers() {
    const box = $('#ow-barbers'); box.innerHTML = '';
    shop().barbers.forEach((b, i) => {
      const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.style.setProperty('--c', COLORS[i]);
      c.setAttribute('role', 'radio'); c.setAttribute('aria-checked', ns.b === i); c.setAttribute('aria-pressed', ns.b === i);
      c.innerHTML = '<i></i>' + esc(b.name);
      c.onclick = () => { ns.b = i; ns.time = null; drawOwnerBarbers(); nsForm.draw(); };
      box.appendChild(c);
    });
  }
  function closeNew() { $('#sheet2-bg').hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $('#btn-newappt').onclick = openNewAppt;
  $('#ow-cancel').onclick = closeNew;
  $('#sheet2-bg').addEventListener('click', e => { if (e.target.id === 'sheet2-bg') closeNew(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (payUI.open) { if (!payUI.locked) closePay(); return; }
    if (!$('#sheet-bg').hidden) closeSheet();
    else if (!$('#sheet2-bg').hidden) closeNew();
  });

  /* ---------- panel de barberos ---------- */
  let pn = { edit: -1, confirm: false }, savedT;
  function flash() {
    const el = $('#pn-saved'); if (!el) return;
    el.textContent = 'Guardado ✓'; clearTimeout(savedT); savedT = setTimeout(() => { el.textContent = ''; }, 1600);
  }
  function daySummary(b) {
    const on = DAYS.filter(x => b.sched.days[x.d].on);
    if (!on.length) return 'No atiende ningún día';
    const hrs = on.map(x => b.sched.days[x.d].open + '-' + b.sched.days[x.d].close);
    const c = b.sched.days[on[0].d];
    return on.map(x => DAY3[x.d]).join(' ') + (hrs.every(h => h === hrs[0]) ? ' · ' + mins(c.open) + ' a ' + mins(c.close) : ' · horarios distintos');
  }
  function timeOpts(sel, from, to) {
    const arr = []; for (let t = from; t <= to; t += 30) arr.push(t);
    if (arr.indexOf(sel) < 0) { arr.push(sel); arr.sort((a, b) => a - b); }
    return arr.map(t => '<option value="' + t + '"' + (t === sel ? ' selected' : '') + '>' + mins(t) + '</option>').join('');
  }
  function commEx(b, pct) {
    const s = b.services[0], o = Math.round(s.price * pct / 100);
    return pct > 0 ? 'Por ' + esc(s.name) + ' (' + fmt(s.price) + '): el dueño se queda ' + fmt(o) + ' y ' + esc(b.name) + ' cobra ' + fmt(s.price - o) + '.'
      : 'Sin comisión: todo lo que se cobra va para ' + esc(b.name) + '. Poné un porcentaje si el dueño se queda con una parte.';
  }
  function renderPanel() {
    renderHeader();
    const S = shop(), box = $('#pn-body');
    if (pn.edit >= S.barbers.length) pn.edit = -1;
    if (pn.edit < 0) {
      box.innerHTML = '<div><h2 class="title">Panel de barberos</h2><p class="fine">Cada barbero tiene sus propios servicios, precios, duración, turnos y días de atención. Cada barbero tiene su sillón en el salón. Podés tener hasta ' + MAX_BARBERS + '. Con más de 3, el salón se desliza como un carrusel.</p></div>' +
        S.barbers.map((b, i) => '<div class="card bcard"><div class="info"><b style="--c:' + COLORS[i] + '"><i></i>' + esc(b.name) + '</b><small>' +
          b.services.length + (b.services.length === 1 ? ' servicio' : ' servicios') + ' · turnos cada ' + b.sched.step + ' min' + (b.commission > 0 ? ' · dueño ' + b.commission + '%' : '') + '</small><small>' + daySummary(b) + '</small></div>' +
          '<button class="btn btn-sm" data-edit="' + i + '" type="button">Editar</button></div>').join('') +
        (S.barbers.length < MAX_BARBERS
          ? '<button class="btn btn-gold btn-block" data-add="1" type="button">+ Agregar barbero</button><p class="fine">El barbero nuevo arranca con los servicios y horarios del primero. Después los ajustás.</p>'
          : '<p class="fine">Llegaste al máximo de ' + MAX_BARBERS + ' barberos. Para sumar otro, quitá a uno primero.</p>');
      return;
    }
    const i = pn.edit, b = S.barbers[i];
    const rm = pn.confirm
      ? '<div class="hint-row" style="margin-top:14px"><span style="color:var(--red);font-size:14px">¿Quitar a ' + esc(b.name) + '? Se cancelan sus turnos pendientes. Su caja queda guardada.</span><button class="link danger" data-rmyes="1" type="button">Sí, quitar</button><button class="link" data-rmno="1" type="button">No</button></div>'
      : '<button class="link danger" data-rm="1" type="button" style="margin-top:10px">Quitar barbero</button>';
    box.innerHTML =
      '<div class="edit-head"><button class="back" data-back="1" type="button"><span aria-hidden="true">‹</span> Barberos</button><span class="saved" id="pn-saved" aria-live="polite"></span></div>' +
      '<section class="card"><h3 class="sub-title">Datos</h3><div class="field"><label class="label" for="pn-name">Nombre</label>' +
      '<input class="in" id="pn-name" type="text" maxlength="24" value="' + esc(b.name) + '" data-bname="1"></div>' + rm + '</section>' +
      '<section class="card"><h3 class="sub-title">Comisión del dueño</h3><div class="field"><label class="label" for="pn-comm">El dueño se queda con (%)</label>' +
      '<input class="in num" id="pn-comm" type="number" inputmode="numeric" min="0" max="100" step="1" value="' + (b.commission || 0) + '" data-comm="1"></div>' +
      '<p class="fine" id="pn-comm-ex" style="margin-top:8px">' + commEx(b, b.commission || 0) + '</p></section>' +
      '<section class="card"><h3 class="sub-title">Servicios, precios y duración</h3>' +
      b.services.map(s =>
        '<div class="svrow"><div class="nm"><label class="lbl" for="sv-n-' + s.id + '">Servicio</label><input class="in" id="sv-n-' + s.id + '" type="text" maxlength="30" value="' + esc(s.name) + '" data-sv="' + s.id + '" data-f="name"></div>' +
        '<div><label class="lbl" for="sv-p-' + s.id + '">Precio ($)</label><input class="in num" id="sv-p-' + s.id + '" type="number" inputmode="numeric" min="0" step="500" value="' + s.price + '" data-sv="' + s.id + '" data-f="price"></div>' +
        '<div><label class="lbl" for="sv-d-' + s.id + '">Demora</label><select class="in" id="sv-d-' + s.id + '" data-sv="' + s.id + '" data-f="dur">' +
        DURS.map(d => '<option value="' + d + '"' + (d === s.dur ? ' selected' : '') + '>' + durLabel(d) + '</option>').join('') + '</select></div>' +
        '<button class="x" data-delsv="' + s.id + '" type="button" aria-label="Quitar ' + esc(s.name) + '">×</button></div>').join('') +
      '<button class="btn btn-sm btn-block" data-addsv="1" type="button" style="margin-top:12px">+ Agregar servicio</button></section>' +
      '<section class="card"><h3 class="sub-title">Turnos</h3><div class="field"><label class="label" for="pn-step">Un horario nuevo cada</label>' +
      '<select class="in" id="pn-step" data-step="1">' + STEPS.map(s => '<option value="' + s + '"' + (s === b.sched.step ? ' selected' : '') + '>' + s + ' minutos</option>').join('') + '</select></div>' +
      '<p class="fine" style="margin-top:8px">Es cada cuánto arranca un horario disponible. Un servicio que dura más ocupa varios.</p></section>' +
      '<section class="card"><h3 class="sub-title">Días y horarios de atención</h3>' +
      DAYS.map(x => {
        const c = b.sched.days[x.d];
        return '<div class="dayrow' + (c.on ? '' : ' off') + '"><label><input type="checkbox" data-dayon="' + x.d + '"' + (c.on ? ' checked' : '') + '> ' + x.n + '</label>' +
          (c.on
            ? '<select class="in" id="op-' + x.d + '" aria-label="' + x.n + ': desde" data-open="' + x.d + '">' + timeOpts(c.open, 300, 1350) + '</select>' +
              '<select class="in" id="cl-' + x.d + '" aria-label="' + x.n + ': hasta" data-close="' + x.d + '">' + timeOpts(c.close, 330, 1440) + '</select>'
            : '<span class="off-t">No atiende</span>') + '</div>';
      }).join('') + '</section>';
  }
  $('#pn-body').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const S = shop(), b = S.barbers[pn.edit];
    if (t.dataset.edit != null) { pn.edit = +t.dataset.edit; pn.confirm = false; renderPanel(); window.scrollTo(0, 0); }
    else if (t.dataset.add) addBarber();
    else if (t.dataset.back) { pn.edit = -1; pn.confirm = false; renderPanel(); }
    else if (t.dataset.addsv) {
      const s = { id: 's' + uid(), name: 'Nuevo servicio', price: 10000, dur: 30, on: true };
      b.services.push(s); save(); renderPanel(); flash();
      const n = $('#sv-n-' + s.id); if (n) { n.focus(); n.select(); }
    }
    else if (t.dataset.delsv) {
      if (b.services.length <= 1) { toast('Cada barbero necesita al menos un servicio.'); return; }
      b.services = b.services.filter(s => s.id !== t.dataset.delsv); save(); renderPanel(); flash();
    }
    else if (t.dataset.rm) { pn.confirm = true; renderPanel(); }
    else if (t.dataset.rmno) { pn.confirm = false; renderPanel(); }
    else if (t.dataset.rmyes) removeBarber(pn.edit);
  });
  $('#pn-body').addEventListener('change', e => {
    const t = e.target, b = shop().barbers[pn.edit]; if (!b) return;
    if (t.dataset.bname) {
      const v = t.value.trim();
      if (!v) { t.value = b.name; toast('El nombre no puede quedar vacío.'); return; }
      b.name = v;
    } else if (t.dataset.sv) {
      const s = b.services.find(x => x.id === t.dataset.sv); if (!s) return;
      if (t.dataset.f === 'name') { const v = t.value.trim(); if (!v) { t.value = s.name; return; } s.name = v; }
      else if (t.dataset.f === 'price') { s.price = Math.max(0, Math.round(Number(t.value) || 0)); t.value = s.price; }
      else if (t.dataset.f === 'dur') s.dur = +t.value;
    } else if (t.dataset.comm) {
      let v = Math.round(Number(t.value)); if (!isFinite(v)) v = 0;
      v = Math.min(100, Math.max(0, v)); b.commission = v; t.value = v;
      const ex = $('#pn-comm-ex'); if (ex) ex.innerHTML = commEx(b, v);
    } else if (t.dataset.step) {
      b.sched.step = +t.value;
    } else if (t.dataset.dayon != null) {
      b.sched.days[+t.dataset.dayon].on = t.checked; save(); renderPanel(); flash();
      const cb = $('[data-dayon="' + t.dataset.dayon + '"]'); if (cb) cb.focus();
      return;
    } else if (t.dataset.open != null || t.dataset.close != null) {
      const isOpen = t.dataset.open != null, c = b.sched.days[+(isOpen ? t.dataset.open : t.dataset.close)], v = +t.value;
      if (isOpen) { if (v >= c.close) { t.value = c.open; toast('La apertura tiene que ser antes del cierre.'); return; } c.open = v; }
      else { if (v <= c.open) { t.value = c.close; toast('El cierre tiene que ser después de la apertura.'); return; } c.close = v; }
    } else return;
    save(); flash();
  });
  $('#pn-body').addEventListener('input', e => {
    const t = e.target, b = shop().barbers[pn.edit];
    if (!b || !t.dataset.comm) return;
    const v = Math.min(100, Math.max(0, Math.round(Number(t.value)) || 0)), ex = $('#pn-comm-ex');
    if (ex) ex.innerHTML = commEx(b, v);
  });
  function addBarber() {
    const S = shop();
    if (S.barbers.length >= MAX_BARBERS) { toast('Llegaste al máximo de ' + MAX_BARBERS + ' barberos.'); return; }
    const first = S.barbers[0], nb = JSON.parse(JSON.stringify({ services: first.services, sched: first.sched, commission: first.commission || 0 }));
    nb.id = 'b' + uid(); nb.name = 'Barbero ' + (S.barbers.length + 1);
    S.barbers.push(nb); save(); buildStage(); setLight(-1); sel = -1;
    pn.edit = S.barbers.length - 1; pn.confirm = false; renderPanel(); window.scrollTo(0, 0);
    const n = $('#pn-name'); if (n) { n.focus(); n.select(); }
    toast('Barbero agregado. Poné su nombre y ajustá lo que haga falta.');
  }
  function removeBarber(i) {
    const S = shop(), b = S.barbers[i];
    if (S.barbers.length <= 1) { toast('Tenés que dejar al menos un barbero.'); pn.confirm = false; renderPanel(); return; }
    const today = dayKey(new Date());
    S.appts.forEach(a => { if (a.b === b.id && a.status === 'pendiente' && a.date >= today) a.status = 'cancelado'; });
    S.barbers.splice(i, 1); save(); buildStage(); setLight(-1); sel = -1; ag.f = -1;
    pn.edit = -1; pn.confirm = false; renderPanel(); toast('Barbero quitado');
  }

  /* ---------- suscripción ---------- */
  function subState(u) {
    if (u.lifetime) return { kind: 'lifetime', until: 0, days: 0 };
    const now = Date.now(), until = Math.max(u.trialEnd || 0, u.paidUntil || 0);
    if (now >= until) return { kind: 'expired', until: until };
    return { kind: (u.paidUntil || 0) > (u.trialEnd || 0) ? 'paid' : 'trial', until: until, days: Math.ceil((until - now) / DAY_MS) };
  }
  const longDate = ts => new Date(ts).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
  let payUI = { open: false, locked: false, step: 'choose', method: null };
  function gate() {
    if (mode !== 'owner' || !db.session || !db.users[db.session]) return;
    const st = subState(db.users[db.session]);
    if (st.kind === 'expired') { if (!(payUI.open && payUI.locked)) openPay({ locked: true }); }
    else if (payUI.open && payUI.locked) closePay();
  }
  function openPay(o) {
    payUI = Object.assign({ open: true, locked: false, step: 'choose', method: null }, o || {});
    if (!payUI.locked) lastFocus = document.activeElement;
    renderPay(); $('#pay-bg').hidden = false;
    const f = $('#pay-box button'); if (f) f.focus();
  }
  function closePay() {
    payUI.open = false; $('#pay-bg').hidden = true;
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  }
  const mpLive = () => isCloud() && !!CFG.MP_ENABLED;
  function planHtml(k) {
    const p = PLANS[k], auto = k === 'mp' && mpLive();
    return '<div class="plan"><div class="price num">' + p.price + '<small>' + p.per + '</small></div><button class="btn btn-gold" data-method="' + k + '" type="button">' + (auto ? 'Suscribirme con ' : 'Pagar con ') + p.name + '</button></div>';
  }
  async function callApi(path) {
    const ses = await sb.auth.getSession(), tok = ses.data && ses.data.session && ses.data.session.access_token;
    const r = await fetch(path, { method: 'POST', headers: { Authorization: 'Bearer ' + tok } });
    let j = {}; try { j = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, data: j };
  }
  async function startMp(btn) {
    const err = $('#pay-err'); say(err, '');
    setBusy(btn, true, 'Abriendo Mercado Pago…');
    try {
      const r = await callApi('/api/subscribe');
      if (r.ok && r.data.init_point) { location.href = r.data.init_point; return; }
      say(err, r.status === 409 ? 'Ya tenés una suscripción activa con cobro automático.' : 'No pudimos abrir Mercado Pago. Probá de nuevo en un momento.');
    } catch (ex) { say(err, 'No pudimos conectarnos. Revisá tu internet y probá de nuevo.'); }
    setBusy(btn, false);
  }
  let cancelAsk = false;
  async function cancelMp(btn) {
    if (!cancelAsk) { cancelAsk = true; btn.textContent = 'Tocá de nuevo para confirmar'; setTimeout(() => { cancelAsk = false; if (btn.isConnected) btn.textContent = 'Cancelar cobro automático'; }, 6000); return; }
    cancelAsk = false; setBusy(btn, true, 'Cancelando…');
    try {
      const r = await callApi('/api/cancel');
      if (r.ok) { toast('Cobro automático cancelado'); await refreshCloud(true); } else toast('No se pudo cancelar. Probá de nuevo.');
    } catch (ex) { toast('No pudimos conectarnos. Probá de nuevo.'); }
    refreshCurrent();
  }
  async function confirmReturn() {
    toast('Estamos confirmando tu suscripción con Mercado Pago…');
    for (let i = 0; i < 10; i++) {
      await new Promise(r => setTimeout(r, 4000));
      await refreshCloud(true);
      const u = cloud.email && cdb.users[cloud.email];
      if (u && u.sub && u.sub.status === 'authorized') { toast('¡Listo! Tu cobro automático está activo.'); refreshCurrent(); return; }
    }
  }
  function renderPay() {
    const u = db.users[db.session], box = $('#pay-box');
    if (payUI.step === 'checkout') {
      const p = PLANS[payUI.method];
      if (p === PLANS.mp && mpLive()) {
        const st = subState(u), trial = st.kind === 'trial';
        box.innerHTML = '<h2 class="title" id="pay-title">Suscripción con Mercado Pago</h2>' +
          '<p>Monto: <b style="color:var(--fg)">' + p.price + ' ' + p.per + '</b>, descontado automáticamente cada mes.</p>' +
          '<p class="fine" style="margin:0;border:1px solid var(--line);border-radius:10px;padding:10px 12px">' + (trial ? 'Hoy no pagás nada: el primer cobro es el <b>' + longDate(st.until) + '</b>, cuando termina tu mes gratis.' : 'Se cobra hoy y se renueva cada mes.') +
          ' Podés cancelar cuando quieras desde Config.</p>' +
          '<p class="err" id="pay-err" role="alert"></p>' +
          '<button class="btn btn-gold btn-block" data-act="mp-sub" type="button">Continuar en Mercado Pago</button>' +
          '<button class="btn btn-ghost btn-block" data-act="back" type="button">Volver</button>';
        return;
      }
      if (isCloud() && !CFG.DEMO_PAYMENTS) {
        box.innerHTML = '<h2 class="title" id="pay-title">Pagar con ' + p.name + '</h2>' +
          '<p>Monto: <b style="color:var(--fg)">' + p.price + ' ' + p.per + '</b></p>' +
          '<p class="fine" style="margin:0;border:1px dashed var(--line);border-radius:10px;padding:10px 12px">El cobro automático con ' + p.name + ' se está terminando de conectar. Para activar tu cuenta ahora, escribinos' +
          (CFG.SUPPORT_CONTACT ? ' a <b style="color:var(--fg)">' + esc(CFG.SUPPORT_CONTACT) + '</b>' : '') + ' y la activamos enseguida.</p>' +
          '<button class="btn btn-ghost btn-block" data-act="back" type="button">Volver</button>';
        return;
      }
      box.innerHTML = '<h2 class="title" id="pay-title">Pagar con ' + p.name + '</h2>' +
        '<p>Monto: <b style="color:var(--fg)">' + p.price + ' ' + p.per + '</b></p>' +
        '<p class="fine" style="margin:0;border:1px dashed var(--line);border-radius:10px;padding:10px 12px">Modo demostración. En la versión final acá se abre ' + p.name + ' y la suscripción se activa sola cuando el pago se aprueba.</p>' +
        '<button class="btn btn-gold btn-block" data-act="approve" type="button">Simular pago aprobado</button>' +
        '<button class="btn btn-ghost btn-block" data-act="back" type="button">Volver</button>';
      return;
    }
    const wasPaid = (u.paidUntil || 0) > 0;
    box.innerHTML = '<h2 class="title" id="pay-title">' + (payUI.locked ? (wasPaid ? 'Tu suscripción venció' : 'Terminó tu mes gratis') : 'Activar suscripción') + '</h2>' +
      '<p>' + (payUI.locked ? 'Tus datos están guardados. Para seguir usando Barber Turnos y recibir turnos online, pagá la suscripción mensual.' : 'Elegí cómo querés pagar. Cada pago suma 30 días.') + '</p>' +
      '<div class="plans">' + planHtml('mp') + planHtml('paypal') + '</div>' +
      (payUI.locked ? '<button class="btn btn-ghost btn-block js-out" type="button">Salir</button>' : '<button class="btn btn-ghost btn-block" data-act="close" type="button">Ahora no</button>');
  }
  $('#pay-box').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.method) { payUI.step = 'checkout'; payUI.method = t.dataset.method; renderPay(); const f = $('#pay-box button'); if (f) f.focus(); }
    else if (t.dataset.act === 'back') { payUI.step = 'choose'; renderPay(); const f = $('#pay-box button'); if (f) f.focus(); }
    else if (t.dataset.act === 'close') closePay();
    else if (t.dataset.act === 'approve') approvePay();
    else if (t.dataset.act === 'mp-sub') startMp(t);
  });
  $('#pay-bg').addEventListener('click', e => { if (e.target.id === 'pay-bg' && !payUI.locked) closePay(); });
  function approvePay() {
    const u = db.users[db.session], p = PLANS[payUI.method], now = Date.now();
    u.paidUntil = Math.max(now, u.trialEnd || 0, u.paidUntil || 0) + 30 * DAY_MS;
    (u.payments = u.payments || []).unshift({ ts: now, method: p.name, amount: p.price });
    save(); closePay(); refreshCurrent();
    toast('Pago aprobado (demo). Activa hasta el ' + longDate(u.paidUntil));
  }
  function refreshCurrent() {
    if (!$('#v-config').hidden) renderConfig();
    else if (!$('#v-report').hidden) renderReport();
    else if (!$('#v-panel').hidden) renderPanel();
    else if (!$('#v-agenda').hidden) renderAgenda();
    else if (!$('#v-salon').hidden) renderSalon();
  }

  /* ---------- administrador del sistema (solo la cuenta admin) ---------- */
  let adm = { rows: null, confirm: null, filter: 'all', err: '', busy: false };
  function admState(r) {
    const now = Date.now(), t = Date.parse(r.trial_end) || 0, p = r.paid_until ? Date.parse(r.paid_until) : 0, until = Math.max(t, p);
    if (r.lifetime) return { k: 'lifetime' };
    if (now >= until) return { k: 'expired', until: until };
    return { k: p > t ? 'paid' : 'trial', until: until, days: Math.ceil((until - now) / DAY_MS) };
  }
  const admErr = e => /forbidden|42501/i.test((e && (e.message || e.code)) || '') ? 'Esta cuenta no es administradora.' : 'No se pudo completar. Revisá la conexión y probá de nuevo.';
  async function loadAdmin() {
    adm.err = ''; adm.busy = true; renderAdmin();
    try {
      const r = await sb.rpc('admin_list');
      if (r.error) throw r.error;
      adm.rows = r.data || [];
    } catch (e) { adm.err = admErr(e); }
    adm.busy = false; renderAdmin();
  }
  function renderAdmin() {
    renderHeader();
    const body = $('#ad-body'); if (!body) return;
    const rows = (adm.rows || []).map(r => Object.assign({ st: admState(r) }, r));
    const cnt = { all: rows.length, trial: 0, paid: 0, expired: 0, lifetime: 0 };
    rows.forEach(r => { cnt[r.st.k]++; });
    const FIL = [['all', 'Todas'], ['trial', 'En prueba'], ['paid', 'Pagas'], ['expired', 'Vencidas'], ['lifetime', 'De por vida']];
    const list = rows.filter(r => adm.filter === 'all' || r.st.k === adm.filter);
    let h = '<section class="card"><div class="hint-row" style="justify-content:space-between"><h2 class="title">Barberías registradas</h2>' +
      '<button class="btn btn-ghost btn-sm" data-ad="reload" type="button"' + (adm.busy ? ' disabled' : '') + '>' + (adm.busy ? 'Cargando…' : 'Actualizar') + '</button></div>' +
      '<div class="chips adm-fil">' + FIL.map(f => '<button class="chip" type="button" data-ad="filter" data-f="' + f[0] + '" aria-pressed="' + (adm.filter === f[0]) + '">' + f[1] + ' <b class="num">' + cnt[f[0]] + '</b></button>').join('') + '</div></section>';
    if (adm.err) h += '<p class="fine" style="color:var(--red)">' + esc(adm.err) + '</p>';
    if (!adm.rows && !adm.err) h += '<p class="pick-empty">Cargando…</p>';
    else if (adm.rows && !list.length) h += '<p class="pick-empty">No hay barberías en esta lista.</p>';
    h += list.map(r => {
      const st = r.st, me = r.is_admin;
      const pill = st.k === 'lifetime' ? '<span class="pill ok">De por vida</span>' : st.k === 'paid' ? '<span class="pill ok">Pagó</span>' : st.k === 'trial' ? '<span class="pill new">Mes gratis</span>' : '<span class="pill bad">Vencida</span>';
      const line = st.k === 'lifetime' ? 'Gratis de por vida'
        : st.k === 'paid' ? 'Mes pagado. Activa hasta el ' + longDate(st.until) + ' (' + st.days + (st.days === 1 ? ' día' : ' días') + ')'
        : st.k === 'trial' ? 'Le quedan ' + st.days + (st.days === 1 ? ' día' : ' días') + ' gratis (hasta el ' + longDate(st.until) + ')'
        : 'Venció el ' + longDate(st.until) + '. Sin pagar';
      const auto = r.sub_status === 'authorized' ? ' · cobro automático activo' : '';
      let acts = '';
      if (me) acts = '<span class="fine">Tu cuenta</span>';
      else if (adm.confirm === r.id) acts = '<span class="adm-warn">¿Eliminar "' + esc(r.shop) + '" y todos sus datos? No se puede deshacer.</span>' +
        '<div class="adm-acts"><button class="btn btn-sm adm-del" data-ad="yes" data-id="' + r.id + '" type="button">Sí, eliminar</button><button class="btn btn-ghost btn-sm" data-ad="no" type="button">No</button></div>';
      else acts = '<div class="adm-acts"><button class="btn btn-sm' + (r.lifetime ? ' btn-ghost' : ' btn-gold') + '" data-ad="life" data-id="' + r.id + '" data-val="' + (r.lifetime ? '0' : '1') + '" type="button">' + (r.lifetime ? 'Quitar gratis de por vida' : 'Dar gratis de por vida') + '</button>' +
        '<button class="btn btn-ghost btn-sm adm-delb" data-ad="del" data-id="' + r.id + '" type="button">Eliminar cuenta</button></div>';
      return '<article class="card adm-row"><div class="hint-row" style="justify-content:space-between;align-items:flex-start"><div style="min-width:0"><h3 class="adm-shop">' + esc(r.shop) + '</h3>' +
        '<p class="fine adm-mail">' + esc(r.email) + (r.owner ? ' · ' + esc(r.owner) : '') + (r.phone ? ' · ' + esc(r.phone) : '') + '</p></div>' + pill + '</div>' +
        '<p>' + esc(line) + '</p><p class="fine">Se registró el ' + longDate(Date.parse(r.created_at)) + esc(auto) + '</p>' + acts + '</article>';
    }).join('');
    body.innerHTML = h;
  }
  $('#ad-body').addEventListener('click', async e => {
    const t = e.target.closest('[data-ad]'); if (!t || t.disabled) return;
    const a = t.dataset.ad, id = t.dataset.id;
    if (a === 'filter') { adm.filter = t.dataset.f; adm.confirm = null; renderAdmin(); }
    else if (a === 'reload') loadAdmin();
    else if (a === 'del') { adm.confirm = id; renderAdmin(); }
    else if (a === 'no') { adm.confirm = null; renderAdmin(); }
    else if (a === 'life' || a === 'yes') {
      t.disabled = true;
      try {
        const r = a === 'life' ? await sb.rpc('admin_set_lifetime', { uid: id, val: t.dataset.val === '1' }) : await sb.rpc('admin_delete_user', { uid: id });
        if (r.error) throw r.error;
        toast(a === 'yes' ? 'Cuenta eliminada' : t.dataset.val === '1' ? 'Ahora es gratis de por vida' : 'Ya no es gratis de por vida');
        adm.confirm = null; loadAdmin();
      } catch (ex) { t.disabled = false; toast(admErr(ex)); }
    }
  });

  /* ---------- configuración ---------- */
  function renderConfig() {
    renderHeader();
    const u = user(), st = subState(u);
    const pill = st.kind === 'lifetime' ? '<span class="pill ok">De por vida</span>' : st.kind === 'trial' ? '<span class="pill new">Mes gratis</span>' : st.kind === 'paid' ? '<span class="pill ok">Activa</span>' : '<span class="pill bad">Vencida</span>';
    const line = st.kind === 'lifetime' ? 'Tu cuenta es gratis de por vida. No tenés que pagar nada.' : st.kind === 'trial' ? 'Te quedan ' + st.days + (st.days === 1 ? ' día' : ' días') + ' de prueba gratis. Vence el ' + longDate(st.until) + '.'
      : st.kind === 'paid' ? 'Suscripción activa hasta el ' + longDate(st.until) + ' (' + st.days + (st.days === 1 ? ' día' : ' días') + ').'
      : 'La suscripción venció. La cuenta está bloqueada hasta que pagues.';
    const pays = (u.payments || []).slice(0, 5);
    const email = db.session, sub = isCloud() ? u.sub : null;
    let autoHtml = '', plansHtml = '<div class="plans" style="margin-top:6px">' + planHtml('mp') + planHtml('paypal') + '</div>';
    if (st.kind === 'lifetime') {
      plansHtml = '';
    } else if (sub && sub.status === 'authorized') {
      autoHtml = '<p class="fine" style="margin:0;border:1px solid var(--line);border-radius:10px;padding:10px 12px">Cobro automático con Mercado Pago <b>activo</b>' + (sub.next ? '. Próximo cobro: <b>' + longDate(sub.next) + '</b>' : '') + '.</p>' +
        '<button class="btn btn-ghost btn-sm" data-act="mp-cancel" type="button" style="align-self:flex-start;margin-top:8px">Cancelar cobro automático</button>';
      plansHtml = '';
    } else if (sub && sub.status === 'pending') {
      autoHtml = '<p class="fine" style="margin:0">Tenés una suscripción de Mercado Pago sin terminar. Si ya la confirmaste, se activa sola en unos minutos.</p>';
    } else if (sub && (sub.status === 'cancelled' || sub.status === 'paused')) {
      autoHtml = '<p class="fine" style="margin:0">El cobro automático está ' + (sub.status === 'paused' ? 'pausado' : 'cancelado') + '. Tu cuenta sigue activa hasta el ' + longDate(st.until) + '.</p>';
    }
    $('#cf-body').innerHTML =
      '<section class="card sub-state"><div class="hint-row" style="justify-content:space-between"><h2 class="title">Suscripción</h2>' + pill + '</div>' +
      '<p>' + line + '</p>' + autoHtml + plansHtml +
      '<p class="fine">El primer mes es gratis. Si no se paga al vencer, la cuenta se bloquea y tus clientes no pueden sacar turnos online. Tus datos no se borran.</p>' +
      (pays.length ? '<h3 class="sub-title" style="margin-top:6px">Pagos</h3><ul class="pay-list">' + pays.map(p => '<li><span>' + longDate(p.ts) + ' · ' + esc(p.method) + '</span><b class="num">' + esc(p.amount) + '</b></li>').join('') + '</ul>' : '') +
      '</section>' +
      '<form class="card" id="cf-form" novalidate><h2 class="title" style="margin-bottom:12px">Datos de la barbería</h2><div class="form">' +
      '<div class="field"><label class="label" for="cf-shop">Nombre de la barbería</label><input class="in" id="cf-shop" type="text" maxlength="40" value="' + esc(u.shop) + '"></div>' +
      '<div class="field"><span class="label">Logo de la barbería</span><div class="logo-pick">' +
        '<img class="logo-prev' + (u.logo ? ' custom' : '') + '" src="' + esc(u.logo || DEFAULT_LOGO) + '" alt="Logo actual">' +
        '<div class="logo-acts"><label class="btn btn-sm" for="cf-logo" tabindex="0">' + (u.logo ? 'Cambiar imagen' : 'Subir imagen') + '</label>' +
        (u.logo ? '<button class="btn btn-ghost btn-sm" type="button" data-logo="reset">Usar el de Barber Turnos</button>' : '') + '</div>' +
        '<input id="cf-logo" type="file" accept="image/*" hidden></div>' +
        '<span class="fine" style="margin:0">Aparece en la capa de cada sillón y el nombre del comercio queda en el cartel de la pared. Funciona mejor con una imagen cuadrada.</span></div>' +
      '<div class="field"><label class="label" for="cf-owner">Tu nombre</label><input class="in" id="cf-owner" type="text" maxlength="40" value="' + esc(u.owner) + '"></div>' +
      '<div class="field"><label class="label" for="cf-email">Email de la cuenta</label><input class="in" id="cf-email" type="email" value="' + esc(email) + '" readonly></div>' +
      '<div class="field"><label class="label" for="cf-phone">WhatsApp o teléfono</label><input class="in" id="cf-phone" type="tel" inputmode="tel" maxlength="20" placeholder="11 5555 0000" value="' + esc(u.phone || '') + '"></div>' +
      '<div class="field"><label class="label" for="cf-addr">Dirección</label><input class="in" id="cf-addr" type="text" maxlength="80" placeholder="Calle y número, barrio" value="' + esc(u.address || '') + '"></div>' +
      '<div class="field"><label class="label" for="cf-slug">Nombre en el link de reservas</label><input class="in" id="cf-slug" type="text" maxlength="40" autocapitalize="none" value="' + esc(u.slug) + '">' +
      '<span class="fine" style="margin:0">Tu link termina en <b>#reservar-' + esc(u.slug) + '</b>. Si lo cambiás, el link anterior deja de funcionar.</span></div>' +
      '<p class="err" id="cf-err" role="alert"></p><button class="btn btn-gold btn-block" type="submit">Guardar datos</button></div></form>' +
      '';
  }
  $('#cf-body').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.logo === 'reset') { const u = user(); delete u.logo; save(); renderConfig(); toast('Logo restablecido'); return; }
    if (t.dataset.method) openPay({ step: 'checkout', method: t.dataset.method });
    else if (t.dataset.act === 'mp-cancel') cancelMp(t);
  });
  $('#cf-body').addEventListener('change', e => {
    if (e.target.id !== 'cf-logo') return;
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { toast('Elegí un archivo de imagen'); return; }
    const rd = new FileReader();
    rd.onerror = () => toast('No se pudo leer la imagen');
    rd.onload = () => {
      const im = new Image();
      im.onerror = () => toast('No se pudo abrir esa imagen');
      im.onload = () => {
        const D = 320, c = document.createElement('canvas'); c.width = c.height = D;
        const g = c.getContext('2d'), r = Math.min(im.width, im.height);
        g.drawImage(im, (im.width - r) / 2, (im.height - r) / 2, r, r, 0, 0, D, D);
        let url = c.toDataURL('image/png');
        if (url.length > 260000) url = c.toDataURL('image/jpeg', .88);
        const u = user(); u.logo = url; save(); renderConfig(); toast('Logo actualizado');
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  });
  $('#cf-body').addEventListener('submit', async e => {
    if (e.target.id !== 'cf-form') return;
    e.preventDefault();
    const u = user(), err = $('#cf-err'), name = $('#cf-shop').value.trim(), slug = slugify($('#cf-slug').value);
    if (!name) { err.textContent = 'Escribí el nombre de la barbería.'; return; }
    if (slug.length < 3 || /^demo-/.test(slug) && !u.demo) { err.textContent = 'El nombre del link necesita al menos 3 letras y no puede empezar con "demo-".'; return; }
    if (Object.keys(db.users).some(m => m !== db.session && m.indexOf('public:') !== 0 && db.users[m].slug === slug)) { err.textContent = 'Ese nombre de link ya lo usa otra barbería. Probá con otro.'; return; }
    const prev = { shop: u.shop, owner: u.owner, phone: u.phone, address: u.address, slug: u.slug };
    u.shop = name; u.owner = $('#cf-owner').value.trim() || u.owner; u.phone = $('#cf-phone').value.trim(); u.address = $('#cf-addr').value.trim(); u.slug = slug;
    if (isCloud()) {
      const er = await pushProfile();
      if (er) {
        Object.assign(u, prev);
        err.textContent = er.code === '23505' ? 'Ese nombre de link ya lo usa otra barbería. Probá con otro.' : 'No se pudieron guardar los datos. Probá de nuevo.';
        return;
      }
    } else save();
    renderConfig(); toast('Datos guardados');
  });

  /* ---------- reporte de ventas ---------- */
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const MON3 = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  let rp = { g: 'day', day: dayKey(new Date()), f: -1 };
  const pk = (g, key) => g === 'day' ? key : g === 'month' ? key.slice(0, 7) : key.slice(0, 4);
  function shiftKey(g, key, n) {
    const d = parseKey(key);
    if (g === 'day') d.setDate(d.getDate() + n);
    else if (g === 'month') { d.setDate(1); d.setMonth(d.getMonth() + n); }
    else { d.setMonth(0, 1); d.setFullYear(d.getFullYear() + n); }
    return dayKey(d);
  }
  function lastYearKey(g, key) { const d = parseKey(key); d.setFullYear(d.getFullYear() - 1); return pk(g, dayKey(d)); }
  function perLabel(g, k, short) {
    if (g === 'year') return k;
    if (g === 'month') { const m = +k.slice(5, 7) - 1; return short ? MON3[m] + ' ' + k.slice(2, 4) : MONTHS[m] + ' ' + k.slice(0, 4); }
    const d = parseKey(k);
    if (!short && k === dayKey(new Date())) return 'hoy';
    return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  }
  const emptyAgg = () => ({ total: 0, count: 0, owner: 0, svc: {}, meth: {}, bar: {} });
  function aggregate(g, f) {
    const S = shop(), map = {}, bid = f >= 0 ? S.barbers[f].id : null;
    S.cuts.forEach(c => {
      if (bid && c.b !== bid) return;
      const k = pk(g, dayKey(new Date(c.ts)));
      const m = map[k] || (map[k] = emptyAgg());
      const o = ownerShare(c);
      m.total += c.price; m.count++; m.owner += o;
      const s = m.svc[c.service] || (m.svc[c.service] = { q: 0, t: 0 }); s.q++; s.t += c.price;
      m.meth[c.method] = (m.meth[c.method] || 0) + c.price;
      const bb = m.bar[c.b] || (m.bar[c.b] = { q: 0, t: 0, o: 0 }); bb.q++; bb.t += c.price; bb.o += o;
    });
    return map;
  }
  function deltaHtml(cur, prev) {
    if (!prev) return '<span class="delta na">sin datos</span>';
    const p = Math.round((cur - prev) / prev * 100);
    if (p === 0) return '<span class="delta na">igual</span>';
    return '<span class="delta ' + (p > 0 ? 'up' : 'down') + '">' + (p > 0 ? '▲ +' : '▼ ') + p + '%</span>';
  }
  function renderReport() {
    renderHeader();
    const S = shop(), g = rp.g, today = dayKey(new Date());
    if (rp.f >= S.barbers.length) rp.f = -1;
    const map = aggregate(g, rp.f), key = pk(g, rp.day), cur = map[key] || emptyAgg();
    const prevK = pk(g, shiftKey(g, rp.day, -1)), lyK = g === 'year' ? null : lastYearKey(g, rp.day);
    const prev = map[prevK] || emptyAgg(), ly = lyK ? (map[lyK] || emptyAgg()) : null;
    const isNow = key === pk(g, today), anyComm = S.barbers.some(b => b.commission > 0);
    const title = g === 'day' ? parseKey(rp.day).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : g === 'month' ? MONTHS[+key.slice(5, 7) - 1] + ' de ' + key.slice(0, 4) : 'Año ' + key;
    const chips = ['<button type="button" class="chip" data-f="-1" aria-pressed="' + (rp.f < 0) + '">Todos</button>']
      .concat(S.barbers.map((b, i) => '<button type="button" class="chip" style="--c:' + COLORS[i] + '" data-f="' + i + '" aria-pressed="' + (rp.f === i) + '"><i></i>' + esc(b.name) + '</button>')).join('');

    // servicios vendidos
    const rows = Object.keys(cur.svc).map(n => ({ n: n, q: cur.svc[n].q, t: cur.svc[n].t })).sort((a, b) => b.t - a.t);
    const svcHtml = rows.length ? rows.map(r =>
      '<div class="svc-row"><span class="nm">' + esc(r.n) + '</span><span class="q num">' + r.q + (r.q === 1 ? ' vendido' : ' vendidos') + '</span><b class="num">' + fmt(r.t) + '</b>' +
      '<div class="bar"><i style="width:' + Math.round(r.t / cur.total * 100) + '%"></i></div><span class="pc num">' + Math.round(r.t / cur.total * 100) + '% de lo vendido</span></div>').join('')
      : '<p class="none">No hay ventas registradas en este período.</p>';
    const methHtml = METHODS.map(m => {
      const t = cur.meth[m.id] || 0;
      return '<div class="method"><span>' + m.name + '</span><b class="num">' + fmt(t) + '</b><div class="bar"><i style="width:' + (cur.total ? Math.round(t / cur.total * 100) : 0) + '%"></i></div></div>';
    }).join('');
    let barHtml = '';
    if (rp.f < 0) {
      const ids = Object.keys(cur.bar), known = S.barbers.map(b => b.id);
      const others = ids.filter(id => known.indexOf(id) < 0).reduce((a, id) => ({ q: a.q + cur.bar[id].q, t: a.t + cur.bar[id].t, o: a.o + cur.bar[id].o }), { q: 0, t: 0, o: 0 });
      barHtml = '<section class="card"><h3 class="sub-title">Por barbero</h3>' +
        S.barbers.map((b, i) => ({ n: b.name, i: i, d: cur.bar[b.id] || { q: 0, t: 0, o: 0 }, hasC: b.commission > 0 })).concat(others.q ? [{ n: 'Barberos anteriores', i: -1, d: others }] : [])
          .map(r => '<div class="svc-row"><span class="nm" style="display:flex;align-items:center;gap:8px">' + (r.i >= 0 ? '<i class="dot" style="--c:' + COLORS[r.i] + '"></i>' : '') + esc(r.n) + '</span><span class="q num">' + r.d.q + (r.d.q === 1 ? ' servicio' : ' servicios') + '</span><b class="num">' + fmt(r.d.t) + '</b>' +
            '<div class="bar"><i style="width:' + (cur.total ? Math.round(r.d.t / cur.total * 100) : 0) + '%"></i></div>' +
            (r.d.o > 0 ? '<span class="pc num">Dueño ' + fmt(r.d.o) + ' · Barbero ' + fmt(r.d.t - r.d.o) + '</span>' : '') + '</div>').join('') + '</section>';
    }

    // historial: serie de períodos terminando en el seleccionado
    const nPer = g === 'day' ? 14 : g === 'month' ? 12 : 5, series = [];
    for (let i = nPer - 1; i >= 0; i--) {
      const k = pk(g, shiftKey(g, rp.day, -i)), m = map[k] || emptyAgg();
      series.push({ k: k, total: m.total, count: m.count });
    }
    const max = Math.max.apply(null, series.map(s => s.total).concat([1]));
    const firstOfKey = k => g === 'day' ? k : g === 'month' ? k + '-01' : k + '-01-01';
    const lab = s => g === 'day' ? String(+s.k.slice(8, 10)) : g === 'month' ? MON3[+s.k.slice(5, 7) - 1] : s.k;
    const bars = series.map(s => '<button type="button" class="barcol" data-pk="' + firstOfKey(s.k) + '" aria-pressed="' + (s.k === key) + '" aria-label="' + esc(perLabel(g, s.k, true)) + ': ' + fmt(s.total) + '">' +
      '<span class="track"><i class="fill" style="height:' + Math.max(1, Math.round(s.total / max * 100)) + '%"></i></span><span class="lab num">' + lab(s) + '</span></button>').join('');
    const histRows = series.slice().reverse().map((s, i, arr) => {
      const older = arr[i + 1];
      return '<tr class="' + (s.k === key ? 'sel' : '') + '"><td><button type="button" data-pk="' + firstOfKey(s.k) + '">' + esc(perLabel(g, s.k, true)) + '</button></td><td class="num">' + fmt(s.total) + '</td><td class="num">' + s.count + '</td><td>' + (older ? deltaHtml(s.total, older.total) : '') + '</td></tr>';
    }).join('');
    const gTxt = g === 'day' ? 'Últimos 14 días' : g === 'month' ? 'Últimos 12 meses' : 'Últimos 5 años';

    $('#rp-body').innerHTML =
      '<div><h2 class="title">Reporte de ventas</h2><p class="fine">Lo que se vendió, para ver cómo evoluciona tu barbería con el tiempo.</p></div>' +
      '<div class="rp-ctrl"><div class="seg3" role="group" aria-label="Período">' +
      [['day', 'Día'], ['month', 'Mes'], ['year', 'Año']].map(x => '<button type="button" data-g="' + x[0] + '" aria-pressed="' + (g === x[0]) + '">' + x[1] + '</button>').join('') + '</div>' +
      '<div class="daynav"><button class="btn" id="rp-prev" type="button" aria-label="Período anterior">‹</button><div class="day"><b style="font-size:19px">' + esc(title.charAt(0).toUpperCase() + title.slice(1)) + '</b>' +
      (isNow ? '<span>En curso</span>' : '<span>&nbsp;</span>') + '</div><button class="btn" id="rp-next" type="button" aria-label="Período siguiente"' + (isNow ? ' disabled' : '') + '>›</button></div>' +
      '<div class="chips" role="group" aria-label="Barbero">' + chips + '</div></div>' +
      '<div class="kpis"><div class="stat main"><span class="label">Vendido</span><b class="num">' + fmt(cur.total) + '</b></div>' +
      '<div class="stat"><span class="label">Servicios</span><b class="num">' + cur.count + '</b></div>' +
      '<div class="stat"><span class="label">Promedio</span><b class="num">' + fmt(cur.count ? Math.round(cur.total / cur.count) : 0) + '</b></div></div>' +
      '<section class="card"><h3 class="sub-title">Comparación</h3><ul class="cmp">' +
      '<li><span>' + (g === 'day' ? 'Día anterior' : g === 'month' ? 'Mes anterior' : 'Año anterior') + '</span>' + deltaHtml(cur.total, prev.total) + '<small>' + esc(perLabel(g, prevK, true)) + ': ' + fmt(prev.total) + ' · ' + prev.count + ' servicios</small></li>' +
      (ly ? '<li><span>Mismo ' + (g === 'day' ? 'día' : 'mes') + ' del año pasado</span>' + deltaHtml(cur.total, ly.total) + '<small>' + esc(perLabel(g, lyK, true)) + ': ' + fmt(ly.total) + ' · ' + ly.count + ' servicios</small></li>' : '') +
      '</ul>' + (isNow ? '<p class="rp-note" style="margin-top:10px">Este período todavía no terminó, así que la comparación puede verse más baja.</p>' : '') + '</section>' +
      '<section class="card"><h3 class="sub-title">Reparto</h3>' + (anyComm || cur.owner
        ? '<div class="method"><span>Para el dueño' + (cur.total ? ' (' + Math.round(cur.owner / cur.total * 100) + '%)' : '') + '</span><b class="num">' + fmt(cur.owner) + '</b><div class="bar"><i style="width:' + (cur.total ? Math.round(cur.owner / cur.total * 100) : 0) + '%"></i></div></div>' +
          '<div class="method" style="margin-top:10px"><span>Para ' + (rp.f >= 0 ? esc(S.barbers[rp.f].name) : 'los barberos') + '</span><b class="num">' + fmt(cur.total - cur.owner) + '</b><div class="bar"><i style="width:' + (cur.total ? Math.round((cur.total - cur.owner) / cur.total * 100) : 0) + '%"></i></div></div>'
        : '<p class="none">Todavía no configuraste comisiones. Cargala en Panel, dentro de cada barbero.</p>') + '</section>' +
      '<section class="card"><h3 class="sub-title">Servicios vendidos</h3>' + svcHtml + '</section>' +
      '<section class="card"><h3 class="sub-title">Cómo se cobró</h3><div class="methods">' + methHtml + '</div></section>' + barHtml +
      '<section class="card"><h3 class="sub-title">Historial · ' + gTxt + '</h3>' +
      '<div class="chart-top"><span>Tocá una barra para ver ese período</span><span>Máximo <b class="num">' + fmt(max === 1 && !series.some(s => s.total) ? 0 : max) + '</b></span></div>' +
      '<div class="bars" role="group" aria-label="Ventas por período">' + bars + '</div>' +
      '<div class="tbl-wrap"><table class="hist"><thead><tr><th>Período</th><th>Vendido</th><th>Serv.</th><th>vs ant.</th></tr></thead><tbody>' + histRows + '</tbody></table></div></section>';
  }
  $('#rp-body').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.g) { rp.g = t.dataset.g; }
    else if (t.dataset.f != null) { rp.f = +t.dataset.f; }
    else if (t.dataset.pk) { rp.day = t.dataset.pk; }
    else if (t.id === 'rp-prev') { rp.day = shiftKey(rp.g, rp.day, -1); }
    else if (t.id === 'rp-next') { const nx = shiftKey(rp.g, rp.day, 1); if (pk(rp.g, nx) <= pk(rp.g, dayKey(new Date()))) rp.day = nx; }
    else return;
    if (rp.day > dayKey(new Date())) rp.day = dayKey(new Date());
    renderReport();
  });


  /* ---------- arranque ---------- */
  new ResizeObserver(() => { stage.style.setProperty('--u', (stage.clientHeight * 1672 / 941 / 100) + 'px'); if (stageN) updateArrows(); }).observe(stage);
  window.addEventListener('resize', () => { if (stageN) updateArrows(); });
  window.addEventListener('hashchange', route);
  setInterval(gate, 60000);
  (async function boot() {
    if (sb) {
      show('v-boot');
      try {
        const r = await sb.auth.getSession();
        if (r.data && r.data.session) await loadCloud(r.data.session);
      } catch (e) { stopCloud(); toast('No pudimos cargar tus datos. Revisá tu conexión e ingresá de nuevo.'); }
    }
    route();
    if (sb && cloud.uid && /[?&]pago=/.test(location.search)) {
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
      confirmReturn();
    }
  })();
})();

