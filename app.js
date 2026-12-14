// Pinkytrip – Web-App, Version 1
// Login (E-Mail + Passwort), Reisen anlegen, einladen, beitreten, Profil.

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://fcoqeixmvnoqalohjcez.supabase.co';
const SUPABASE_KEY = 'sb_publishable_oLUHJobQ4WY8tCAnRGrnHA_PzxmWc2-';
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const app = document.getElementById('app');
const DEMO_EMAIL = 'pinkytripdemo@icloud.com';
const state = { user: null, profile: null, cache: {} };

// ---------------------------------------------------------------------
// Hilfen
// ---------------------------------------------------------------------

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const AVATAR_COLORS = ['#F2C6D3', '#CFE3D8', '#F6DDB4', '#CFE0EE', '#E6D5F0', '#F9C6A0', '#D7E6E3'];
const BUNDESLAENDER = [
  ['BW', 'Baden-Württemberg'], ['BY', 'Bayern'], ['BE', 'Berlin'], ['BB', 'Brandenburg'], ['HB', 'Bremen'],
  ['HH', 'Hamburg'], ['HE', 'Hessen'], ['MV', 'Mecklenburg-Vorpommern'], ['NI', 'Niedersachsen'],
  ['NW', 'Nordrhein-Westfalen'], ['RP', 'Rheinland-Pfalz'], ['SL', 'Saarland'], ['SN', 'Sachsen'],
  ['ST', 'Sachsen-Anhalt'], ['SH', 'Schleswig-Holstein'], ['TH', 'Thüringen']
];

const initials = (name) => (name || '?').trim().charAt(0).toUpperCase() || '?';
const colorFor = (id) => AVATAR_COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
const monthLabel = (iso) => { const d = new Date(iso + 'T12:00:00'); return MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
const dayLabel = (iso) => { const d = new Date(iso + 'T12:00:00'); return WD[d.getDay()] + ', ' + d.getDate() + '. ' + MONTHS[d.getMonth()]; };
const daysUntil = (iso) => Math.ceil((new Date(iso + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000);
const monthIso = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}-01`;

function store(key, value) {
  try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch (e) { /* privat */ }
}
function load(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}

function toast(text) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function errorText(err) {
  const m = (err && (err.message || err.error_description)) || String(err);
  if (/Invalid login credentials/i.test(m)) return 'E-Mail oder Passwort stimmt nicht.';
  if (/already registered|already been registered/i.test(m)) return 'Diese E-Mail ist schon registriert. Melde dich an.';
  if (/Password should be/i.test(m)) return 'Das Passwort braucht mindestens 6 Zeichen.';
  if (/Code nicht gefunden/i.test(m)) return 'Diesen Code gibt es nicht.';
  if (/Reise ist voll/i.test(m)) return 'Die Reise ist schon voll.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Keine Verbindung. Bitte später nochmal.';
  if (/not authorized/i.test(m)) return 'An diese E-Mail kann gerade keine Mail verschickt werden.';
  if (/rate limit/i.test(m)) return 'Zu viele Mails in kurzer Zeit. Bitte später nochmal.';
  if (/should be different/i.test(m)) return 'Das neue Passwort muss anders sein als das alte.';
  if (/gerade erst erinnert|Nur der Organisator/i.test(m)) return m;
  return 'Das hat nicht geklappt: ' + m;
}

const icon = {
  back: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  chevron: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6B615A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  plusDark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  clock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  arrow: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#D6245E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
  camera: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
  copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  invite: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6"/></svg>',
  pin: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D6245E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/></svg>'
};

function tabbar(active) {
  const items = [
    ['home', '#/', 'Home', '<path d="M4 10.5L12 4l8 6.5V20H4z"/><path d="M9.5 20v-6h5v6"/>'],
    ['reisen', '#/reisen', 'Reisen', '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>'],
    ['profil', '#/profil', 'Profil', '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>']
  ];
  return `<nav class="tabbar" aria-label="Hauptmenü">${items.map(([k, href, label, svg]) =>
    `<a href="${href}" class="${k === active ? 'active' : ''}"${k === active ? ' aria-current="page"' : ''}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg}</svg>${label}</a>`).join('')}</nav>`;
}

function render(html, { tab = null, keepScroll = false } = {}) {
  app.innerHTML = `<div class="screen ${tab ? 'has-tabbar' : ''}">${html}</div>${tab ? tabbar(tab) : ''}`;
  if (!keepScroll) window.scrollTo(0, 0);
}

function openSheet(html, onMount) {
  closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><span class="grabber"></span>${html}</div>`;
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSheet(); });
  document.body.appendChild(wrap);
  if (onMount) onMount(wrap);
  return wrap;
}
function closeSheet() { document.querySelectorAll('.sheet-backdrop').forEach((s) => s.remove()); }

// Monats-Auswahl als Bottom Sheet
function monthSheet({ title, value, min, onPick }) {
  let year = Number(value.slice(0, 4));
  const now = new Date();
  const nowKey = now.getFullYear() * 12 + now.getMonth();
  const draw = (wrap) => {
    const cur = Number(value.slice(0, 4)) * 12 + Number(value.slice(5, 7)) - 1;
    const minKey = min ? Number(min.slice(0, 4)) * 12 + Number(min.slice(5, 7)) - 1 : nowKey;
    $('.ms-year', wrap).textContent = year;
    $('.month-grid', wrap).innerHTML = MONTHS.map((m, i) => {
      const k = year * 12 + i;
      return `<button type="button" data-k="${k}" class="${k === cur ? 'on' : ''}" ${k < Math.max(minKey, nowKey) ? 'disabled' : ''}>${m}</button>`;
    }).join('');
  };
  openSheet(`
    <h2 style="text-align:center;font-size:20px">${esc(title)}</h2>
    <div class="between">
      <button type="button" class="square-btn ms-prev" aria-label="Vorheriges Jahr" style="background:none">${icon.back}</button>
      <span class="ms-year" style="font-family:var(--display);font-size:22px;font-weight:700"></span>
      <button type="button" class="square-btn ms-next" aria-label="Nächstes Jahr" style="background:none;transform:scaleX(-1)">${icon.back}</button>
    </div>
    <div class="month-grid"></div>`, (wrap) => {
    draw(wrap);
    $('.ms-prev', wrap).onclick = () => { year = Math.max(now.getFullYear(), year - 1); draw(wrap); };
    $('.ms-next', wrap).onclick = () => { year = Math.min(now.getFullYear() + 3, year + 1); draw(wrap); };
    $('.month-grid', wrap).onclick = (e) => {
      const b = e.target.closest('button[data-k]');
      if (!b || b.disabled) return;
      const k = Number(b.dataset.k);
      closeSheet();
      onPick(monthIso(Math.floor(k / 12), k % 12));
    };
  });
}

// ---------------------------------------------------------------------
// Daten
// ---------------------------------------------------------------------

async function loadProfile() {
  const { data } = await sb.from('profiles').select('id, display_name, bundesland, avatar_url, news_seen_at').eq('id', state.user.id).maybeSingle();
  state.profile = data || { id: state.user.id, display_name: '', bundesland: 'HE' };
}

async function myTrips() {
  const { data: trips, error } = await sb.from('trips')
    .select('id, name, days, code, owner_id, color, cover_url, deadline_ziele, deadline_kalender, deadline_abstimmung, fixed_destination_id, fixed_start, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!trips.length) return [];
  const fixedIds = trips.map((t) => t.fixed_destination_id).filter(Boolean);
  const [{ data: members }, { data: fx }] = await Promise.all([
    sb.from('trip_members').select('trip_id').in('trip_id', trips.map((t) => t.id)),
    fixedIds.length ? sb.from('destinations').select('id, name').in('id', fixedIds) : Promise.resolve({ data: [] })
  ]);
  const count = {};
  (members || []).forEach((m) => { count[m.trip_id] = (count[m.trip_id] || 0) + 1; });
  const fixedName = Object.fromEntries((fx || []).map((d) => [d.id, d.name]));
  return trips.map((t) => ({ ...t, members: count[t.id] || 1, fixedName: fixedName[t.fixed_destination_id] || '' }));
}

async function tripWithMembers(id) {
  const { data: trip, error } = await sb.from('trips')
    .select('id, name, days, code, owner_id, color, cover_url, earliest_month, latest_month, deadline_ziele, deadline_kalender, deadline_abstimmung, fixed_destination_id, fixed_start')
    .eq('id', id).maybeSingle();
  if (error) throw error;
  if (!trip) return null;
  const { data: members } = await sb.from('trip_members').select('user_id, joined_at').eq('trip_id', id).order('joined_at');
  const ids = (members || []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await sb.from('profiles').select('id, display_name, avatar_url').in('id', ids) : { data: [] };
  const prof = Object.fromEntries((profiles || []).map((p) => [p.id, p]));
  return { ...trip, members: (members || []).map((m) => ({ ...m, name: (prof[m.user_id] || {}).display_name || 'Ohne Namen', avatar_url: (prof[m.user_id] || {}).avatar_url || '' })) };
}

const inviteLink = (code) => `${location.origin}${location.pathname}#/j/${code}`;

function tripStatusChip(t) {
  if (t.fixed_destination_id && t.fixed_start) return `<span class="chip ok">${esc((t.fixedName ? t.fixedName + ' · ' : '') + periodLabel(t.fixed_start, t.days))}</span>`;
  const steps = [['deadline_ziele', 'Ziele'], ['deadline_kalender', 'Kalender'], ['deadline_abstimmung', 'Abstimmung']];
  const cur = steps.find(([k]) => t[k] && daysUntil(t[k]) >= 0);
  if (!cur) return `<span class="chip">Ergebnis ansehen</span>`;
  const d = daysUntil(t[cur[0]]);
  return `<span class="chip warn">${icon.clock}${cur[1]} · ${d > 1 ? 'noch ' + d + ' Tage' : d === 1 ? 'noch 1 Tag' : 'heute'}</span>`;
}

// ---------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------

// ---------------------------------------------------------------------
// Homescreen & Mitteilungen
// ---------------------------------------------------------------------
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const b64ToBytes = (b) => { const t = atob(b.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b.length + 3) % 4)); return Uint8Array.from(t, (c) => c.charCodeAt(0)); };
const swReady = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('Service Worker fehlt')), 4000))]);

async function pushState() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return isIOS() && !isStandalone() ? 'install' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  try { const reg = await swReady(); return (await reg.pushManager.getSubscription()) ? 'on' : 'off'; } catch (e) { return 'unsupported'; }
}
async function enablePush() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Mitteilungen wurden nicht erlaubt.');
  const { data } = await sb.from('app_config').select('value').eq('key', 'vapid_public_key').maybeSingle();
  if (!data) throw new Error('Mitteilungen sind in Supabase noch nicht eingerichtet.');
  const reg = await swReady();
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(data.value) });
  await savePush(sub);
}
async function savePush(sub) {
  const j = sub.toJSON();
  const { error } = await sb.rpc('save_push_subscription', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
  if (error) throw error;
}
async function disablePush() {
  const reg = await swReady();
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  await sb.rpc('remove_push_subscription', { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}
// Nach dem Anmelden: vorhandenes Abo diesem Konto zuordnen
async function syncPush() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return;
    const sub = await (await swReady()).pushManager.getSubscription();
    if (sub) await savePush(sub);
  } catch (e) { /* egal */ }
}
// Beim Abmelden: Gerät von diesem Konto lösen
async function unlinkPush() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    const sub = await (await swReady()).pushManager.getSubscription();
    if (sub) await sb.rpc('remove_push_subscription', { p_endpoint: sub.endpoint });
  } catch (e) { /* egal */ }
}
function installSheet() {
  openSheet(`
    <h2>Pinkytrip als App</h2>
    <ol class="steps">
      <li>Öffne Pinkytrip in <strong>Safari</strong>.</li>
      <li>Tippe unten auf <strong>Teilen</strong> (Quadrat mit Pfeil).</li>
      <li>Wähle <strong>„Zum Home-Bildschirm“</strong> und tippe auf Hinzufügen.</li>
      <li>Öffne Pinkytrip ab jetzt über das neue Symbol und melde dich einmal an.</li>
    </ol>
    <button class="btn primary block ok">Verstanden</button>`, (wrap) => { $('.ok', wrap).onclick = closeSheet; });
}
async function pushSheet(onChange) {
  const st = await pushState();
  const body = {
    install: `<p class="muted">Auf dem iPhone gibt es Mitteilungen nur, wenn Pinkytrip auf dem Home-Bildschirm liegt.</p><button class="btn primary block inst">So geht's</button>`,
    unsupported: `<p class="muted">Dieser Browser kann leider keine Mitteilungen anzeigen.</p>`,
    denied: `<p class="muted">Mitteilungen sind blockiert. Erlaube sie in den Einstellungen deines Geräts für Pinkytrip.</p>`,
    off: `<p class="muted">Du bekommst Bescheid bei neuen Zielen, Erinnerungen vor Fristen und wenn das Ergebnis feststeht.</p><button class="btn primary block on">Mitteilungen aktivieren</button>`,
    on: `<p class="muted">Mitteilungen sind an.</p><button class="btn secondary block off">Ausschalten</button>`
  }[st];
  openSheet(`<h2>Mitteilungen</h2>${body}<button class="btn ghost cancel">Schließen</button>`, (wrap) => {
    $('.cancel', wrap).onclick = closeSheet;
    const inst = $('.inst', wrap); if (inst) inst.onclick = installSheet;
    const on = $('.on', wrap);
    if (on) on.onclick = async () => {
      on.disabled = true;
      try { await enablePush(); closeSheet(); toast('Mitteilungen sind an'); if (onChange) onChange(); } catch (err) { on.disabled = false; toast(errorText(err)); }
    };
    const off = $('.off', wrap);
    if (off) off.onclick = async () => {
      try { await disablePush(); closeSheet(); toast('Mitteilungen sind aus'); if (onChange) onChange(); } catch (err) { toast(errorText(err)); }
    };
  });
}

function renderNewPassword() {
  render(`
    <div class="content" style="justify-content:center;gap:22px">
      <span class="wordmark" style="font-size:22px">pinkytrip</span>
      <h1>Neues Passwort</h1>
      <form class="np-form" style="display:flex;flex-direction:column;gap:16px" novalidate>
        <div class="field"><label for="np">Neues Passwort</label><input class="input" id="np" type="password" autocomplete="new-password" minlength="6" required></div>
        <button class="btn primary block" type="submit">Speichern</button>
      </form>
    </div>`);
  $('.np-form').onsubmit = async (e) => {
    e.preventDefault();
    const password = $('#np').value;
    if (password.length < 6) return toast('Mindestens 6 Zeichen.');
    const { error } = await sb.auth.updateUser({ password });
    if (error) return toast(errorText(error));
    toast('Passwort gespeichert');
    location.hash = '#/';
    route();
  };
}

function renderAuth(mode = 'login') {
  const reg = mode === 'register';
  render(`
    <div class="content" style="justify-content:center;gap:22px">
      <span class="wordmark" style="font-size:22px">pinkytrip</span>
      <h1>${reg ? 'Konto anlegen' : 'Willkommen zurück'}</h1>
      <form class="auth-form" style="display:flex;flex-direction:column;gap:16px" novalidate>
        ${reg ? `<div class="field"><label for="a-name">Dein Vorname</label><input class="input" id="a-name" autocomplete="given-name" required maxlength="30"></div>` : ''}
        <div class="field"><label for="a-mail">E-Mail</label><input class="input" id="a-mail" type="email" autocomplete="email" required></div>
        <div class="field"><label for="a-pass">Passwort</label><input class="input" id="a-pass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="6" required></div>
        <button class="btn primary block" type="submit">${reg ? 'Registrieren' : 'Anmelden'}</button>
      </form>
      ${reg ? '' : '<button class="btn ghost forgot" style="margin-top:-12px;font-size:15px;color:var(--muted)">Passwort vergessen?</button>'}
      <button class="btn ghost switch">${reg ? 'Ich habe schon ein Konto' : 'Neu hier? Konto anlegen'}</button>
    </div>`);
  $('.switch').onclick = () => renderAuth(reg ? 'login' : 'register');
  const fg = $('.forgot');
  if (fg) fg.onclick = () => openSheet(`
    <h2>Passwort vergessen</h2>
    <p class="muted">Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.</p>
    <div class="field"><label for="f-mail">E-Mail</label><input class="input" id="f-mail" type="email" autocomplete="email" value="${esc(($('#a-mail') || {}).value || '')}"></div>
    <button class="btn primary block send">Link schicken</button>
    <button class="btn ghost cancel">Abbrechen</button>`, (wrap) => {
    $('.cancel', wrap).onclick = closeSheet;
    $('.send', wrap).onclick = async (e) => {
      const email = $('#f-mail', wrap).value.trim();
      if (!email) return toast('Bitte gib deine E-Mail ein.');
      e.target.disabled = true;
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      e.target.disabled = false;
      if (error) return toast(errorText(error));
      closeSheet();
      toast('Link ist unterwegs. Schau in dein Postfach.');
    };
  });
  $('.auth-form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    const email = $('#a-mail').value.trim();
    const password = $('#a-pass').value;
    const name = reg ? $('#a-name').value.trim() : '';
    if (reg && !name) return toast('Bitte gib deinen Vornamen ein.');
    if (!email || password.length < 6) return toast('Bitte E-Mail und ein Passwort mit mindestens 6 Zeichen eingeben.');
    btn.disabled = true;
    try {
      if (reg) {
        const { data, error } = await sb.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) { toast('Bitte bestätige zuerst deine E-Mail.'); btn.disabled = false; return; }
        state.user = data.user;
        await sb.from('profiles').update({ display_name: name }).eq('id', data.user.id);
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        state.user = data.user;
      }
      await loadProfile();
      syncPush();
      const pending = load('pendingJoin');
      if (pending) { store('pendingJoin', null); location.hash = '#/j/' + pending; }
      route();
    } catch (err) {
      toast(errorText(err));
      btn.disabled = false;
    }
  };
}

async function renderHome() {
  const cached = state.cache.home;
  if (cached) drawHome(cached.trips, cached.feed);
  else render(`<div class="content"><span class="wordmark">pinkytrip</span><p class="muted">Lädt …</p></div>`, { tab: 'home' });
  let trips = [], feed = { todos: [], news: [] };
  try { trips = await myTrips(); feed = await loadFeed(trips); } catch (err) { if (!cached) toast(errorText(err)); else return; }
  if (!/^#?\/?(\?.*)?$/.test(location.hash)) return;
  const key = JSON.stringify([trips, feed.todos.map((x) => [x.t.id, x.title, x.due]), feed.news.map((x) => [x.title, x.at, x.unread])]);
  if (cached && cached.key === key) return;
  state.cache.home = { trips, feed, key };
  drawHome(trips, feed, !!cached);
}

function drawHome(trips, feed, keepScroll = false) {
  const name = state.profile.display_name;
  const todoRow = (x) => {
    const d = daysUntil(x.due);
    return `<a class="list-row" href="${x.href}"><span class="icon-tile">${feedIcon(x.kind)}</span>
      <span class="grow"><span class="title" style="font-size:15px">${esc(x.title)}</span><span class="sub">${esc(x.t.name)}</span></span>
      <span class="chip ${d <= 3 ? 'warn' : ''}" style="font-size:12px;padding:4px 9px">${d === 0 ? 'heute' : d === 1 ? 'noch 1 Tag' : 'noch ' + d + ' Tage'}</span></a>`;
  };
  render(`
    <div class="content">
      <div class="between">
        <div style="display:flex;flex-direction:column;gap:2px">
          <span class="wordmark" style="font-size:16px">pinkytrip</span>
          <h1>${name ? 'Hi ' + esc(name) : 'Übersicht'}</h1>
        </div>
        <a class="icon-btn" href="#/neu" aria-label="Neue Reise">${icon.plus}</a>
      </div>
      ${isIOS() && !isStandalone() && !load('hideInstall') ? `<div class="install-card"><span class="icon-tile"><img src="icons/icon-192.png" alt="" width="36" height="36" style="border-radius:10px"></span><span class="grow" style="display:flex;flex-direction:column;gap:2px;flex:1"><span style="font-size:15px;font-weight:600">Pinkytrip als App</span><span class="small muted">Für Mitteilungen auf den Home-Bildschirm legen</span></span><button class="text-link inst-how" style="font-size:14px">So geht's</button><button class="x-btn inst-x" aria-label="Ausblenden">×</button></div>` : ''}
      ${trips.length ? `
      <section style="display:flex;flex-direction:column;gap:8px">
        <h2 class="section-title">Für dich zu tun</h2>
        ${feed.todos.length ? `<div class="card list">${feed.todos.slice(0, 4).map(todoRow).join('')}</div>`
          : `<div class="row" style="padding:14px;border-radius:20px;background:var(--ok-soft);color:var(--ok)"><span class="icon-tile ok" style="background:var(--surface)">${icon.check.replace('width="30" height="30"', 'width="18" height="18"').replace('#D6245E', 'currentColor')}</span><span style="display:flex;flex-direction:column;gap:1px"><span style="font-size:15px;font-weight:600">Alles erledigt</span><span class="small">Wir melden uns, wenn es weitergeht.</span></span></div>`}
      </section>
      <section style="display:flex;flex-direction:column;gap:8px">
        <div class="between"><h2 class="section-title">Neuigkeiten</h2><a class="text-link" href="#/neuigkeiten" style="font-size:14px">Alle</a></div>
        ${feed.news.length ? `<div class="card list">${feed.news.slice(0, 3).map(newsRow).join('')}</div>` : '<div class="dashed" style="padding:14px;text-align:center"><span class="muted">Keine Neuigkeiten</span></div>'}
      </section>` : ''}
      <section style="display:flex;flex-direction:column;gap:8px">
        <div class="between"><h2 class="section-title">Deine Reisen</h2>${trips.length ? '<a class="text-link" href="#/reisen" style="font-size:14px">Alle</a>' : ''}</div>
        ${trips.length ? `<div class="trip-tiles">${trips.slice(0, 4).map((t) => `
          <a class="trip-tile" href="${tripHref(t)}">
            <span class="swatch" style="background:${tripBg(t)}"></span>
            <span class="body"><span class="title">${esc(t.name)}</span><span class="sub">${t.fixed_destination_id && t.fixed_start ? esc(t.fixedName) + ' · ' + countdownShort(t.fixed_start) : t.days + ' Tage · ' + t.members + ' ' + (t.members === 1 ? 'Person' : 'Personen')}</span></span>
          </a>`).join('')}</div>`
        : `<div class="dashed" style="display:flex;flex-direction:column;gap:12px;align-items:flex-start">
             <p class="muted">Noch keine Reise. Leg eine an oder tritt einer mit Code bei.</p>
             <div class="row"><a class="btn primary" href="#/neu" style="min-height:44px;font-size:15px">Neue Reise</a><button class="btn secondary join-code" style="min-height:44px;font-size:15px">Code eingeben</button></div>
           </div>`}
      </section>
    </div>`, { tab: 'home', keepScroll });
  const jc = $('.join-code');
  if (jc) jc.onclick = openCodeSheet;
  const ih = $('.inst-how'); if (ih) ih.onclick = installSheet;
  const ix = $('.inst-x'); if (ix) ix.onclick = () => { store('hideInstall', '1'); $('.install-card').remove(); };
}

async function renderTrips() {
  render(`<div class="content"><h1>Reisen</h1><p class="muted">Lädt …</p></div>`, { tab: 'reisen' });
  let trips = [];
  try { trips = await myTrips(); } catch (err) { toast(errorText(err)); }
  render(`
    <div class="content">
      <div class="between"><h1>Reisen</h1><a class="icon-btn" href="#/neu" aria-label="Neue Reise">${icon.plus}</a></div>
      ${trips.map((t) => `
        <a class="trip-card" href="${tripHref(t)}">
          <div class="between">
            <div class="row" style="gap:12px;min-width:0"><span class="trip-thumb" style="background:${tripBg(t)}"></span><div style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="name">${esc(t.name)}</span><span class="muted" style="font-size:14px">${t.days} Tage · ${t.members} ${t.members === 1 ? 'Person' : 'Personen'}</span></div></div>
            ${icon.chevron}
          </div>
          ${tripStatusChip(t) ? `<div class="row">${tripStatusChip(t)}</div>` : ''}
        </a>`).join('')}
      <div class="dashed row" style="align-items:flex-start;gap:14px">
        <span class="circle-icon sm">${icon.arrow}</span>
        <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start">
          <p class="muted" style="font-size:14px">Eingeladen worden? Öffne einfach den Link aus dem Chat oder gib den Code ein.</p>
          <button class="text-link join-code">Code eingeben</button>
        </div>
      </div>
    </div>`, { tab: 'reisen' });
  $('.join-code').onclick = openCodeSheet;
}

function openCodeSheet() {
  openSheet(`
    <h2>Mit Code beitreten</h2>
    <form class="code-form" style="display:flex;flex-direction:column;gap:14px">
      <label class="sr-only" for="code">Reise-Code</label>
      <input class="input code-input" id="code" maxlength="4" autocomplete="off" autocapitalize="characters" inputmode="text">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button type="button" class="btn secondary cancel">Abbrechen</button>
        <button type="submit" class="btn primary">Weiter</button>
      </div>
    </form>`, (wrap) => {
    $('#code', wrap).focus();
    $('.cancel', wrap).onclick = closeSheet;
    $('.code-form', wrap).onsubmit = (e) => {
      e.preventDefault();
      const c = $('#code', wrap).value.trim().toUpperCase();
      if (c.length < 4) return toast('Der Code hat 4 Zeichen.');
      closeSheet();
      location.hash = '#/j/' + c;
    };
  });
}

function renderNew() {
  const now = new Date();
  const k = now.getFullYear() * 12 + now.getMonth() + 1;
  const f = { name: '', days: 7, from: monthIso(Math.floor(k / 12), k % 12), to: monthIso(Math.floor((k + 5) / 12), (k + 5) % 12) };
  const draw = () => {
    render(`
      <div class="topbar"><a class="back" href="#/reisen">${icon.back}Zurück</a></div>
      <div class="content">
        <h1>Neue Reise</h1>
        <div class="field"><label for="n-name">Name der Reise</label><input class="input" id="n-name" maxlength="60" value="${esc(f.name)}"></div>
        <div class="field"><span class="label">Wie viele Tage?</span>
          <div class="stepper"><span class="days-text">${f.days} ${f.days === 1 ? 'Tag' : 'Tage'}</span>
            <div class="row" style="gap:6px"><button type="button" class="less" aria-label="Einen Tag weniger">${icon.minus}</button><button type="button" class="more" aria-label="Einen Tag mehr">${icon.plusDark}</button></div></div>
        </div>
        <div class="field"><span class="label">Reisezeitraum</span>
          <div class="picker-rows">
            <button type="button" class="picker-row pick-from">Frühestens<span class="picker-value">${monthLabel(f.from)}</span></button>
            <button type="button" class="picker-row pick-to">Spätestens<span class="picker-value">${monthLabel(f.to)}</span></button>
          </div>
        </div>
        <div style="flex:1"></div>
        <button class="btn primary block create">Weiter: Freunde einladen</button>
      </div>`);
    const nameInput = $('#n-name');
    nameInput.oninput = () => { f.name = nameInput.value; };
    $('.less').onclick = () => { f.days = Math.max(1, f.days - 1); $('.days-text').textContent = f.days + (f.days === 1 ? ' Tag' : ' Tage'); };
    $('.more').onclick = () => { f.days = Math.min(30, f.days + 1); $('.days-text').textContent = f.days + ' Tage'; };
    $('.pick-from').onclick = () => monthSheet({ title: 'Frühestens', value: f.from, onPick: (v) => { f.from = v; if (f.to < v) f.to = v; draw(); } });
    $('.pick-to').onclick = () => monthSheet({ title: 'Spätestens', value: f.to, min: f.from, onPick: (v) => { f.to = v; draw(); } });
    $('.create').onclick = async (e) => {
      const name = f.name.trim();
      if (!name) { nameInput.focus(); return toast('Gib der Reise einen Namen.'); }
      e.target.disabled = true;
      const { data, error } = await sb.rpc('create_trip', { p_name: name, p_days: f.days, p_earliest: f.from, p_latest: f.to });
      if (error) { e.target.disabled = false; return toast(errorText(error)); }
      location.hash = '#/reise/' + data + '/einladen';
    };
  };
  draw();
}

async function renderInvite(id) {
  const trip = await tripWithMembers(id).catch((err) => { toast(errorText(err)); return null; });
  if (!trip) return renderNotFound();
  const link = inviteLink(trip.code);
  render(`
    <div class="topbar"><a class="back" href="#/reise/${trip.id}">${icon.back}${esc(trip.name)}</a></div>
    <div class="content">
      <div style="display:flex;flex-direction:column;gap:8px">
        <h1>Hol deine Leute dazu</h1>
        <p class="muted" style="font-size:16px">Schick den Link in eure Gruppe.</p>
      </div>
      <div class="card" style="padding:20px;display:flex;flex-direction:column;gap:12px;border-radius:24px">
        <span class="section-title">Einladungslink</span>
        <span style="font-size:15px;font-weight:600;word-break:break-all">${esc(link)}</span>
        <span class="muted" style="font-size:14px">oder Code <b style="color:var(--text);letter-spacing:0.1em">${esc(trip.code)}</b> unter Reisen eingeben</span>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button class="btn secondary copy" style="min-height:48px;font-size:15px">${icon.copy}Kopieren</button>
          <button class="btn primary share" style="min-height:48px;font-size:15px">${icon.share}Teilen</button>
        </div>
      </div>
      <section style="display:flex;flex-direction:column;gap:8px">
        <h2 class="section-title">Schon dabei · ${trip.members.length}</h2>
        <div class="card list">${trip.members.map((m) => memberRow(m, trip)).join('')}</div>
      </section>
      <div style="flex:1"></div>
      <a class="btn secondary block" href="#/reise/${trip.id}">Zur Reise</a>
    </div>`);
  $('.copy').onclick = async () => {
    try { await navigator.clipboard.writeText(link); toast('Link kopiert'); } catch (e) { toast('Kopieren ging nicht – halte den Link gedrückt.'); }
  };
  $('.share').onclick = async () => {
    const text = `Plan mit uns „${trip.name}“ bei Pinkytrip`;
    if (navigator.share) { try { await navigator.share({ title: 'Pinkytrip', text, url: link }); } catch (e) { /* abgebrochen */ } }
    else { try { await navigator.clipboard.writeText(link); toast('Link kopiert'); } catch (e) { toast('Teilen ging nicht.'); } }
  };
}

function memberRow(m, trip) {
  const me = m.user_id === state.user.id;
  return `<div class="list-row">
    ${avatarHtml(m.user_id, m.name, m.avatar_url, { me })}
    <span class="grow"><span class="title" style="font-weight:500;font-size:15px">${me ? 'Du' : esc(m.name)}</span></span>
    ${m.user_id === trip.owner_id ? '<span class="badge-org">Organisator</span>' : ''}
  </div>`;
}

async function renderJoin(code) {
  code = code.toUpperCase();
  if (!state.user) { store('pendingJoin', code); return renderAuth('register'); }
  render(`<div class="content"><p class="muted">Lädt …</p></div>`);
  const { data, error } = await sb.rpc('trip_preview', { p_code: code });
  const t = data && data[0];
  if (error || !t) {
    return render(`<div class="content center-state"><span class="circle-icon">${icon.pin}</span><h2>Code nicht gefunden</h2><p class="muted">Prüf den Link oder frag nach dem richtigen Code.</p><a class="btn secondary" href="#/reisen">Zu deinen Reisen</a></div>`);
  }
  render(`
    <div class="content">
      <span class="wordmark">pinkytrip</span>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:24px">
        <span class="muted" style="font-size:14px;font-weight:500">Du bist eingeladen</span>
        <h1>${esc(t.name)}</h1>
        <p class="muted" style="font-size:16px">${t.members} ${t.members === 1 ? 'Person plant' : 'Personen planen'} gerade, wohin und wann es geht.</p>
      </div>
      <div style="flex:1"></div>
      <button class="btn primary block join">Mitmachen</button>
      <a class="btn ghost" href="#/">Nicht jetzt</a>
    </div>`);
  $('.join').onclick = async (e) => {
    e.target.disabled = true;
    const { data: tripId, error: err } = await sb.rpc('join_trip', { p_code: code });
    if (err) { e.target.disabled = false; return toast(errorText(err)); }
    toast('Willkommen in „' + t.name + '“');
    location.hash = '#/reise/' + tripId;
  };
}

async function renderSettings(id) {
  const trip = await tripWithMembers(id).catch((err) => { toast(errorText(err)); return null; });
  if (!trip) return renderNotFound();
  const isOwner = trip.owner_id === state.user.id;
  render(`
    <div class="topbar">
      <a class="back" href="#/reise/${trip.id}">${icon.back}${esc(trip.name)}</a>
      <a class="square-btn" href="#/reise/${trip.id}/einladen" aria-label="Freunde einladen" style="background:none;color:var(--text)">${icon.invite}</a>
    </div>
    <div class="content">
      <div style="display:flex;flex-direction:column;gap:4px">
        <h1 style="font-size:30px">Reise-Einstellungen</h1>
        <span class="muted">${trip.days} Tage · ${monthLabel(trip.earliest_month)} bis ${monthLabel(trip.latest_month)} · Code ${esc(trip.code)}</span>
      </div>
      ${isOwner ? ownerSection(trip) : `<p class="muted">Organisator: ${esc((trip.members.find((m) => m.user_id === trip.owner_id) || {}).name || '–')}. Nur der Organisator kann Reise-Details ändern.</p>`}
      <a class="card list-row" href="#/reise/${trip.id}/ziele-liste" style="border-radius:16px;min-height:56px"><span class="grow"><span class="title">${isOwner ? 'Ziele verwalten' : 'Alle Ziele ansehen'}</span></span>${icon.chevron}</a>
      <section style="display:flex;flex-direction:column;gap:8px">
        <h2 class="section-title">Mitreisende · ${trip.members.length}</h2>
        <div class="card list">${trip.members.map((m) => {
          const canManage = isOwner && m.user_id !== state.user.id;
          return canManage ? `<button class="list-row manage" data-user="${m.user_id}" data-name="${esc(m.name)}">${memberRow(m, trip).replace(/^<div class="list-row">|<\/div>$/g, '')}</button>` : memberRow(m, trip);
        }).join('')}</div>
      </section>
      <button class="btn danger-text leave">Reise verlassen</button>
    </div>`, { tab: 'reisen' });

  if (isOwner) bindOwnerSection(trip);
  document.querySelectorAll('.manage').forEach((b) => {
    b.onclick = () => openSheet(`
      <h2>${esc(b.dataset.name)}</h2>
      <button class="btn primary block make-owner">Zum Organisator machen</button>
      <button class="btn secondary block remove" style="color:var(--danger)">Aus der Reise entfernen</button>
      <button class="btn ghost cancel">Abbrechen</button>`, (wrap) => {
      $('.cancel', wrap).onclick = closeSheet;
      $('.make-owner', wrap).onclick = async () => {
        const { error } = await sb.rpc('transfer_owner', { p_trip: trip.id, p_user: b.dataset.user });
        closeSheet();
        if (error) return toast(errorText(error));
        toast(b.dataset.name + ' ist jetzt Organisator');
        renderSettings(trip.id);
      };
      $('.remove', wrap).onclick = async () => {
        const { error } = await sb.from('trip_members').delete().eq('trip_id', trip.id).eq('user_id', b.dataset.user);
        closeSheet();
        if (error) return toast(errorText(error));
        renderSettings(trip.id);
      };
    });
  });

  $('.leave').onclick = () => {
    const others = trip.members.filter((m) => m.user_id !== state.user.id);
    const next = others[0];
    openSheet(`
      <h2>Reise verlassen?</h2>
      <p class="muted">${isOwner && next ? esc(next.name) + ' wird dann automatisch Organisator, weil ' + esc(next.name) + ' am längsten dabei ist.' : !next ? 'Du bist die letzte Person – die Reise wird dann gelöscht.' : 'Deine Einträge in dieser Reise werden entfernt.'}</p>
      <button class="btn block confirm" style="background:var(--danger);color:#fff">Verlassen</button>
      <button class="btn ghost cancel">Abbrechen</button>`, (wrap) => {
      $('.cancel', wrap).onclick = closeSheet;
      $('.confirm', wrap).onclick = async () => {
        const { error } = await sb.from('trip_members').delete().eq('trip_id', trip.id).eq('user_id', state.user.id);
        closeSheet();
        if (error) return toast(errorText(error));
        location.hash = '#/reisen';
      };
    });
  };
}

// ---------------------------------------------------------------------
// Reise: Rahmen, Ziele (Vorschlagen + Swipen), Ziele-Liste, Platzhalter
// ---------------------------------------------------------------------

const DEST_COLS = 'id, trip_id, name, country, reason, travel_type, price, labels, created_at';
const TYPES = ['Stadt', 'Strand', 'Berge', 'Natur', 'Kultur'];
const LABEL_SUGGESTIONS = ['Essen', 'Nachtleben', 'Wandern', 'Surfen', 'Roadtrip', 'Entspannen'];
const SHAPES = {
  berg: ['M0 210 L70 120 L120 175 L190 90 L260 170 L300 135 L350 180 L350 290 L0 290 Z', 'M0 250 L90 190 L160 235 L240 200 L350 245 L350 290 L0 290 Z'],
  meer: ['M0 200 C60 185 120 215 180 200 C240 185 300 210 350 198 L350 290 L0 290 Z', 'M0 240 C70 228 140 255 210 240 C270 228 320 248 350 242 L350 290 L0 290 Z'],
  stadt: ['M0 290 L0 190 L30 190 L30 150 L60 150 L60 175 L95 175 L95 120 L120 120 L120 165 L160 165 L160 140 L195 140 L195 185 L230 185 L230 130 L260 130 L260 170 L300 170 L300 150 L330 150 L330 195 L350 195 L350 290 Z', 'M0 260 C80 245 160 270 240 255 C290 247 330 258 350 255 L350 290 L0 290 Z'],
  huegel: ['M0 200 C80 150 150 210 230 170 C290 140 330 175 350 165 L350 290 L0 290 Z', 'M0 245 C90 210 170 260 260 225 C300 212 335 230 350 228 L350 290 L0 290 Z']
};
const ART = {
  Stadt: ['stadt', '#F6C98B', '#FFF1D6', '#E07A5F', '#3D5A80'],
  Strand: ['meer', '#FFD9A8', '#FF8A5B', '#2E9CCA', '#1C6E9A'],
  Berge: ['berg', '#BFD9EA', '#FFF6DC', '#8C9AA8', '#4E6E58'],
  Natur: ['huegel', '#CDEBD8', '#FFD166', '#3BA99C', '#1F7A6E'],
  Kultur: ['huegel', '#F4D3D8', '#E5484D', '#8FA98A', '#3F5E4A'],
  _: ['huegel', '#F9DCE5', '#FFF1D6', '#E9A3B9', '#B4466E']
};
const TILE_COLORS = ['#F6C98B', '#BFD9EA', '#CDEBD8', '#F4D3D8', '#FFD9A8', '#D7E6E3'];
const safeUrl = (u) => String(u || '').replace(/[^\w\-.:/?=&%]/g, '');
const tripBg = (t) => (t.cover_url ? `center / cover no-repeat url(${safeUrl(t.cover_url)})` : (t.color || TILE_COLORS[hashNum(t.id) % TILE_COLORS.length]));
function avatarHtml(id, name, url, { me = false, size = 36, du = true } = {}) {
  const box = `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.36)}px;`;
  if (url) return `<span class="avatar" style="${box}"><img src="${safeUrl(url)}" alt=""></span>`;
  return `<span class="avatar ${me ? 'me' : ''}" style="${box}${me ? '' : 'background:' + colorFor(id)}">${me && du ? 'Du' : esc(initials(name))}</span>`;
}
const pickImage = () => new Promise((res) => {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => res(inp.files[0] || null);
  inp.click();
});
async function uploadImage(path, file, max) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
  const { error } = await sb.storage.from('media').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
  if (error) throw error;
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
}
const tripHref = (t) => `#/reise/${t.id}${t.fixed_destination_id && t.fixed_start ? '/ergebnis' : ''}`;
const countdownShort = (iso) => { const d = daysUntil(iso); return d > 1 ? 'in ' + d + ' Tagen' : d === 1 ? 'morgen' : d === 0 ? 'heute' : 'war am ' + shortDay(iso); };
const hashNum = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

Object.assign(icon, {
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  x: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  info: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="0.6" fill="currentColor"/></svg>',
  heart: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.5s-7.5-4.4-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.7-7.5 10.1-7.5 10.1z"/></svg>',
  plusPink: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D6245E" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#D6245E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
});

function tripHeader(trip, active) {
  const tabs = [['ziele', '', 'Ziele'], ['kalender', '/kalender', 'Kalender'], ['ergebnis', '/ergebnis', 'Ergebnis']];
  return `<div class="trip-head">
      <div class="side"><a class="back" href="#/reisen">${icon.back}Reisen</a></div>
      <span class="title">${esc(trip.name)}</span>
      <div class="side right"><a class="square-btn" href="#/reise/${trip.id}/einstellungen" aria-label="Reise-Einstellungen" style="background:none;color:var(--text)">${icon.gear}</a></div>
    </div>
    <nav class="seg" aria-label="Reise-Bereiche">${tabs.map(([k, p, l]) =>
      `<a href="#/reise/${trip.id}${p}" class="${k === active ? 'on' : ''}"${k === active ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
}

function deadlineText(iso) {
  if (!iso) return '';
  const d = daysUntil(iso);
  return dayLabel(iso) + ' · ' + (d > 1 ? 'noch ' + d + ' Tage' : d === 1 ? 'noch 1 Tag' : d === 0 ? 'heute' : 'Frist vorbei');
}

function cardArt(d) {
  const [shape, sky, sun, far, near] = ART[d.travel_type] || ART._;
  const sunX = 60 + (hashNum(d.id) % 230);
  return `<svg class="art" viewBox="0 0 350 290" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="350" height="290" fill="${sky}"/><circle cx="${sunX}" cy="92" r="38" fill="${sun}"/><path d="${SHAPES[shape][0]}" fill="${far}"/><path d="${SHAPES[shape][1]}" fill="${near}"/></svg>`;
}
const priceHtml = (p) => p ? `<span aria-label="Preisstufe ${p} von 5"><span class="price-on">${'€'.repeat(p)}</span><span class="price-off">${'€'.repeat(5 - p)}</span></span>` : '';

function cardHtml(d, behind) {
  return `<div class="swipe-card${behind ? ' behind' : ''}" ${behind ? 'aria-hidden="true"' : ''} data-id="${d.id}">
    ${cardArt(d)}
    ${behind ? '' : '<span class="stamp yes">Dabei!</span><span class="stamp no">Nö</span>'}
    <div class="info">
      <div class="between" style="align-items:baseline"><span class="name">${esc(d.name)}</span>${priceHtml(d.price)}</div>
      ${d.country ? `<span class="muted" style="font-size:15px;margin-top:-4px">${esc(d.country)}</span>` : ''}
      <div class="chips" style="margin-top:4px">
        ${d.travel_type ? `<span class="tag">${esc(d.travel_type)}</span>` : ''}
        ${(d.labels || []).map((l) => `<span class="tag outline">${esc(l)}</span>`).join('')}
      </div>
    </div>
  </div>`;
}

function infoSheet(d) {
  openSheet(`
    <div style="display:flex;flex-direction:column;gap:2px">
      <h2 style="font-size:28px">${esc(d.name)}</h2>
      ${d.country ? `<span class="muted">${esc(d.country)}</span>` : ''}
    </div>
    ${d.reason ? `<p style="font-size:16px;line-height:1.5">${esc(d.reason)}</p>` : ''}
    <div class="tiles">
      <div class="tile"><span class="k">Reiseart</span><span class="v">${esc(d.travel_type || '–')}</span></div>
      <div class="tile"><span class="k">Preisniveau</span><span class="v">${d.price ? '€'.repeat(d.price) : '–'}</span></div>
    </div>
    ${(d.labels || []).length ? `<div class="chips">${d.labels.map((l) => `<span class="tag outline">${esc(l)}</span>`).join('')}</div>` : ''}
    <button class="btn secondary block close-s">Schließen</button>`, (wrap) => { $('.close-s', wrap).onclick = closeSheet; });
}

// Formular für neue oder bestehende Ziele
function destinationSheet({ title, initial = {}, onSave, onDelete }) {
  const f = { name: initial.name || '', country: initial.country || '', reason: initial.reason || '', travel_type: initial.travel_type || null, price: initial.price || null, labels: [...(initial.labels || [])] };
  const pool = [...new Set([...LABEL_SUGGESTIONS, ...f.labels])];
  const wrap = openSheet(`
    <h2>${esc(title)}</h2>
    <form class="dest-form" style="display:flex;flex-direction:column;gap:14px" novalidate>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <div class="field"><label for="d-name">Ziel</label><input class="input" id="d-name" maxlength="60" value="${esc(f.name)}" style="height:48px"></div>
        <div class="field"><label for="d-country">Land</label><input class="input" id="d-country" maxlength="40" value="${esc(f.country)}" style="height:48px"></div>
      </div>
      <div class="field"><label for="d-reason">Warum dahin? <span class="muted" style="font-weight:400">(optional)</span></label><textarea class="textarea" id="d-reason" rows="2" maxlength="300">${esc(f.reason)}</textarea></div>
      <div class="field"><span class="label">Reiseart</span><div class="chips types"></div></div>
      <div class="field"><span class="label">Labels <span class="muted" style="font-weight:400">(optional)</span></span><div class="chips labels"></div></div>
      <div class="field"><span class="label">Preisniveau</span><div class="price-pick"></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px">
        ${onDelete ? '<button type="button" class="btn secondary del" style="color:var(--danger)">Löschen</button>' : '<button type="button" class="btn secondary cancel">Abbrechen</button>'}
        <button type="submit" class="btn primary">${onDelete ? 'Speichern' : 'Vorschlagen'}</button>
      </div>
    </form>`, null);
  $('.sheet', wrap).classList.add('tall');
  const drawTypes = () => {
    $('.types', wrap).innerHTML = TYPES.map((t) => `<button type="button" class="chip-btn ${f.travel_type === t ? 'on' : ''}" data-t="${t}" aria-pressed="${f.travel_type === t}">${t}</button>`).join('');
  };
  const drawLabels = (editing) => {
    $('.labels', wrap).innerHTML = pool.map((l) => `<button type="button" class="chip-btn ${f.labels.includes(l) ? 'on' : ''}" data-l="${esc(l)}" aria-pressed="${f.labels.includes(l)}">${esc(l)}</button>`).join('')
      + (editing ? '<input class="chip-input" aria-label="Eigenes Label" maxlength="16">' : '<button type="button" class="chip-btn dashed-chip add-l">+ Eigenes</button>');
    if (editing) {
      const inp = $('.chip-input', wrap);
      inp.focus();
      const commit = () => {
        const v = inp.value.trim();
        if (v && !pool.includes(v)) pool.push(v);
        if (v && !f.labels.includes(v)) f.labels.push(v);
        drawLabels(false);
      };
      inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } if (e.key === 'Escape') drawLabels(false); };
      inp.onblur = commit;
    }
  };
  const drawPrice = () => {
    $('.price-pick', wrap).innerHTML = [1, 2, 3, 4, 5].map((n) => `<button type="button" class="${f.price && f.price >= n ? 'on' : ''}" data-p="${n}" aria-label="Preisstufe ${n} von 5" aria-pressed="${f.price === n}">€</button>`).join('');
  };
  drawTypes(); drawLabels(false); drawPrice();
  $('.types', wrap).onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; f.travel_type = f.travel_type === b.dataset.t ? null : b.dataset.t; drawTypes(); };
  $('.labels', wrap).onclick = (e) => {
    if (e.target.closest('.add-l')) return drawLabels(true);
    const b = e.target.closest('[data-l]'); if (!b) return;
    const l = b.dataset.l;
    f.labels = f.labels.includes(l) ? f.labels.filter((x) => x !== l) : [...f.labels, l];
    drawLabels(false);
  };
  $('.price-pick', wrap).onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; const n = Number(b.dataset.p); f.price = f.price === n ? null : n; drawPrice(); };
  const cancel = $('.cancel', wrap); if (cancel) cancel.onclick = closeSheet;
  const del = $('.del', wrap); if (del) del.onclick = async () => { del.disabled = true; await onDelete(); };
  $('.dest-form', wrap).onsubmit = async (e) => {
    e.preventDefault();
    f.name = $('#d-name', wrap).value.trim();
    f.country = $('#d-country', wrap).value.trim();
    f.reason = $('#d-reason', wrap).value.trim();
    if (!f.name) { $('#d-name', wrap).focus(); return toast('Wie heißt das Ziel?'); }
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    const ok = await onSave({ ...f });
    if (!ok) btn.disabled = false;
  };
}

async function loadZieleData(id) {
  const trip = await tripWithMembers(id);
  if (!trip) return null;
  const [d, s, m, p] = await Promise.all([
    sb.from('destinations').select(DEST_COLS).eq('trip_id', id).order('created_at'),
    sb.from('swipes').select('destination_id').eq('trip_id', id).eq('user_id', state.user.id),
    sb.from('my_destination_ids').select('id').eq('trip_id', id),
    sb.rpc('trip_progress', { p_trip: id })
  ]);
  for (const r of [d, s, m, p]) if (r.error) throw r.error;
  return {
    trip,
    dests: d.data || [],
    swiped: new Set((s.data || []).map((x) => x.destination_id)),
    mine: new Set((m.data || []).map((x) => x.id)),
    progress: p.data || []
  };
}

function statusSheet(trip, doneMap, stepName) {
  const rows = trip.members.map((m) => ({ ...m, done: !!doneMap[m.user_id], me: m.user_id === state.user.id }));
  const open = rows.filter((r) => !r.done && !r.me);
  const isOwner = trip.owner_id === state.user.id;
  openSheet(`
    <h2>Wer ist fertig?</h2>
    <div class="card list">${rows.map((r) => `<div class="list-row">
      ${avatarHtml(r.user_id, r.name, r.avatar_url, { me: r.me })}
      <span class="grow"><span class="title" style="font-weight:500;font-size:15px">${r.me ? 'Du' : esc(r.name)}</span></span>
      <span class="status-pill ${r.done ? 'done' : 'open'}">${r.done ? 'Fertig' : 'Offen'}</span></div>`).join('')}</div>
    ${isOwner && open.length ? `<button class="btn primary block remind">${open.length === 1 ? esc(open[0].name) + ' erinnern' : 'Offene erinnern (' + open.length + ')'}</button>` : ''}
    <button class="btn ghost close-s">Schließen</button>`, (wrap) => {
    $('.close-s', wrap).onclick = closeSheet;
    const r = $('.remind', wrap);
    if (r) r.onclick = async () => {
      const step = /Kalender/.test(stepName) ? 'kalender' : /swipen/.test(stepName) ? 'ziele' : 'abstimmung';
      r.disabled = true;
      const { data: n, error } = await sb.rpc('remind_members', { p_trip: trip.id, p_step: step });
      r.disabled = false;
      if (error && /erinnert/i.test(error.message)) return toast(error.message);
      if (!error && n >= open.length) { closeSheet(); return toast(n === 1 ? 'Erinnerung verschickt' : 'Erinnerungen verschickt'); }
      if (!error && n > 0) toast(`${n} von ${open.length} per Mitteilung erinnert – den Rest per Chat`);
      const text = `${open.map((o) => o.name).join(', ')}: bei „${trip.name}“ fehlt noch dein Teil (${stepName}). Frist: ${deadlineText(trip.deadline_ziele)}`;
      const url = `${location.origin}${location.pathname}#/reise/${trip.id}`;
      if (navigator.share) { try { await navigator.share({ title: 'Pinkytrip', text, url }); } catch (e) { /* abgebrochen */ } }
      else { try { await navigator.clipboard.writeText(text + ' ' + url); toast('Erinnerung kopiert – füg sie im Chat ein'); } catch (e) { toast(text); } }
    };
  });
}

async function renderZiele(id) {
  render(`<div class="content"><p class="muted">Lädt …</p></div>`, { tab: 'reisen' });
  let data;
  try { data = await loadZieleData(id); } catch (err) { toast(errorText(err)); return renderNotFound(); }
  if (!data) return renderNotFound();
  const { trip } = data;
  markSeen(id);
  const st = {
    deck: data.dests.filter((d) => !data.mine.has(d.id) && !data.swiped.has(d.id)),
    total: data.dests.length,
    others: data.dests.filter((d) => !data.mine.has(d.id)).length,
    done: Object.fromEntries(data.progress.map((p) => [p.user_id, p.ziele_done])),
    busy: false
  };

  render(`<div style="display:flex;flex-direction:column;flex:1;padding-bottom:calc(72px + var(--safe-bottom))">
      ${tripHeader(trip, 'ziele')}
      <div class="deadline"><span class="text dl"></span><button class="pill-btn add">${icon.plusPink}Ziel</button></div>
      <div class="deck" aria-live="polite"></div>
      <div class="actions"></div>
    </div>`, { tab: 'reisen' });

  const drawDeadline = () => {
    const n = trip.members.filter((m) => st.done[m.user_id]).length;
    const all = n === trip.members.length;
    const el = $('.dl');
    el.className = 'text dl' + (all ? ' ok' : '');
    el.innerHTML = `${icon.clock}<span>${esc(deadlineText(trip.deadline_ziele))} · </span><button class="status">${n} von ${trip.members.length}</button>`;
    $('.status', el).onclick = () => statusSheet(trip, st.done, 'Ziele swipen');
  };

  const openAdd = () => destinationSheet({
    title: 'Ziel vorschlagen',
    onSave: async (f) => {
      const { error } = await sb.from('destinations').insert({ trip_id: trip.id, name: f.name, country: f.country, reason: f.reason, travel_type: f.travel_type, price: f.price, labels: f.labels });
      if (error) { toast(errorText(error)); return false; }
      closeSheet();
      st.total += 1;
      toast(f.name + ' ist jetzt im Stapel der anderen');
      drawDeck();
      return true;
    }
  });

  const drawDeck = () => {
    const deck = $('.deck');
    const actions = $('.actions');
    if (!st.deck.length) {
      actions.innerHTML = '';
      let html;
      if (st.total === 0) {
        html = `<span class="circle-icon">${icon.pin}</span><h2>Noch keine Ziele</h2><p class="muted">Schlag das erste Ziel vor. Die anderen swipen es dann.</p><button class="btn primary block add2">Erstes Ziel vorschlagen</button>`;
      } else if (st.others === 0) {
        html = `<span class="circle-icon">${icon.pin}</span><h2>Dein Vorschlag ist drin</h2><p class="muted">Sobald die anderen etwas vorschlagen, kannst du hier swipen.</p><button class="btn primary block add2">Noch ein Ziel vorschlagen</button>`;
      } else {
        html = `<span class="circle-icon">${icon.check}</span><h2>Alle Ziele bewertet</h2><p class="muted">Kommen neue Vorschläge dazu, swipst du nur die neuen.</p>
          <button class="btn secondary block add2">Eigenes Ziel vorschlagen</button>
          <a class="btn primary block" href="#/reise/${trip.id}/kalender">Weiter zum Kalender</a>`;
      }
      deck.innerHTML = `<div class="empty-card">${html}</div>`;
      $('.add2', deck).onclick = openAdd;
      return;
    }
    deck.innerHTML = (st.deck[1] ? cardHtml(st.deck[1], true) : '') + cardHtml(st.deck[0], false);
    actions.innerHTML = `
      <button class="round-btn no-btn" aria-label="Nö">${icon.x}</button>
      <button class="round-btn small info-btn" aria-label="Infos zum Ziel">${icon.info}</button>
      <button class="round-btn yes yes-btn" aria-label="Dabei">${icon.heart}</button>`;
    $('.no-btn').onclick = () => decide(false);
    $('.yes-btn').onclick = () => decide(true);
    $('.info-btn').onclick = () => infoSheet(st.deck[0]);
    attachDrag(deck.querySelector('.swipe-card:not(.behind)'));
  };

  const decide = async (liked, fromDrag) => {
    if (st.busy || !st.deck.length) return;
    st.busy = true;
    const d = st.deck[0];
    const card = $('.deck .swipe-card:not(.behind)');
    const behind = $('.deck .swipe-card.behind');
    if (card) {
      card.style.transition = 'transform 240ms ease-out';
      card.style.transform = `translate(${liked ? 520 : -520}px, ${fromDrag ? fromDrag.dy : 0}px) rotate(${liked ? 24 : -24}deg)`;
    }
    if (behind) behind.style.transform = 'none';
    const req = sb.from('swipes').upsert({ destination_id: d.id, trip_id: trip.id, user_id: state.user.id, liked });
    await new Promise((r) => setTimeout(r, 240));
    const { error } = await req;
    st.busy = false;
    if (error) { toast(errorText(error)); drawDeck(); return; }
    st.deck.shift();
    if (!st.deck.length) { st.done[state.user.id] = true; drawDeadline(); }
    drawDeck();
  };

  const attachDrag = (card) => {
    if (!card) return;
    const yes = $('.stamp.yes', card), no = $('.stamp.no', card);
    const behind = $('.deck .swipe-card.behind');
    let sx = 0, sy = 0, dx = 0, dy = 0, drag = false;
    card.onpointerdown = (e) => { if (st.busy) return; drag = true; sx = e.clientX; sy = e.clientY; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; };
    card.onpointermove = (e) => {
      if (!drag) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      card.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 16}deg)`;
      yes.style.opacity = Math.max(0, Math.min(1, dx / 100));
      no.style.opacity = Math.max(0, Math.min(1, -dx / 100));
      if (behind) { const p = Math.min(Math.abs(dx) / 120, 1); behind.style.transition = 'none'; behind.style.transform = `translateY(${16 - 16 * p}px) scale(${0.94 + 0.06 * p})`; }
    };
    const end = () => {
      if (!drag) return;
      drag = false;
      if (dx > 110) return decide(true, { dy });
      if (dx < -110) return decide(false, { dy });
      card.style.transition = 'transform 200ms ease';
      card.style.transform = '';
      yes.style.opacity = 0; no.style.opacity = 0;
      if (behind) { behind.style.transition = 'transform 200ms ease'; behind.style.transform = ''; }
      dx = 0; dy = 0;
    };
    card.onpointerup = end;
    card.onpointercancel = end;
  };

  $('.add').onclick = openAdd;
  drawDeadline();
  drawDeck();
}

async function renderZieleListe(id) {
  render(`<div class="content"><p class="muted">Lädt …</p></div>`, { tab: 'reisen' });
  let data;
  try { data = await loadZieleData(id); } catch (err) { toast(errorText(err)); return renderNotFound(); }
  if (!data) return renderNotFound();
  const { trip, dests, mine } = data;
  const isOwner = trip.owner_id === state.user.id;
  render(`
    <div class="topbar"><a class="back" href="#/reise/${trip.id}/einstellungen">${icon.back}Einstellungen</a></div>
    <div class="content">
      <h1 style="font-size:30px">${isOwner ? 'Ziele verwalten' : 'Alle Ziele'}</h1>
      ${dests.length ? `<div class="card list">${dests.map((d) => `
        <button class="list-row dest" data-id="${d.id}">
          <span class="avatar" style="border-radius:10px;background:${(ART[d.travel_type] || ART._)[1]}"></span>
          <span class="grow"><span class="title">${esc(d.name)}</span>
            <span class="sub">${esc([mine.has(d.id) ? 'Dein Vorschlag' : '', d.country, d.travel_type, d.price ? '€'.repeat(d.price) : ''].filter(Boolean).join(' · '))}</span></span>
          ${icon.chevron}
        </button>`).join('')}</div>` : '<p class="muted">Noch keine Ziele vorgeschlagen.</p>'}
    </div>`, { tab: 'reisen' });
  document.querySelectorAll('.dest').forEach((b) => {
    b.onclick = () => {
      const d = dests.find((x) => x.id === b.dataset.id);
      if (!isOwner && !mine.has(d.id)) return infoSheet(d);
      destinationSheet({
        title: 'Ziel bearbeiten',
        initial: d,
        onSave: async (f) => {
          const { error } = await sb.from('destinations').update({ name: f.name, country: f.country, reason: f.reason, travel_type: f.travel_type, price: f.price, labels: f.labels }).eq('id', d.id);
          if (error) { toast(errorText(error)); return false; }
          closeSheet(); toast('Gespeichert'); renderZieleListe(id); return true;
        },
        onDelete: async () => {
          const { error } = await sb.from('destinations').delete().eq('id', d.id);
          closeSheet();
          if (error) return toast(errorText(error));
          toast(d.name + ' gelöscht'); renderZieleListe(id);
        }
      });
    };
  });
}


// ---------------------------------------------------------------------
// Datum, Ferien & Feiertage, Tages-Auswahl
// ---------------------------------------------------------------------

const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoOf(d); };
const endOfMonth = (iso) => { const d = new Date(iso + 'T12:00:00'); return isoOf(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); };
const todayIso = () => isoOf(new Date());
const shortDay = (iso) => { const d = new Date(iso + 'T12:00:00'); return d.getDate() + '. ' + MONTHS[d.getMonth()]; };
function periodLabel(startIso, days) {
  const a = new Date(startIso + 'T12:00:00');
  const b = new Date(addDays(startIso, days - 1) + 'T12:00:00');
  const same = a.getMonth() === b.getMonth();
  return `${WD[a.getDay()]} ${a.getDate()}.${same ? '' : ' ' + MONTHS[a.getMonth()]} – ${WD[b.getDay()]} ${b.getDate()}. ${MONTHS[b.getMonth()]}`;
}

const holidayCache = {};
async function loadHolidays(from, to) {
  const sub = 'DE-' + ((state.profile && state.profile.bundesland) || 'HE');
  const key = sub + from + to;
  if (holidayCache[key]) return holidayCache[key];
  try { const saved = JSON.parse(load('hol:' + key) || 'null'); if (saved && Date.now() - saved.t < 30 * 86400000) return (holidayCache[key] = saved.map); } catch (e) { /* neu laden */ }
  const q = `countryIsoCode=DE&subdivisionCode=${sub}&languageIsoCode=DE&validFrom=${from}&validTo=${to}`;
  const map = {};
  try {
    const get = (path) => fetch('https://openholidaysapi.org/' + path + '?' + q, { headers: { accept: 'application/json' } }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    const [pub, school] = await Promise.all([get('PublicHolidays'), get('SchoolHolidays')]);
    const add = (list, kind) => (list || []).forEach((h) => {
      const name = (h.name && h.name[0] && h.name[0].text) || (kind === 'ferien' ? 'Schulferien' : 'Feiertag');
      for (let d = h.startDate; d <= h.endDate; d = addDays(d, 1)) {
        if (!map[d] || kind === 'feiertag') map[d] = { kind, name };
      }
    });
    add(school, 'ferien');
    add(pub, 'feiertag');
    if (Object.keys(map).length) store('hol:' + key, JSON.stringify({ t: Date.now(), map }));
  } catch (e) { /* ohne Ferien weiter */ }
  holidayCache[key] = map;
  return map;
}

function monthBlocks(fromIso, toIso) {
  const out = [];
  let d = new Date(fromIso.slice(0, 7) + '-01T12:00:00');
  const end = new Date(toIso.slice(0, 7) + '-01T12:00:00');
  while (d <= end) {
    const y = d.getFullYear(), m = d.getMonth();
    const len = new Date(y, m + 1, 0).getDate();
    const blanks = (new Date(y, m, 1).getDay() + 6) % 7;
    const days = [];
    for (let i = 1; i <= len; i++) days.push(isoOf(new Date(y, m, i, 12)));
    out.push({ title: MONTHS_LONG[m] + ' ' + y, blanks, days });
    d = new Date(y, m + 1, 1, 12);
  }
  return out;
}
const WD_HEAD = '<div class="wd"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div>';

function dayPickerSheet({ title, value, min, max, onPick }) {
  let page = (value || min || todayIso()).slice(0, 7) + '-01';
  const draw = (wrap) => {
    const blk = monthBlocks(page, page)[0];
    $('.dp-title', wrap).textContent = blk.title;
    $('.day-grid', wrap).innerHTML = '<span></span>'.repeat(blk.blanks) + blk.days.map((d) => {
      const off = (min && d < min) || (max && d > max);
      return `<button type="button" data-d="${d}" class="${d === value ? 'on' : ''}" ${off ? 'disabled' : ''} aria-label="${dayLabel(d)}">${Number(d.slice(8))}</button>`;
    }).join('');
  };
  openSheet(`
    <h2 style="text-align:center;font-size:20px">${esc(title)}</h2>
    <div class="between">
      <button type="button" class="square-btn dp-prev" aria-label="Vorheriger Monat" style="background:none">${icon.back}</button>
      <span class="dp-title" style="font-family:var(--display);font-size:22px;font-weight:700"></span>
      <button type="button" class="square-btn dp-next" aria-label="Nächster Monat" style="background:none;transform:scaleX(-1)">${icon.back}</button>
    </div>
    ${WD_HEAD}
    <div class="days day-grid"></div>`, (wrap) => {
    draw(wrap);
    const shift = (n) => { const d = new Date(page + 'T12:00:00'); page = isoOf(new Date(d.getFullYear(), d.getMonth() + n, 1, 12)); draw(wrap); };
    $('.dp-prev', wrap).onclick = () => shift(-1);
    $('.dp-next', wrap).onclick = () => shift(1);
    $('.day-grid', wrap).onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b || b.disabled) return; closeSheet(); onPick(b.dataset.d); };
  });
}

function deadlineRow(iso, doneCount, total, { showStatus = true, right = '' } = {}) {
  const all = total > 0 && doneCount === total;
  return `<div class="deadline"><span class="text${all ? ' ok' : ''}">${icon.clock}<span>${esc(deadlineText(iso))}</span>${showStatus ? ` · <button class="status">${doneCount} von ${total}</button>` : ''}</span>${right}</div>`;
}
const pencil = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const markSeen = (tripId) => store('seen:' + tripId, String(Date.now()));

// ---------------------------------------------------------------------
// Kalender
// ---------------------------------------------------------------------

async function renderKalender(id) {
  render(`<div class="content"><p class="muted">Lädt …</p></div>`, { tab: 'reisen' });
  let trip, blocked, members;
  try {
    trip = await tripWithMembers(id);
    if (!trip) return renderNotFound();
    const [b, m] = await Promise.all([
      sb.from('blocked_days').select('user_id, day').eq('trip_id', id),
      sb.from('trip_members').select('user_id, cal_done').eq('trip_id', id)
    ]);
    if (b.error) throw b.error;
    if (m.error) throw m.error;
    blocked = b.data || []; members = m.data || [];
  } catch (err) { toast(errorText(err)); return renderNotFound(); }
  markSeen(id);
  const lastDay = endOfMonth(trip.latest_month);
  const holidays = await loadHolidays(trip.earliest_month, lastDay);
  const me = state.user.id;
  const st = {
    view: 'mine',
    mine: new Set(blocked.filter((x) => x.user_id === me).map((x) => x.day)),
    others: blocked.filter((x) => x.user_id !== me),
    done: Object.fromEntries(members.map((x) => [x.user_id, x.cal_done])),
    a: null, b: null, sel: null, busy: false
  };
  const months = monthBlocks(trip.earliest_month, lastDay);
  const today = todayIso();
  const names = Object.fromEntries(trip.members.map((m) => [m.user_id, m.name]));

  const blockedBy = (d) => {
    const set = new Set(st.others.filter((x) => x.day === d).map((x) => x.user_id));
    if (st.mine.has(d)) set.add(me);
    return set;
  };
  const range = () => (st.a ? [st.a < (st.b || st.a) ? st.a : (st.b || st.a), st.a < (st.b || st.a) ? (st.b || st.a) : st.a] : null);

  const draw = () => {
    const myDone = !!st.done[me];
    const allIn = trip.members.every((m) => st.done[m.user_id]);
    const doneCount = trip.members.filter((m) => st.done[m.user_id]).length;
    const r = range();
    const right = st.view === 'mine' && myDone ? `<button class="edit-btn" aria-label="Meine Tage bearbeiten">${pencil}</button>` : '';
    const dayHtml = (d) => {
      const h = holidays[d];
      const dot = `<span class="dot ${h ? h.kind : ''}"></span>`;
      let cls = 'day';
      if (d < today) cls += ' past';
      if (st.view === 'mine') {
        if (r && d >= r[0] && d <= r[1]) cls += ' sel';
        else if (st.mine.has(d)) cls += ' blocked';
      } else {
        const by = blockedBy(d);
        if (by.size) cls += ' blocked';
        else cls += allIn ? ' all' : ' some';
        if (st.sel === d) cls += ' focus';
      }
      return `<button class="${cls}" data-d="${d}" aria-label="${esc(dayLabel(d) + (h ? ', ' + h.name : ''))}">${Number(d.slice(8))}${dot}</button>`;
    };
    let bar = '';
    if (st.view === 'mine' && r) {
      const one = r[0] === r[1];
      const ex = one && holidays[r[0]] ? ' · ' + holidays[r[0]].name : '';
      bar = `<div class="bottom-bar">
        <div class="between"><span style="font-size:15px;font-weight:600">${one ? esc(dayLabel(r[0]) + ex) + (st.b ? '' : ' · Ende antippen') : esc(dayLabel(r[0]) + ' – ' + dayLabel(r[1]))}</span>
          <button class="edit-btn clear-sel" aria-label="Auswahl aufheben">${icon.x.replace('width="26" height="26"', 'width="18" height="18"')}</button></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <button class="btn block-btn" style="min-height:48px;font-size:15px;background:#2B2420;color:#fff">Kann nicht</button>
          <button class="btn secondary unblock-btn" style="min-height:48px;font-size:15px">Wieder freigeben</button>
        </div></div>`;
    } else if (st.view === 'mine' && !myDone) {
      bar = `<div class="bottom-bar"><span class="muted" style="font-size:14px;text-align:center">Tipp Start und Ende an, wenn du nicht kannst</span>
        <button class="btn primary block done-btn" style="min-height:48px;font-size:16px">Fertig</button></div>`;
    } else if (st.view === 'shared' && st.sel) {
      const by = blockedBy(st.sel);
      const h = holidays[st.sel];
      bar = `<div class="bottom-bar"><span style="font-size:15px;font-weight:600">${esc(dayLabel(st.sel) + (h ? ' · ' + h.name : ''))}</span>
        <div class="chips">${trip.members.map((m) => {
          const isMe = m.user_id === me;
          const no = by.has(m.user_id);
          const open = !st.done[m.user_id] && !no;
          const txt = isMe ? (no ? 'Du kannst nicht' : 'Du kannst') : esc(m.name) + (no ? ' kann nicht' : open ? ' noch offen' : ' kann');
          return `<span class="status-pill ${no ? '' : open ? 'open' : 'done'}" style="${no ? 'background:#2B2420;color:#fff' : ''}">${txt}</span>`;
        }).join('')}</div></div>`;
    }
    const hasBar = !!bar;
    $('.cal-body').innerHTML = `
      ${deadlineRow(trip.deadline_kalender, doneCount, trip.members.length, { showStatus: st.view === 'shared', right })}
      <div class="view-toggle" role="group" aria-label="Ansicht">
        <button class="v-mine ${st.view === 'mine' ? 'on' : ''}" aria-pressed="${st.view === 'mine'}">Mein Kalender</button>
        <button class="v-shared ${st.view === 'shared' ? 'on' : ''}" aria-pressed="${st.view === 'shared'}">Gemeinsam</button>
      </div>
      ${st.view === 'shared' ? `<div class="legend"><span><i style="background:var(--accent)"></i>Alle können</span><span><i style="background:#FBE4EB"></i>Noch offen</span><span><i style="background:#E2D8CD"></i>Passt nicht</span></div>` : ''}
      <div class="months">${months.map((mo) => `
        <section class="month"><h3>${mo.title}</h3>${WD_HEAD}
          <div class="days">${'<span></span>'.repeat(mo.blanks)}${mo.days.map(dayHtml).join('')}</div></section>`).join('')}</div>
      ${bar}`;
    const barEl = $('.cal-body .bottom-bar');
    $('.cal-body .months').style.paddingBottom = `calc(${(barEl ? barEl.offsetHeight : 0) + 96}px + var(--safe-bottom))`;
    bind();
  };

  const bind = () => {
    const root = $('.cal-body');
    $('.v-mine', root).onclick = () => { st.view = 'mine'; st.sel = null; draw(); };
    $('.v-shared', root).onclick = () => { st.view = 'shared'; st.a = st.b = null; draw(); };
    const status = $('.status', root);
    if (status) status.onclick = () => statusSheet({ ...trip, deadline_ziele: trip.deadline_kalender }, st.done, 'Kalender eintragen');
    const edit = $('.edit-btn:not(.clear-sel)', root);
    if (edit) edit.onclick = () => setDone(false);
    $('.months', root).onclick = (e) => {
      const b = e.target.closest('[data-d]');
      if (!b) return;
      const d = b.dataset.d;
      if (st.view === 'shared') { st.sel = st.sel === d ? null : d; return draw(); }
      if (st.done[me] || d < today) return;
      if (!st.a || st.b) { st.a = d; st.b = null; } else { st.b = d; }
      draw();
    };
    const clear = $('.clear-sel', root); if (clear) clear.onclick = () => { st.a = st.b = null; draw(); };
    const blk = $('.block-btn', root); if (blk) blk.onclick = () => applyRange(true);
    const unb = $('.unblock-btn', root); if (unb) unb.onclick = () => applyRange(false);
    const dn = $('.done-btn', root); if (dn) dn.onclick = () => setDone(true);
  };

  const applyRange = async (block) => {
    const r = range();
    if (!r || st.busy) return;
    st.busy = true;
    const days = [];
    for (let d = r[0]; d <= r[1]; d = addDays(d, 1)) if (d >= today) days.push(d);
    let error;
    if (block) ({ error } = await sb.from('blocked_days').upsert(days.map((day) => ({ trip_id: trip.id, user_id: me, day })), { ignoreDuplicates: true }));
    else ({ error } = await sb.from('blocked_days').delete().eq('trip_id', trip.id).eq('user_id', me).gte('day', r[0]).lte('day', r[1]));
    st.busy = false;
    if (error) return toast(errorText(error));
    days.forEach((d) => (block ? st.mine.add(d) : st.mine.delete(d)));
    st.a = st.b = null;
    draw();
  };

  const setDone = async (val) => {
    const { error } = await sb.from('trip_members').update({ cal_done: val, cal_done_at: val ? new Date().toISOString() : null }).eq('trip_id', trip.id).eq('user_id', me);
    if (error) return toast(errorText(error));
    st.done[me] = val;
    if (val) toast('Danke! Bis zur Frist kannst du noch ändern.');
    draw();
  };

  render(`<div style="display:flex;flex-direction:column;flex:1">${tripHeader(trip, 'kalender')}<div class="cal-body"></div></div>`, { tab: 'reisen' });
  draw();
}

// ---------------------------------------------------------------------
// Ergebnis
// ---------------------------------------------------------------------

async function renderErgebnis(id, tab = 'ziel') {
  render(`<div class="content"><p class="muted">Lädt …</p></div>`, { tab: 'reisen' });
  let trip, dests, stats, ranking, periods, votes, progress, results, details;
  try {
    [trip] = await Promise.all([tripWithMembers(id), sb.rpc('refresh_auto_periods', { p_trip: id })]);
    if (!trip) return renderNotFound();
    const [{ data: full }, d, s, r, p, v, pr, res, det] = await Promise.all([
      sb.from('trips').select('fixed_destination_id, fixed_start').eq('id', id).maybeSingle(),
      sb.from('destinations').select(DEST_COLS).eq('trip_id', id),
      sb.rpc('destination_stats', { p_trip: id }),
      sb.from('rankings').select('destination_ids').eq('trip_id', id).eq('user_id', state.user.id).maybeSingle(),
      sb.from('periods').select('id, start_date, is_auto').eq('trip_id', id).order('start_date'),
      sb.from('period_votes').select('period_id, vote').eq('trip_id', id).eq('user_id', state.user.id),
      sb.rpc('trip_progress', { p_trip: id }),
      sb.rpc('trip_results', { p_trip: id }),
      sb.rpc('trip_result_details', { p_trip: id })
    ]);
    for (const x of [d, s, r, p, v, pr, res]) if (x.error) throw x.error;
    Object.assign(trip, full || {});
    dests = d.data || []; stats = s.data || []; ranking = r.data; periods = p.data || []; votes = v.data || []; progress = pr.data || []; results = res.data || []; details = (det && !det.error && det.data) || [];
  } catch (err) { toast(errorText(err)); return renderNotFound(); }
  markSeen(id);

  const me = state.user.id;
  const isOwner = trip.owner_id === me;
  const N = trip.members.length;
  const over = !!trip.deadline_abstimmung && daysUntil(trip.deadline_abstimmung) < 0;
  const statBy = Object.fromEntries(stats.map((x) => [x.destination_id, x]));
  const likes = (dId) => (statBy[dId] ? statBy[dId].likes : 0);
  let cands = dests.filter((x) => likes(x.id) >= N - 2 || N <= 2);
  if (!cands.length) cands = dests.filter((x) => likes(x.id) > 0).sort((a, b) => likes(b.id) - likes(a.id)).slice(0, 5);
  const note = (x) => (likes(x.id) >= N - 1 ? 'Gefällt allen' : likes(x.id) === N - 2 ? 'Gefällt fast allen' : `Gefällt ${likes(x.id) + 1} von ${N}`);
  const ids = cands.map((x) => x.id);
  let order = ranking ? ranking.destination_ids.filter((x) => ids.includes(x)) : [];
  ids.sort((a, b) => likes(b) - likes(a)).forEach((x) => { if (!order.includes(x)) order.push(x); });
  const scoreBy = Object.fromEntries(results.map((x) => [x.item_id, x.score]));
  const detBy = Object.fromEntries(details.map((x) => [x.item_id, x]));
  const zielInfo = (x) => { const q = detBy[x]; return q && q.avg_rank != null ? 'Ø Platz ' + String(Math.round(q.avg_rank * 10) / 10).replace('.', ',') : ''; };
  const zeitInfo = (pid) => { const q = detBy[pid]; if (!q) return ''; return [q.ja && q.ja + '× Ja', q.vielleicht && q.vielleicht + '× Vielleicht', q.nein && q.nein + '× Nein'].filter(Boolean).join(' · ') || 'Keine Stimmen'; };
  const myRow = progress.find((x) => x.user_id === me) || {};
  const st = {
    tab, order, sent: !!myRow.rank_done && !!ranking,
    votes: Object.fromEntries(votes.map((x) => [x.period_id, x.vote])),
    rankDone: Object.fromEntries(progress.map((x) => [x.user_id, x.rank_done])),
    votesDone: Object.fromEntries(progress.map((x) => [x.user_id, x.votes_done])),
    changing: false, pickZiel: null, pickZeit: null, drag: null, showVote: false
  };
  const destById = Object.fromEntries(dests.map((x) => [x.id, x]));

  const drawFixed = () => {
    const dest = destById[trip.fixed_destination_id] || { name: '', country: '' };
    const d = daysUntil(trip.fixed_start);
    const endD = daysUntil(addDays(trip.fixed_start, trip.days - 1));
    const count = d > 1 ? 'noch ' + d + ' Tage' : d === 1 ? 'morgen' : d === 0 ? 'heute geht’s los' : endD >= 0 ? 'läuft gerade' : 'vorbei';
    $('.erg-body').innerHTML = `
      <div class="erg-list" style="padding:16px 20px calc(110px + var(--safe-bottom));display:flex;flex-direction:column;gap:12px">
        <div class="fixed-card">
          <span class="cover" style="background:${tripBg(trip)}"></span>
          <div class="body">
            <span class="chip ok" style="align-self:flex-start">Eure Reise steht</span>
            <span class="big">${esc(dest.name)}</span>
            ${dest.country ? `<span class="muted">${esc(dest.country)}</span>` : ''}
            <div class="facts">
              <div><span class="k">Zeitraum</span><span class="v">${esc(periodLabel(trip.fixed_start, trip.days))}</span></div>
              <div><span class="k">Countdown</span><span class="v">${count}</span></div>
            </div>
            <div class="row" style="gap:6px;flex-wrap:wrap">${trip.members.map((m) => avatarHtml(m.user_id, m.name, m.avatar_url, { me: m.user_id === me })).join('')}</div>
          </div>
        </div>
        <button class="btn primary block ics">In Kalender eintragen</button>
        <button class="btn secondary block share-trip">Teilen</button>
        <button class="btn ghost show-vote" style="font-size:15px;color:var(--muted)">Abstimmung ansehen${isOwner ? ' oder ändern' : ''}</button>
      </div>`;
    const root = $('.erg-body');
    $('.show-vote', root).onclick = () => { st.showVote = true; draw(); };
    $('.share-trip', root).onclick = async () => {
      const text = `${trip.name}: ${dest.name}, ${periodLabel(trip.fixed_start, trip.days)}`;
      if (navigator.share) { try { await navigator.share({ title: 'Pinkytrip', text }); } catch (e) { /* abgebrochen */ } }
      else { try { await navigator.clipboard.writeText(text); toast('Kopiert'); } catch (e) { toast(text); } }
    };
    $('.ics', root).onclick = () => {
      const ymd = (iso) => iso.replace(/-/g, '');
      const txt = (v) => String(v || '').replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, ' ');
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pinkytrip//DE', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
        `UID:${trip.id}@pinkytrip`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${ymd(trip.fixed_start)}`, `DTEND;VALUE=DATE:${ymd(addDays(trip.fixed_start, trip.days))}`,
        `SUMMARY:${txt(trip.name + ': ' + dest.name)}`, `LOCATION:${txt([dest.name, dest.country].filter(Boolean).join(', '))}`,
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a');
      a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
      a.download = (trip.name.replace(/[^\wäöüÄÖÜß -]/g, '') || 'reise') + '.ics';
      document.body.appendChild(a); a.click(); a.remove();
    };
  };

  const draw = () => {
    if (trip.fixed_destination_id && trip.fixed_start && !st.showVote && !st.changing) return drawFixed();
    const isZiel = st.tab === 'ziel';
    const doneMap = isZiel ? st.rankDone : st.votesDone;
    const doneCount = trip.members.filter((m) => doneMap[m.user_id]).length;
    let body = '';
    let footer = '';
    if (isZiel) {
      if (!order.length) body = `<div class="dashed center-state" style="padding:24px"><p class="muted">Noch keine Ziele zum Abstimmen. Erst wird geswiped.</p><a class="btn secondary" href="#/reise/${trip.id}">Zu den Zielen</a></div>`;
      else if (over) {
        const ranked = [...order].sort((a, b) => (scoreBy[b] || 0) - (scoreBy[a] || 0));
        const winner = st.pickZiel || trip.fixed_destination_id || ranked[0];
        const confirmed = !!trip.fixed_destination_id && !st.changing;
        body = `<div class="winner ${confirmed ? 'ok' : ''}"><span class="small" style="font-weight:600">${confirmed ? 'Bestätigt' : st.changing ? 'Tipp eine Option an' : 'Gewonnen'}</span><span class="big">${esc(destById[winner] ? destById[winner].name : '')}</span></div>
          ${ranked.map((x, i) => `<div class="rank-row ${x === winner ? 'chosen' : ''}" data-pick="${x}"><span class="rank-num">${i + 1}</span><span class="grow" style="flex:1"><span style="font-size:17px;font-weight:600">${esc(destById[x].name)}</span><br><span class="small muted">${zielInfo(x)}</span></span></div>`).join('')}`;
        if (isOwner) footer = confirmed ? `<button class="btn secondary block change">Ändern</button>` : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn secondary change">${st.changing ? 'Abbrechen' : 'Ändern'}</button><button class="btn primary confirm-z">Bestätigen</button></div>`;
      } else {
        body = `<div class="rank-list" style="display:flex;flex-direction:column;gap:10px">${order.map((x, i) => `
          <div class="rank-row ${st.drag === i ? 'dragging' : ''}" data-pos="${i}">
            <span class="rank-num">${i + 1}</span>
            <span class="avatar" style="width:44px;height:44px;border-radius:12px;background:${(ART[destById[x].travel_type] || ART._)[1]}"></span>
            <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span style="font-size:17px;font-weight:600">${esc(destById[x].name)}</span><span class="small muted">${note(destById[x])}</span></span>
            <button class="handle" data-h="${i}" aria-label="${esc(destById[x].name)} verschieben, Platz ${i + 1}"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></button>
          </div>`).join('')}</div>`;
        footer = st.sent
          ? `<span class="row" style="justify-content:center;min-height:44px;color:var(--ok);font-weight:600;font-size:15px">${icon.check.replace('width="30" height="30"', 'width="18" height="18"').replace('#D6245E', 'currentColor')}Abgeschickt · änderbar bis zur Frist</span>`
          : `<button class="btn primary block send">Rangfolge abschicken</button>`;
      }
    } else {
      const scored = periods.map((p) => ({ ...p, score: scoreBy[p.id] || 0 }));
      if (over) {
        const ranked = [...scored].sort((a, b) => b.score - a.score);
        const fixedP = trip.fixed_start ? scored.find((p) => p.start_date === trip.fixed_start) : null;
        const winner = st.pickZeit || (fixedP && fixedP.id) || (ranked[0] && ranked[0].id);
        const w = scored.find((p) => p.id === winner);
        const confirmed = !!trip.fixed_start && !st.changing;
        body = (w ? `<div class="winner ${confirmed ? 'ok' : ''}"><span class="small" style="font-weight:600">${confirmed ? 'Bestätigt' : st.changing ? 'Tipp eine Option an' : 'Gewonnen'}</span><span class="big">${esc(periodLabel(w.start_date, trip.days))}</span></div>` : '<p class="muted">Keine Zeiträume.</p>')
          + ranked.map((p) => `<div class="rank-row ${p.id === winner ? 'chosen' : ''}" data-pick="${p.id}"><span style="flex:1"><span style="font-size:16px;font-weight:600">${esc(periodLabel(p.start_date, trip.days))}</span><br><span class="small muted">${zeitInfo(p.id)}</span></span></div>`).join('');
        if (isOwner && w) footer = confirmed ? `<button class="btn secondary block change">Ändern</button>` : (st.changing ? `<button class="btn block other-date" style="border:1.5px dashed var(--line-strong);background:none;color:var(--text);font-size:15px">Anderen Zeitraum wählen</button>` : '') + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn secondary change">${st.changing ? 'Abbrechen' : 'Ändern'}</button><button class="btn primary confirm-t">Bestätigen</button></div>`;
      } else {
        body = (scored.length ? scored.map((p) => `
          <div class="card" style="padding:14px;border-radius:20px;display:flex;flex-direction:column;gap:10px">
            <div class="between" style="align-items:baseline"><span style="font-size:16px;font-weight:600">${esc(periodLabel(p.start_date, trip.days))}</span><span class="small muted" style="font-weight:600">${p.is_auto ? 'Automatisch' : 'Eigener Vorschlag'}</span></div>
            <div class="vote-grid" role="group" aria-label="${esc(periodLabel(p.start_date, trip.days))}">${['ja', 'vielleicht', 'nein'].map((v) =>
              `<button class="${v} ${st.votes[p.id] === v ? 'on' : ''}" data-p="${p.id}" data-v="${v}" aria-pressed="${st.votes[p.id] === v}">${v === 'ja' ? 'Ja' : v === 'nein' ? 'Nein' : 'Vielleicht'}</button>`).join('')}</div>
          </div>`).join('') : `<p class="muted">Noch keine freien Zeiträume. Tragt im Kalender ein, wann ihr nicht könnt, oder schlagt selbst einen vor.</p>`)
          + `<button class="btn block add-period" style="border:1.5px dashed var(--line-strong);background:none;color:var(--text);font-size:15px">+ Eigenen Zeitraum vorschlagen</button>`;
      }
    }
    if (isOwner && !over) footer += `<button class="btn ghost end-vote" style="font-size:14px;color:var(--muted)">Abstimmung jetzt beenden</button>`;
    $('.erg-body').innerHTML = `
      ${deadlineRow(over ? null : trip.deadline_abstimmung, doneCount, N, { showStatus: !over })}
      <div class="view-toggle" role="group" aria-label="Abstimmung">
        <button class="t-ziel ${isZiel ? 'on' : ''}" aria-pressed="${isZiel}">Ziel</button>
        <button class="t-zeit ${!isZiel ? 'on' : ''}" aria-pressed="${!isZiel}">Zeitraum</button>
      </div>
      <div class="erg-list" style="padding:12px 20px 24px;display:flex;flex-direction:column;gap:10px">${body}${st.showVote && trip.fixed_destination_id && trip.fixed_start ? '<button class="btn ghost back-fixed" style="font-size:15px;color:var(--muted)">Zurück zur Übersicht</button>' : ''}</div>
      ${footer ? `<div class="bottom-bar">${footer}</div>` : ''}`;
    const fb = $('.erg-body .bottom-bar');
    $('.erg-body .erg-list').style.paddingBottom = `calc(${(fb ? fb.offsetHeight : 0) + 96}px + var(--safe-bottom))`;
    if (over) { const dl = $('.erg-body .deadline .text'); dl.className = 'text ok'; dl.innerHTML = icon.clock + '<span>Abstimmung beendet</span>'; }
    bind();
  };

  const saveTrip = async (patch, msg) => {
    const { error } = await sb.from('trips').update(patch).eq('id', trip.id);
    if (error) return toast(errorText(error));
    Object.assign(trip, patch);
    st.changing = false;
    if (trip.fixed_destination_id && trip.fixed_start) st.showVote = false;
    toast(msg);
    draw();
  };

  const bind = () => {
    const root = $('.erg-body');
    $('.t-ziel', root).onclick = () => { st.tab = 'ziel'; st.changing = false; draw(); };
    $('.t-zeit', root).onclick = () => { st.tab = 'zeit'; st.changing = false; draw(); };
    const status = $('.status', root);
    if (status) status.onclick = () => statusSheet({ ...trip, deadline_ziele: trip.deadline_abstimmung }, st.tab === 'ziel' ? st.rankDone : st.votesDone, st.tab === 'ziel' ? 'Ziel ranken' : 'Zeitraum abstimmen');
    const send = $('.send', root);
    if (send) send.onclick = async () => {
      send.disabled = true;
      const { error } = await sb.from('rankings').upsert({ trip_id: trip.id, user_id: me, destination_ids: st.order, updated_at: new Date().toISOString() });
      if (!error) await sb.from('trip_members').update({ rank_done: true }).eq('trip_id', trip.id).eq('user_id', me);
      if (error) { send.disabled = false; return toast(errorText(error)); }
      st.sent = true; st.rankDone[me] = true; draw();
    };
    // Drag & Drop für die Rangfolge
    const list = $('.rank-list', root);
    if (list) {
      list.onpointerdown = (e) => {
        const h = e.target.closest('[data-h]');
        if (!h) return;
        st.drag = Number(h.dataset.h);
        h.setPointerCapture(e.pointerId);
        list.querySelector(`[data-pos="${st.drag}"]`).classList.add('dragging');
      };
      list.onpointermove = (e) => {
        if (st.drag === null) return;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const row = el && el.closest('[data-pos]');
        if (!row) return;
        const to = Number(row.dataset.pos);
        if (to === st.drag) return;
        const x = st.order.splice(st.drag, 1)[0];
        st.order.splice(to, 0, x);
        st.drag = to; st.sent = false;
        draw();
      };
      const end = () => { if (st.drag !== null) { st.drag = null; draw(); } };
      list.onpointerup = end; list.onpointercancel = end;
      list.onkeydown = (e) => {
        const h = e.target.closest('[data-h]');
        if (!h) return;
        const i = Number(h.dataset.h);
        const t = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : null;
        if (t === null || t < 0 || t >= st.order.length) return;
        e.preventDefault();
        const x = st.order.splice(i, 1)[0];
        st.order.splice(t, 0, x);
        st.sent = false; draw();
        const nh = $(`[data-h="${t}"]`); if (nh) nh.focus();
      };
    }
    root.querySelectorAll('.vote-grid button').forEach((b) => {
      b.onclick = async () => {
        const pid = b.dataset.p, v = b.dataset.v;
        const off = st.votes[pid] === v;
        const { error } = off
          ? await sb.from('period_votes').delete().eq('period_id', pid).eq('user_id', me)
          : await sb.from('period_votes').upsert({ period_id: pid, trip_id: trip.id, user_id: me, vote: v });
        if (error) return toast(errorText(error));
        if (off) delete st.votes[pid]; else st.votes[pid] = v;
        st.votesDone[me] = periods.every((p) => st.votes[p.id]);
        draw();
      };
    });
    const addP = $('.add-period', root);
    if (addP) addP.onclick = () => {
      const latestStart = addDays(endOfMonth(trip.latest_month), -(trip.days - 1));
      const min = trip.earliest_month > todayIso() ? trip.earliest_month : addDays(todayIso(), 1);
      dayPickerSheet({
        title: 'Erster Reisetag', min, max: latestStart,
        onPick: async (d) => {
          const { data, error } = await sb.from('periods').insert({ trip_id: trip.id, start_date: d }).select('id, start_date, is_auto').single();
          if (error) return toast(/duplicate|unique/i.test(error.message) ? 'Diesen Zeitraum gibt es schon.' : errorText(error));
          periods.push(data); periods.sort((a, b) => (a.start_date < b.start_date ? -1 : 1));
          st.votesDone[me] = false;
          toast('Zeitraum vorgeschlagen'); draw();
        }
      });
    };
    root.querySelectorAll('[data-pick]').forEach((row) => {
      row.onclick = () => { if (!st.changing) return; if (st.tab === 'ziel') st.pickZiel = row.dataset.pick; else st.pickZeit = row.dataset.pick; draw(); };
    });
    const bf = $('.back-fixed', root); if (bf) bf.onclick = () => { st.showVote = false; st.changing = false; draw(); };
    const ch = $('.change', root); if (ch) ch.onclick = () => { st.changing = !st.changing; if (!st.changing) { st.pickZiel = null; st.pickZeit = null; } draw(); };
    const od = $('.other-date', root);
    if (od) od.onclick = () => {
      const latestStart = addDays(endOfMonth(trip.latest_month), -(trip.days - 1));
      dayPickerSheet({
        title: 'Erster Reisetag', min: trip.earliest_month, max: latestStart,
        onPick: async (d) => {
          let pr = periods.find((x) => x.start_date === d);
          if (!pr) {
            const { data, error } = await sb.from('periods').insert({ trip_id: trip.id, start_date: d }).select('id, start_date, is_auto').single();
            if (error) return toast(errorText(error));
            pr = data; periods.push(pr);
          }
          saveTrip({ fixed_start: pr.start_date }, 'Zeitraum bestätigt');
        }
      });
    };
    const cz = $('.confirm-z', root);
    if (cz) cz.onclick = () => { const w = $('.rank-row.chosen', root); if (w) saveTrip({ fixed_destination_id: w.dataset.pick }, 'Ziel bestätigt'); };
    const ct = $('.confirm-t', root);
    if (ct) ct.onclick = () => { const w = $('.rank-row.chosen', root); const p = w && periods.find((x) => x.id === w.dataset.pick); if (p) saveTrip({ fixed_start: p.start_date }, 'Zeitraum bestätigt'); };
    const ev = $('.end-vote', root);
    if (ev) ev.onclick = () => openSheet(`
      <h2>Abstimmung beenden?</h2>
      <p class="muted">Die Frist wird auf gestern gesetzt und das Ergebnis für alle aufgedeckt.</p>
      <button class="btn primary block yes">Jetzt beenden</button>
      <button class="btn ghost no">Abbrechen</button>`, (wrap) => {
      $('.no', wrap).onclick = closeSheet;
      $('.yes', wrap).onclick = async () => {
        closeSheet();
        const { error } = await sb.from('trips').update({ deadline_abstimmung: addDays(todayIso(), -1) }).eq('id', trip.id);
        if (error) return toast(errorText(error));
        renderErgebnis(trip.id, st.tab);
      };
    });
  };

  render(`<div style="display:flex;flex-direction:column;flex:1">${tripHeader(trip, 'ergebnis')}<div class="erg-body"></div></div>`, { tab: 'reisen' });
  draw();
}

// ---------------------------------------------------------------------
// Einstellungen für den Organisator
// ---------------------------------------------------------------------

const COVER_COLORS = ['#F6C98B', '#FFD9A8', '#F4D3D8', '#E9C6E0', '#BFD9EA', '#D7E6E3', '#CDEBD8', '#E6DCCB'];
function coverField(trip) {
  const cur = trip.cover_url ? '' : (trip.color || TILE_COLORS[hashNum(trip.id) % TILE_COLORS.length]);
  return `<div class="field cover-field"><span class="label">Titelbild</span>
    <span class="cover-preview" style="background:${tripBg(trip)}"></span>
    <div class="color-row" role="group" aria-label="Farbe">${COVER_COLORS.map((c) => `<button type="button" class="color-dot ${c === cur ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="Farbe ${c}" aria-pressed="${c === cur}"></button>`).join('')}</div>
    <div class="row" style="gap:8px"><button type="button" class="btn secondary s-photo" style="min-height:44px;font-size:15px">${trip.cover_url ? 'Anderes Foto' : 'Foto hochladen'}</button>${trip.cover_url ? '<button type="button" class="btn ghost s-photo-del" style="min-height:44px;font-size:15px">Foto entfernen</button>' : ''}</div>
  </div>`;
}
function bindCoverField(trip, save) {
  const wrap = $('.cover-field');
  const redraw = () => { wrap.outerHTML = coverField(trip); bindCoverField(trip, save); state.cache = {}; };
  wrap.querySelectorAll('.color-dot').forEach((b) => { b.onclick = async () => { if (await save({ color: b.dataset.c, cover_url: null })) redraw(); }; });
  $('.s-photo', wrap).onclick = async () => {
    const file = await pickImage();
    if (!file) return;
    toast('Wird hochgeladen …');
    try {
      const url = await uploadImage(`trips/${trip.id}/cover.jpg`, file, 1400);
      if (await save({ cover_url: url })) { redraw(); toast('Titelbild gespeichert'); }
    } catch (err) { toast(errorText(err)); }
  };
  const del = $('.s-photo-del', wrap);
  if (del) del.onclick = async () => {
    await sb.storage.from('media').remove([`trips/${trip.id}/cover.jpg`]);
    if (await save({ cover_url: null })) redraw();
  };
}
function ownerSection(trip) {
  return `<section style="display:flex;flex-direction:column;gap:16px">
    <div class="field"><label for="s-name">Name</label><input class="input s-name" id="s-name" maxlength="60" value="${esc(trip.name)}"></div>
    ${coverField(trip)}
    <div class="field"><span class="label">Dauer</span>
      <div class="stepper"><span class="s-days">${trip.days} ${trip.days === 1 ? 'Tag' : 'Tage'}</span>
        <div class="row" style="gap:6px"><button type="button" class="s-less" aria-label="Einen Tag weniger">${icon.minus}</button><button type="button" class="s-more" aria-label="Einen Tag mehr">${icon.plusDark}</button></div></div></div>
    <div class="field"><span class="label">Reisezeitraum</span>
      <div class="picker-rows">
        <button type="button" class="picker-row s-from">Frühestens<span class="picker-value">${monthLabel(trip.earliest_month)}</span></button>
        <button type="button" class="picker-row s-to">Spätestens<span class="picker-value">${monthLabel(trip.latest_month)}</span></button>
      </div></div>
    <div class="field"><span class="label">Fristen</span>
      <div class="picker-rows">
        ${[['deadline_ziele', 'Ziele'], ['deadline_kalender', 'Kalender eintragen'], ['deadline_abstimmung', 'Abstimmung']].map(([k, l]) =>
          `<button type="button" class="picker-row s-dl" data-k="${k}" data-l="${l}">${l}<span class="picker-value">${trip[k] ? esc(WD[new Date(trip[k] + 'T12:00:00').getDay()] + ' ' + shortDay(trip[k])) : '–'}</span></button>`).join('')}
      </div></div>
  </section>`;
}

function bindOwnerSection(trip) {
  const save = async (patch) => {
    const { error } = await sb.from('trips').update(patch).eq('id', trip.id);
    if (error) { toast(errorText(error)); return false; }
    Object.assign(trip, patch);
    return true;
  };
  bindCoverField(trip, save);
  const nameInp = $('.s-name');
  nameInp.onchange = async () => { const v = nameInp.value.trim(); if (!v) return; if (await save({ name: v })) toast('Gespeichert'); };
  const daysEl = $('.s-days');
  let t;
  const setDays = (n) => {
    trip.days = Math.max(1, Math.min(30, n));
    daysEl.textContent = trip.days + (trip.days === 1 ? ' Tag' : ' Tage');
    clearTimeout(t); t = setTimeout(() => save({ days: trip.days }), 500);
  };
  $('.s-less').onclick = () => setDays(trip.days - 1);
  $('.s-more').onclick = () => setDays(trip.days + 1);
  $('.s-from').onclick = () => monthSheet({ title: 'Frühestens', value: trip.earliest_month, onPick: async (v) => { const patch = { earliest_month: v }; if (trip.latest_month < v) patch.latest_month = v; if (await save(patch)) renderSettings(trip.id); } });
  $('.s-to').onclick = () => monthSheet({ title: 'Spätestens', value: trip.latest_month, min: trip.earliest_month, onPick: async (v) => { if (await save({ latest_month: v })) renderSettings(trip.id); } });
  document.querySelectorAll('.s-dl').forEach((b) => {
    b.onclick = () => dayPickerSheet({ title: 'Frist: ' + b.dataset.l, value: trip[b.dataset.k], min: todayIso(), onPick: async (d) => { if (await save({ [b.dataset.k]: d })) renderSettings(trip.id); } });
  });
}

// ---------------------------------------------------------------------
// Home: Aufgaben & Neuigkeiten
// ---------------------------------------------------------------------

async function loadFeed(trips) {
  const todos = [];
  const news = [];
  if (!trips.length) return { todos, news };
  const ids = trips.map((t) => t.id);
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [prog, ev] = await Promise.all([
    Promise.all(trips.map((t) => sb.rpc('trip_progress', { p_trip: t.id }))),
    sb.from('trip_news').select('id, trip_id, kind, actor_id, actor_name, payload, created_at').in('trip_id', ids)
      .gte('created_at', since).order('created_at', { ascending: false }).limit(80)
  ]);
  if (ev.error) throw ev.error;
  const seen = state.profile.news_seen_at ? new Date(state.profile.news_seen_at).getTime() : 0;
  const tripById = Object.fromEntries(trips.map((t) => [t.id, t]));
  (ev.data || []).forEach((e) => {
    const t = tripById[e.trip_id];
    const n = t && newsItem(e, t);
    if (n) news.push({ ...n, t, at: new Date(e.created_at).getTime() });
  });
  trips.forEach((t) => {
    // Ergebnis-Hinweis, falls die Frist von selbst abgelaufen ist
    if (t.deadline_abstimmung && !(t.fixed_destination_id && t.fixed_start) && !news.some((n) => n.t === t && n.key === 'results_ready')) {
      const end = new Date(addDays(t.deadline_abstimmung, 1) + 'T00:00:00').getTime();
      if (end <= Date.now() && end > Date.now() - 30 * 86400000) news.push({ t, at: end, key: 'results_ready', title: 'Abstimmung beendet – Ergebnis ansehen', href: `#/reise/${t.id}/ergebnis`, kind: 'vote' });
    }
  });
  news.forEach((n) => { n.unread = n.at > seen; });
  trips.forEach((t, i) => {
    const rows = (prog[i] && prog[i].data) || [];
    const meRow = rows.find((r) => r.user_id === state.user.id) || {};
    const open = (iso) => iso && daysUntil(iso) >= 0;
    if (!(t.fixed_destination_id && t.fixed_start)) {
      if (open(t.deadline_ziele) && !meRow.ziele_done) todos.push({ t, href: `#/reise/${t.id}`, title: 'Ziele swipen', due: t.deadline_ziele, kind: 'pin' });
      if (open(t.deadline_kalender) && !meRow.cal_done) todos.push({ t, href: `#/reise/${t.id}/kalender`, title: 'Kalender eintragen', due: t.deadline_kalender, kind: 'cal' });
      if (open(t.deadline_abstimmung) && (!meRow.rank_done || !meRow.votes_done) && daysUntil(t.deadline_kalender || todayIso()) < 7) todos.push({ t, href: `#/reise/${t.id}/ergebnis`, title: 'Abstimmen', due: t.deadline_abstimmung, kind: 'vote' });
    }
  });
  todos.sort((a, b) => (a.due < b.due ? -1 : 1));
  news.sort((a, b) => b.at - a.at);
  return { todos, news };
}

const feedIcon = (k) => ({
  pin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  vote: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg>'
}[k] || '');

const STEP_NAME = { ziele: 'Ziele', kalender: 'Kalender', abstimmung: 'Abstimmung' };
const STEP_PATH = { ziele: '', kalender: '/kalender', abstimmung: '/ergebnis' };
function newsItem(e, t) {
  const who = e.actor_name || 'Jemand';
  const p = e.payload || {};
  const base = `#/reise/${t.id}`;
  switch (e.kind) {
    case 'destination_added': return { key: e.kind, title: `Neues Ziel: ${p.name}`, href: base, kind: 'pin' };
    case 'member_joined': return { key: e.kind, title: `${who} ist beigetreten`, href: base + '/einstellungen', kind: 'user' };
    case 'member_left': return { key: e.kind, title: `${who} hat die Reise verlassen`, href: base + '/einstellungen', kind: 'user' };
    case 'calendar_done': return { key: e.kind, title: `${who} hat den Kalender eingetragen`, href: base + '/kalender', kind: 'cal' };
    case 'ranked': return { key: e.kind, title: `${who} hat abgestimmt`, href: base + '/ergebnis', kind: 'vote' };
    case 'period_added': return { key: e.kind, title: `Neuer Zeitraum: ${periodLabel(p.start, t.days)}`, href: base + '/ergebnis', kind: 'cal' };
    case 'dest_fixed': return { key: e.kind, title: `Ziel steht fest: ${p.name}`, href: base + '/ergebnis', kind: 'check' };
    case 'date_fixed': return { key: e.kind, title: `Zeitraum steht fest: ${periodLabel(p.start, p.days || t.days)}`, href: base + '/ergebnis', kind: 'check' };
    case 'owner_changed': return { key: e.kind, title: e.actor_id === state.user.id ? 'Du bist jetzt Organisator' : `${who} ist jetzt Organisator`, href: base + '/einstellungen', kind: 'user' };
    case 'deadline_changed': return { key: e.kind, title: `Neue Frist ${STEP_NAME[p.step] || ''}: ${dayLabel(p.date)}`, href: base + (STEP_PATH[p.step] || ''), kind: 'clock' };
    case 'results_ready': return { key: e.kind, title: 'Abstimmung beendet – Ergebnis ansehen', href: base + '/ergebnis', kind: 'vote' };
    default: return null;
  }
}

const ago = (ts) => { const h = Math.round((Date.now() - ts) / 3600000); return h < 1 ? 'gerade eben' : h < 24 ? 'vor ' + h + ' Std.' : h < 48 ? 'gestern' : 'vor ' + Math.round(h / 24) + ' Tagen'; };
const newsRow = (n) => `<a class="list-row" href="${n.href}"><span class="icon-tile">${feedIcon(n.kind)}</span><span class="grow"><span class="title" style="font-size:15px">${esc(n.title)}</span><span class="sub">${esc(n.t.name)} · ${ago(n.at)}</span></span>${n.unread ? '<span class="unread" aria-label="neu"></span>' : ''}</a>`;

async function renderNews() {
  render(`<div class="content"><p class="muted">Lädt …</p></div>`, { tab: 'home' });
  let feed = { news: [] };
  try { feed = await loadFeed(await myTrips()); } catch (err) { toast(errorText(err)); }
  const neu = feed.news.filter((n) => n.unread), alt = feed.news.filter((n) => !n.unread);
  if (neu.length) {
    const now = new Date().toISOString();
    sb.from('profiles').update({ news_seen_at: now }).eq('id', state.user.id).then(({ error }) => {
      if (!error) { state.profile.news_seen_at = now; state.cache = {}; }
    });
  }
  render(`
    <div class="topbar"><a class="back" href="#/">${icon.back}Home</a></div>
    <div class="content">
      <h1>Neuigkeiten</h1>
      ${!feed.news.length ? '<div class="dashed" style="text-align:center" ><p class="muted">Keine Neuigkeiten</p></div>' : ''}
      ${neu.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="section-title">Neu</h2><div class="card list">${neu.map(newsRow).join('')}</div></section>` : ''}
      ${alt.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="section-title">Früher</h2><div class="card list">${alt.map(newsRow).join('')}</div></section>` : ''}
    </div>`, { tab: 'home' });
}

function renderProfile() {
  const p = state.profile;
  render(`
    <div class="content">
      <div class="row" style="gap:14px">
        <button type="button" class="avatar-edit" aria-label="Profilbild ändern">${avatarHtml(p.id, p.display_name, p.avatar_url, { me: true, size: 64, du: false })}<span class="cam">${icon.camera}</span></button>
        <div style="display:flex;flex-direction:column;gap:2px;min-width:0">
          <h1 style="font-size:28px">${esc(p.display_name || 'Dein Profil')}</h1>
          <span class="muted" style="font-size:14px;overflow:hidden;text-overflow:ellipsis">${esc(state.user.email || '')}</span>
        </div>
      </div>
      <form class="profile-form" style="display:flex;flex-direction:column;gap:18px">
        <div class="field"><label for="p-name">Vorname</label><input class="input" id="p-name" maxlength="30" value="${esc(p.display_name)}"></div>
        <div class="field"><label for="p-land">Bundesland <span class="muted" style="font-weight:400">· für Ferien &amp; Feiertage</span></label>
          <select class="select" id="p-land">${BUNDESLAENDER.map(([k, v]) => `<option value="${k}" ${k === p.bundesland ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <button class="btn primary block" type="submit">Speichern</button>
      </form>
      <div class="card list">
        <button class="list-row push-row"><span class="grow"><span class="title" style="font-weight:500">Mitteilungen</span></span><span class="muted push-st" style="font-size:15px"></span>${icon.chevron}</button>
        ${isIOS() && !isStandalone() ? `<button class="list-row inst-row"><span class="grow"><span class="title" style="font-weight:500">Als App installieren</span></span>${icon.chevron}</button>` : ''}
        <button class="list-row pw"><span class="grow"><span class="title" style="font-weight:500">Passwort ändern</span></span>${icon.chevron}</button>
        ${(state.user.email || '').toLowerCase() === DEMO_EMAIL ? `<button class="list-row demo-reset"><span class="grow"><span class="title" style="font-weight:500">Demo zurücksetzen</span></span></button>` : ''}
        <button class="list-row logout"><span class="grow"><span class="title" style="font-weight:500">Abmelden</span></span></button>
      </div>
      <button class="btn danger-text delete">Konto löschen</button>
    </div>`, { tab: 'profil' });
  $('.profile-form').onsubmit = async (e) => {
    e.preventDefault();
    const display_name = $('#p-name').value.trim();
    const bundesland = $('#p-land').value;
    if (!display_name) return toast('Bitte gib deinen Vornamen ein.');
    const { error } = await sb.from('profiles').update({ display_name, bundesland }).eq('id', state.user.id);
    if (error) return toast(errorText(error));
    state.profile = { ...state.profile, display_name, bundesland };
    toast('Gespeichert');
    renderProfile();
  };
  $('.avatar-edit').onclick = () => openSheet(`
    <h2>Profilbild</h2>
    <button class="btn primary block av-pick">Foto auswählen</button>
    ${p.avatar_url ? '<button class="btn secondary block av-del">Foto entfernen</button>' : ''}
    <button class="btn ghost cancel">Abbrechen</button>`, (wrap) => {
    $('.cancel', wrap).onclick = closeSheet;
    $('.av-pick', wrap).onclick = async () => {
      const file = await pickImage();
      if (!file) return;
      closeSheet();
      toast('Wird hochgeladen …');
      try {
        const avatar_url = await uploadImage(`avatars/${state.user.id}/avatar.jpg`, file, 400);
        const { error } = await sb.from('profiles').update({ avatar_url }).eq('id', state.user.id);
        if (error) throw error;
        state.profile = { ...state.profile, avatar_url };
        toast('Profilbild gespeichert');
        renderProfile();
      } catch (err) { toast(errorText(err)); }
    };
    const del = $('.av-del', wrap);
    if (del) del.onclick = async () => {
      await sb.storage.from('media').remove([`avatars/${state.user.id}/avatar.jpg`]);
      await sb.from('profiles').update({ avatar_url: null }).eq('id', state.user.id);
      state.profile = { ...state.profile, avatar_url: null };
      closeSheet(); renderProfile();
    };
  });
  const showPush = () => pushState().then((st) => { const el = $('.push-st'); if (el) el.textContent = st === 'on' ? 'An' : st === 'denied' ? 'Blockiert' : 'Aus'; });
  showPush();
  $('.push-row').onclick = () => pushSheet(showPush);
  const ir = $('.inst-row'); if (ir) ir.onclick = installSheet;
  const dr = $('.demo-reset');
  if (dr) dr.onclick = () => openSheet(`
    <h2>Demo zurücksetzen?</h2>
    <p class="muted">Alle Änderungen im Demo-Konto werden gelöscht und die Beispielreisen neu angelegt.</p>
    <button class="btn primary block confirm">Zurücksetzen</button>
    <button class="btn ghost cancel">Abbrechen</button>`, (wrap) => {
    $('.cancel', wrap).onclick = closeSheet;
    $('.confirm', wrap).onclick = async (e) => {
      e.target.disabled = true;
      const { error } = await sb.rpc('reset_demo');
      closeSheet();
      if (error) return toast(errorText(error));
      state.cache = {};
      await loadProfile();
      toast('Demo zurückgesetzt');
      location.hash = '#/';
    };
  });
  $('.pw').onclick = () => openSheet(`
    <h2>Passwort ändern</h2>
    <div class="field"><label for="pw-new">Neues Passwort</label><input class="input" id="pw-new" type="password" minlength="6" autocomplete="new-password"></div>
    <button class="btn primary block save">Speichern</button>
    <button class="btn ghost cancel">Abbrechen</button>`, (wrap) => {
    $('.cancel', wrap).onclick = closeSheet;
    $('.save', wrap).onclick = async () => {
      const password = $('#pw-new', wrap).value;
      if (password.length < 6) return toast('Mindestens 6 Zeichen.');
      const { error } = await sb.auth.updateUser({ password });
      if (error) return toast(errorText(error));
      closeSheet();
      toast('Passwort geändert');
    };
  });
  $('.logout').onclick = async () => { await unlinkPush(); await sb.auth.signOut(); state.user = null; state.profile = null; state.cache = {}; location.hash = '#/'; renderAuth('login'); };
  $('.delete').onclick = () => openSheet(`
    <h2>Konto wirklich löschen?</h2>
    <p class="muted">Du verlässt alle Reisen und deine Einträge werden gelöscht. Das lässt sich nicht rückgängig machen.</p>
    <button class="btn block confirm" style="background:var(--danger);color:#fff">Endgültig löschen</button>
    <button class="btn ghost cancel">Abbrechen</button>`, (wrap) => {
    $('.cancel', wrap).onclick = closeSheet;
    $('.confirm', wrap).onclick = async () => {
      const { error } = await sb.rpc('delete_my_account');
      closeSheet();
      if (error) return toast(errorText(error));
      await sb.auth.signOut();
      state.user = null; state.cache = {};
      location.hash = '#/';
      renderAuth('register');
    };
  });
}

function renderNotFound() {
  render(`<div class="content center-state"><span class="circle-icon">${icon.pin}</span><h2>Nicht gefunden</h2><p class="muted">Diese Reise gibt es nicht oder du bist nicht dabei.</p><a class="btn secondary" href="#/reisen">Zu deinen Reisen</a></div>`, { tab: 'reisen' });
}

// ---------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------

const routes = [
  [/^#?\/?$/, () => renderHome()],
  [/^#\/reisen$/, () => renderTrips()],
  [/^#\/neu$/, () => renderNew()],
  [/^#\/reise\/([0-9a-f-]{36})$/, (m) => renderZiele(m[1])],
  [/^#\/reise\/([0-9a-f-]{36})\/einstellungen$/, (m) => renderSettings(m[1])],
  [/^#\/reise\/([0-9a-f-]{36})\/ziele-liste$/, (m) => renderZieleListe(m[1])],
  [/^#\/reise\/([0-9a-f-]{36})\/kalender$/, (m) => renderKalender(m[1])],
  [/^#\/reise\/([0-9a-f-]{36})\/ergebnis$/, (m) => renderErgebnis(m[1])],
  [/^#\/neuigkeiten$/, () => renderNews()],
  [/^#\/reise\/([0-9a-f-]{36})\/einladen$/, (m) => renderInvite(m[1])],
  [/^#\/j\/([A-Za-z0-9]{4})$/, (m) => renderJoin(m[1])],
  [/^#\/profil$/, () => renderProfile()]
];

function route() {
  closeSheet();
  const hash = location.hash || '#/';
  if (!state.user) {
    const j = hash.match(/^#\/j\/([A-Za-z0-9]{4})$/);
    if (j) store('pendingJoin', j[1].toUpperCase());
    return renderAuth(j ? 'register' : 'login');
  }
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) return fn(m);
  }
  location.hash = '#/';
}

window.addEventListener('hashchange', route);

(async function boot() {
  const h = location.hash;
  const recovery = /type=recovery/.test(h);
  const linkError = /error_code=|error=/.test(h) && !/access_token=/.test(h);
  const { data } = await sb.auth.getSession();
  state.user = data.session ? data.session.user : null;
  if (/access_token=|error=/.test(h)) history.replaceState(null, '', location.pathname + '#/');
  if (state.user) { await loadProfile(); syncPush(); }
  if (linkError) toast('Der Link ist abgelaufen oder ungültig. Fordere einfach einen neuen an.');
  if (recovery && state.user) return renderNewPassword();
  route();
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* ohne Mitteilungen weiter */ });
