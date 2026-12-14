// Pinkytrip – Web-App, Version 1
// Login (E-Mail + Passwort), Reisen anlegen, einladen, beitreten, Profil.

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://fcoqeixmvnoqalohjcez.supabase.co';
const SUPABASE_KEY = 'sb_publishable_oLUHJobQ4WY8tCAnRGrnHA_PzxmWc2-';
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const app = document.getElementById('app');
const state = { user: null, profile: null };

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

function render(html, { tab = null } = {}) {
  app.innerHTML = `<div class="screen ${tab ? 'has-tabbar' : ''}">${html}</div>${tab ? tabbar(tab) : ''}`;
  window.scrollTo(0, 0);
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
  const { data } = await sb.from('profiles').select('id, display_name, bundesland').eq('id', state.user.id).maybeSingle();
  state.profile = data || { id: state.user.id, display_name: '', bundesland: 'HE' };
}

async function myTrips() {
  const { data: trips, error } = await sb.from('trips')
    .select('id, name, days, code, owner_id, deadline_ziele, fixed_destination_id, fixed_start, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!trips.length) return [];
  const { data: members } = await sb.from('trip_members').select('trip_id').in('trip_id', trips.map((t) => t.id));
  const count = {};
  (members || []).forEach((m) => { count[m.trip_id] = (count[m.trip_id] || 0) + 1; });
  return trips.map((t) => ({ ...t, members: count[t.id] || 1 }));
}

async function tripWithMembers(id) {
  const { data: trip, error } = await sb.from('trips')
    .select('id, name, days, code, owner_id, earliest_month, latest_month, deadline_ziele, deadline_kalender, deadline_abstimmung')
    .eq('id', id).maybeSingle();
  if (error) throw error;
  if (!trip) return null;
  const { data: members } = await sb.from('trip_members').select('user_id, joined_at').eq('trip_id', id).order('joined_at');
  const ids = (members || []).map((m) => m.user_id);
  const { data: profiles } = ids.length ? await sb.from('profiles').select('id, display_name').in('id', ids) : { data: [] };
  const names = Object.fromEntries((profiles || []).map((p) => [p.id, p.display_name]));
  return { ...trip, members: (members || []).map((m) => ({ ...m, name: names[m.user_id] || 'Ohne Namen' })) };
}

const inviteLink = (code) => `${location.origin}${location.pathname}#/j/${code}`;

function tripStatusChip(t) {
  if (t.fixed_destination_id && t.fixed_start) return `<span class="chip ok">Ziel und Zeitraum stehen fest</span>`;
  if (t.deadline_ziele) {
    const d = daysUntil(t.deadline_ziele);
    return `<span class="chip warn">${icon.clock}Ziele · ${d > 1 ? 'noch ' + d + ' Tage' : d === 1 ? 'noch 1 Tag' : d === 0 ? 'heute' : 'Frist vorbei'}</span>`;
  }
  return '';
}

// ---------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------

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
      <button class="btn ghost switch">${reg ? 'Ich habe schon ein Konto' : 'Neu hier? Konto anlegen'}</button>
    </div>`);
  $('.switch').onclick = () => renderAuth(reg ? 'login' : 'register');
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
  render(`<div class="content"><span class="wordmark">pinkytrip</span><p class="muted">Lädt …</p></div>`, { tab: 'home' });
  let trips = [];
  try { trips = await myTrips(); } catch (err) { toast(errorText(err)); }
  const name = state.profile.display_name;
  render(`
    <div class="content">
      <div class="between">
        <div style="display:flex;flex-direction:column;gap:2px">
          <span class="wordmark" style="font-size:16px">pinkytrip</span>
          <h1>${name ? 'Hi ' + esc(name) : 'Übersicht'}</h1>
        </div>
        <a class="icon-btn" href="#/neu" aria-label="Neue Reise">${icon.plus}</a>
      </div>
      <section style="display:flex;flex-direction:column;gap:8px">
        <div class="between"><h2 class="section-title">Deine Reisen</h2>${trips.length ? '<a class="text-link" href="#/reisen" style="font-size:14px">Alle</a>' : ''}</div>
        ${trips.length ? `<div class="card list">${trips.slice(0, 3).map((t) => `
          <a class="list-row" href="#/reise/${t.id}">
            <span class="grow"><span class="title">${esc(t.name)}</span><span class="sub">${t.days} Tage · ${t.members} ${t.members === 1 ? 'Person' : 'Personen'}</span></span>${icon.chevron}
          </a>`).join('')}</div>`
        : `<div class="dashed" style="display:flex;flex-direction:column;gap:12px;align-items:flex-start">
             <p class="muted">Noch keine Reise. Leg eine an oder tritt einer mit Code bei.</p>
             <div class="row"><a class="btn primary" href="#/neu" style="min-height:44px;font-size:15px">Neue Reise</a><button class="btn secondary join-code" style="min-height:44px;font-size:15px">Code eingeben</button></div>
           </div>`}
      </section>
      <p class="small muted">Aufgaben, Neuigkeiten, Ziele und Kalender kommen in den nächsten Schritten.</p>
    </div>`, { tab: 'home' });
  const jc = $('.join-code');
  if (jc) jc.onclick = openCodeSheet;
}

async function renderTrips() {
  render(`<div class="content"><h1>Reisen</h1><p class="muted">Lädt …</p></div>`, { tab: 'reisen' });
  let trips = [];
  try { trips = await myTrips(); } catch (err) { toast(errorText(err)); }
  render(`
    <div class="content">
      <div class="between"><h1>Reisen</h1><a class="icon-btn" href="#/neu" aria-label="Neue Reise">${icon.plus}</a></div>
      ${trips.map((t) => `
        <a class="trip-card" href="#/reise/${t.id}">
          <div class="between">
            <div style="display:flex;flex-direction:column;gap:2px"><span class="name">${esc(t.name)}</span><span class="muted" style="font-size:14px">${t.days} Tage · ${t.members} ${t.members === 1 ? 'Person' : 'Personen'}</span></div>
            ${icon.chevron}
          </div>
          ${tripStatusChip(t) ? `<div class="row">${tripStatusChip(t)}</div>` : ''}
        </a>`).join('')}
      <div class="dashed row" style="align-items:flex-start;gap:14px">
        <span class="circle-icon" style="width:44px;height:44px">${icon.arrow}</span>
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
    <span class="avatar ${me ? 'me' : ''}" style="${me ? '' : 'background:' + colorFor(m.user_id)}">${me ? 'Du' : esc(initials(m.name))}</span>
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

async function renderTrip(id) {
  const trip = await tripWithMembers(id).catch((err) => { toast(errorText(err)); return null; });
  if (!trip) return renderNotFound();
  const isOwner = trip.owner_id === state.user.id;
  const d = trip.deadline_ziele ? daysUntil(trip.deadline_ziele) : null;
  render(`
    <div class="topbar">
      <a class="back" href="#/reisen">${icon.back}Reisen</a>
      <a class="square-btn" href="#/reise/${trip.id}/einladen" aria-label="Freunde einladen" style="background:none;color:var(--text)">${icon.invite}</a>
    </div>
    <div class="content">
      <div style="display:flex;flex-direction:column;gap:4px">
        <h1>${esc(trip.name)}</h1>
        <span class="muted">${trip.days} Tage · ${monthLabel(trip.earliest_month)} bis ${monthLabel(trip.latest_month)}</span>
      </div>
      ${d !== null ? `<div class="row" style="gap:8px;font-size:13px;font-weight:600;color:var(--warn)">${icon.clock}Ziele: ${dayLabel(trip.deadline_ziele)} · ${d > 0 ? 'noch ' + d + (d === 1 ? ' Tag' : ' Tage') : 'Frist vorbei'}</div>` : ''}
      <div class="dashed center-state" style="padding:22px">
        <span class="circle-icon">${icon.pin}</span>
        <h2 style="font-size:20px">Ziele, Kalender und Ergebnis</h2>
        <p class="muted">Kommen im nächsten Schritt. Lad schon mal alle ein.</p>
        <a class="btn primary" href="#/reise/${trip.id}/einladen" style="min-height:44px;font-size:15px">Freunde einladen</a>
      </div>
      <section style="display:flex;flex-direction:column;gap:8px">
        <h2 class="section-title">Mitreisende · ${trip.members.length}</h2>
        <div class="card list">${trip.members.map((m) => {
          const canManage = isOwner && m.user_id !== state.user.id;
          return canManage ? `<button class="list-row manage" data-user="${m.user_id}" data-name="${esc(m.name)}">${memberRow(m, trip).replace(/^<div class="list-row">|<\/div>$/g, '')}</button>` : memberRow(m, trip);
        }).join('')}</div>
      </section>
      <button class="btn danger-text leave">Reise verlassen</button>
    </div>`, { tab: 'reisen' });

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
        renderTrip(trip.id);
      };
      $('.remove', wrap).onclick = async () => {
        const { error } = await sb.from('trip_members').delete().eq('trip_id', trip.id).eq('user_id', b.dataset.user);
        closeSheet();
        if (error) return toast(errorText(error));
        renderTrip(trip.id);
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

function renderProfile() {
  const p = state.profile;
  render(`
    <div class="content">
      <div class="row" style="gap:14px">
        <span class="avatar me" style="width:64px;height:64px;font-size:22px">${esc(initials(p.display_name))}</span>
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
  $('.logout').onclick = async () => { await sb.auth.signOut(); state.user = null; state.profile = null; location.hash = '#/'; renderAuth('login'); };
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
      state.user = null;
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
  [/^#\/reise\/([0-9a-f-]{36})$/, (m) => renderTrip(m[1])],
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
  const { data } = await sb.auth.getSession();
  state.user = data.session ? data.session.user : null;
  if (state.user) await loadProfile();
  route();
})();
