// Se Navega · interacción en el navegador
import * as L from './lib.js';
const B = window.SN?.base || '';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const DESK = () => window.innerWidth >= 1100;

// ---------- menú ----------
$('#menubtn')?.addEventListener('click', () => { const n = $('#mnav'); n.hidden = !n.hidden; });

// ---------- buscador ----------
let IDX = null;
async function loadIdx() {
  if (IDX) return IDX;
  const r = await fetch(`${B}/data/search.json?v=${window.SN?.v || ''}`); const d = await r.json();
  IDX = {
    c: d.c.map(x => ({ name: x[0], slug: x[1], prov: x[2], ws: x[3], wd: x[4], lat: x[5], lon: x[6], al: x[7] ? x[7].split('|') : [], n: norm(x[0] + ' ' + (x[7] || '').replace(/\|/g, ' ')) })),
    s: d.s.map(x => ({ name: x[0], slug: x[1], muni: x[2], n: norm(x[0]) })),
    i: d.i.map(x => ({ name: x[0], prov: x[1], slug: x[2], km: x[3], n: norm(x[0]) }))
  };
  IDX.bySlug = Object.fromEntries(IDX.c.map(c => [c.slug, c]));
  return IDX;
}
const sov = $('#sov'), sq = $('#sq'), sres = $('#sres');
function openSearch(q = '') { sov.hidden = false; document.body.classList.add('noscroll'); sq.value = q; sq.focus(); render(); }
function closeSearch() { sov.hidden = true; document.body.classList.remove('noscroll'); }
$$('[data-open-search]').forEach(b => b.addEventListener('click', () => openSearch()));
$('#searchbtn')?.addEventListener('click', () => openSearch());
$('#favbtn')?.addEventListener('click', () => openSearch());
$$('[data-fav]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openSearch(); }));
$('#sclose')?.addEventListener('click', closeSearch);
sov?.addEventListener('click', e => { if (e.target === sov) closeSearch(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sov.hidden) closeSearch(); if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); openSearch(); } });
const hi = (name, q) => { const nn = norm(name), i = nn.indexOf(q); if (!q || i < 0) return L.esc(name); return L.esc(name.slice(0, i)) + '<mark>' + L.esc(name.slice(i, i + q.length)) + '</mark>' + L.esc(name.slice(i + q.length)); };
const kchip = ws => `<span class="kc" style="background:${L.col(ws)};${L.dark(ws) ? '' : 'color:#EAF4F4'}">${L.r0(ws)} kn</span>`;
const row = (href, icon, title, sub, ws, extra = '') => `<a class="res" href="${href}"><span class="ic">${icon}</span><div><b>${title}</b><small>${sub}</small>${extra}</div><div class="k">${ws != null ? kchip(ws) : ''}</div></a>`;
const IC = {
  pin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6F432" stroke-width="2"><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  mt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8EA8AF" stroke-width="2"><path d="M3 20l6-10 4 6 3-4 5 8z"/></svg>',
  wave: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#33D1E0" stroke-width="2"><path d="M2 16c3-2 5 2 8 0s5-2 8 0 4 1 4 0M2 20c3-2 5 2 8 0s5-2 8 0 4 1 4 0M12 4v8M12 4l6 6h-6"/></svg>',
  star: '<svg width="18" height="18" viewBox="0 0 24 24" fill="#C6F432"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8EA8AF" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
};
const href = slug => `${B}/viento/${slug}/`;
async function render() {
  const q = norm(sq.value);
  if (!IDX) sres.innerHTML = '<p class="lead small pad">Cargando municipios…</p>';
  const I = await loadIdx();
  let h = '';
  if (!q) {
    const fav = store.get('sn-fav', []), rec = store.get('sn-rec', []);
    if (fav.length) h += `<div class="grp"><div class="eyebrow">Mis spots</div>${fav.map(f => { const c = I.bySlug[f.slug]; return c ? row(href(c.slug), IC.star, L.esc(c.name), L.esc(c.prov), c.ws) : ''; }).join('')}</div>`;
    if (rec.length) h += `<div class="grp"><div class="eyebrow">Búsquedas recientes</div>${rec.map(s => { const c = I.bySlug[s]; return c ? row(href(c.slug), IC.clock, L.esc(c.name), L.esc(c.prov), c.ws) : ''; }).join('')}</div>`;
    if (!h) h = `<div class="grp"><div class="eyebrow">Dónde sopla ahora</div>${[...I.c].sort((a, b) => (b.ws || 0) - (a.ws || 0)).slice(0, 6).map(c => row(href(c.slug), IC.pin, L.esc(c.name), L.esc(c.prov), c.ws)).join('')}</div>`;
    sres.innerHTML = h; return;
  }
  const score = (n) => n.startsWith(q) ? 0 : n.includes(' ' + q) ? 1 : n.includes(q) ? 2 : 9;
  const cs = I.c.map(c => [score(c.n), c]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, 8).map(x => x[1]);
  const ss = I.s.map(s => [score(s.n), s]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]);
  const is = q.length > 2 ? I.i.map(s => [score(s.n), s]).filter(x => x[0] < 2).sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, 4).map(x => x[1]) : [];
  if (cs.length) h += `<div class="grp"><div class="eyebrow">Municipios de costa</div>${cs.map(c => row(href(c.slug), IC.pin, hi(c.name, q), L.esc(c.prov) + (c.al.length ? ' · ' + L.esc(c.al.slice(0, 2).join(', ')) : ''), c.ws)).join('')}</div>`;
  if (ss.length) h += `<div class="grp"><div class="eyebrow">Playas y spots</div>${ss.map(s => { const c = I.bySlug[s.slug]; return row(href(s.slug), IC.wave, hi(s.name, q), 'en ' + L.esc(s.muni), c?.ws); }).join('')}</div>`;
  if (is.length) h += `<div class="grp"><div class="eyebrow">Municipios sin costa</div>${is.map(s => { const c = I.bySlug[s.slug]; return row(href(s.slug), IC.mt, hi(s.name, q), `${L.esc(s.prov)} · ${s.km} km del mar`, c?.ws, `<div class="hint">→ Te mostramos ${L.esc(c?.name || '')}</div>`); }).join('')}</div>`;
  sres.innerHTML = h || `<p class="lead small pad">No encontramos «${L.esc(sq.value)}». Prueba con el nombre del municipio.</p>`;
}
sq?.addEventListener('input', render);
sq?.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = $('.res', sres); if (a) location.href = a.href; } });
sres?.addEventListener('click', e => { const a = e.target.closest('a.res'); if (!a) return; const slug = a.getAttribute('href').split('/').filter(Boolean).pop(); const rec = store.get('sn-rec', []).filter(s => s !== slug); rec.unshift(slug); store.set('sn-rec', rec.slice(0, 5)); });
$('#sloc')?.addEventListener('click', () => {
  const b = $('#sloc'); if (!navigator.geolocation) { b.textContent = 'Tu navegador no permite la ubicación'; return; }
  b.textContent = 'Buscando la costa más cercana…';
  navigator.geolocation.getCurrentPosition(async p => { const I = await loadIdx(); const { latitude: la, longitude: lo } = p.coords; const c = I.c.reduce((b, c) => { const d = (c.lat - la) ** 2 + ((c.lon - lo) * Math.cos(la * Math.PI / 180)) ** 2; return d < b[0] ? [d, c] : b; }, [1e9, null])[1]; if (c) location.href = href(c.slug); }, () => { b.textContent = 'No se pudo obtener tu ubicación'; }, { timeout: 8000 });
});
{ const q = new URLSearchParams(location.search).get('q'); if (q) openSearch(q); }

// ---------- favoritos ----------
function favState() { $$('[data-fav-toggle]').forEach(b => { const on = store.get('sn-fav', []).some(f => f.slug === b.dataset.favToggle); b.classList.toggle('on', on); b.textContent = on ? '★ Guardado' : '★ Guardar'; }); }
$$('[data-fav-toggle]').forEach(b => b.addEventListener('click', () => { let f = store.get('sn-fav', []); const s = b.dataset.favToggle; f = f.some(x => x.slug === s) ? f.filter(x => x.slug !== s) : [{ slug: s, name: b.dataset.favName }, ...f]; store.set('sn-fav', f.slice(0, 12)); favState(); }));
favState();

// ---------- fondo del hero ----------
{
  const svg = $('#flow');
  if (svg) {
    const W = svg.clientWidth || 400, H = svg.clientHeight || 900, D = DESK();
    let h = `<defs><linearGradient id="fg" x1="0" x2="1"><stop offset="0" stop-color="#33D1E0" stop-opacity="0"/><stop offset=".5" stop-color="#33D1E0" stop-opacity=".35"/><stop offset="1" stop-color="#C6F432" stop-opacity="0"/></linearGradient><radialGradient id="glow" cx="${D ? .78 : .6}" cy="${D ? .35 : .12}" r=".6"><stop offset="0" stop-color="#1D4A52" stop-opacity=".9"/><stop offset="1" stop-color="#06141A" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#glow)"/>`;
    for (let i = 0; i < 9; i++) { const cx = W * (D ? .8 : .75), cy = H * (D ? .3 : .18), rx = 60 + i * (D ? 70 : 46), ry = 40 + i * (D ? 48 : 34); h += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#EAF4F4" stroke-opacity="${.07 - i * .005}" stroke-dasharray="${i % 2 ? '2 6' : '0'}" transform="rotate(-14 ${cx} ${cy})"/>`; }
    for (let i = 0; i < 22; i++) { const y = 30 + i * (H / 22), a = 10 + Math.sin(i * 1.7) * 18; let d = `M-20 ${y}`; for (let x = 0; x <= W + 40; x += W / 6) d += ` Q ${x + W / 12} ${y - a * Math.sin(i + x / 120)} ${x + W / 6} ${y + a * .4 * Math.cos(i * .6 + x / 200)}`; h += `<path d="${d}" fill="none" stroke="url(#fg)" stroke-width="${i % 4 === 0 ? 1.6 : .8}" stroke-dasharray="${i % 3 ? '60 30' : 'none'}"/>`; }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = h;
  }
}

// ---------- previsión (municipio y destacado de la home) ----------
const OM = 'https://api.open-meteo.com/v1/forecast';
const S = { M: null, A: null, dayI: 0, step: 1 };
const DATA = (() => { try { return JSON.parse($('#sn-data')?.textContent || 'null'); } catch { return null; } })();
const drawChart = () => {
  const box = $('[data-k="chart"]'); if (!box || !S.A) return;
  const d = S.A.days[S.dayI]; if (!d) return;
  let hs = d.hours.filter(h => DESK() || +L.hh(h.t) >= 6);
  if (S.step === 3) hs = hs.filter(h => +L.hh(h.t) % 3 === 0);
  box.innerHTML = L.hourlySvg(hs, box.clientWidth || 340, DESK(), S.step === 1 ? d.best : null);
  const ce = $('[data-k="chartday"]'); if (ce) ce.textContent = `${d.dow} ${d.dm} · nudos`;
  const mx = $('[data-k="chartmax"]'); if (mx) mx.innerHTML = `máx <b>${L.r0(d.mx)}</b>`;
};
const drawDays = () => { const e = $('[data-k="days"]'); if (e && S.A) e.innerHTML = L.dayRows(S.A); };
const drawWaves = () => $$('[data-k="waves"]').forEach(e => { try { e.innerHTML = L.waveBars(JSON.parse(e.dataset.v), e.clientWidth || 320); } catch { } });
const drawTabs = () => { const t = $('[data-days]'); if (!t || !S.A) return; const ti = S.A.days.indexOf(S.A.today); t.innerHTML = S.A.days.map((d, i) => `<button type="button" class="${i === S.dayI ? 'on' : ''}" data-day="${i}">${i === ti ? 'Hoy' : d.dow + ' ' + d.dm.split(' ')[0]}</button>`).join(''); };
function liveRefresh() {
  const { M, A } = S;
  $$(`[data-live] [data-k="dial"]`).forEach(e => e.innerHTML = L.dial(A.now.ws, A.now.wg, A.now.wd, M.orient, 300, M.ccaa));
  $$(`[data-live] [data-k="minis"]`).forEach(e => e.innerHTML = L.liveMinis(A));
}
function mount(M) {
  S.M = M; S.A = L.analyse(M.raw, M.orient, new Date(), M.ccaa); S.dayI = S.A.days.indexOf(S.A.today); S.step = 1;
  $$('[data-models] button').forEach(x => x.classList.toggle('on', x.dataset.m === 'best_match'));
  $$('[data-step] button').forEach(x => x.classList.toggle('on', x.dataset.s === '1'));
  liveRefresh(); drawTabs(); drawChart(); drawWaves(); agree();
}
if (DATA?.m?.raw) {
  mount(DATA.m);
  if (document.body.classList.contains('mpage')) store.set('sn-last', DATA.m.slug);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { drawChart(); drawWaves(); }, 150); });
  $('[data-days]')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.dayI = +b.dataset.day; drawTabs(); drawChart(); });
  $$('[data-step] button').forEach(b => b.addEventListener('click', () => { S.step = +b.dataset.s; $$('[data-step] button').forEach(x => x.classList.toggle('on', x === b)); drawChart(); }));
  $$('[data-models] button').forEach(b => b.addEventListener('click', async () => {
    const M = S.M, tz = M.raw.tz || 'Europe/Madrid';
    $$('[data-models] button').forEach(x => x.classList.toggle('on', x === b));
    const model = b.dataset.m;
    if (model === 'best_match') { S.A = L.analyse(M.raw, M.orient, new Date(), M.ccaa); drawChart(); drawDays(); return; }
    b.classList.add('busy');
    try {
      const r = await fetch(`${OM}?latitude=${M.lat}&longitude=${M.lon}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m&models=${model}&wind_speed_unit=kn&timezone=${encodeURIComponent(tz)}&forecast_days=5`);
      const j = await r.json(); const hd = j.hourly;
      if (!hd || !hd.wind_speed_10m || hd.wind_speed_10m.every(v => v == null)) throw new Error('sin cobertura');
      const map = Object.fromEntries(hd.time.map((t, i) => [t, i]));
      const pick = (k, base) => M.raw.t.map((t, i) => { const j2 = map[t]; const v = j2 == null ? null : hd[k][j2]; return v == null ? base[i] : v; });
      S.A = L.analyse({ ...M.raw, ws: pick('wind_speed_10m', M.raw.ws), wg: pick('wind_gusts_10m', M.raw.wg), wd: pick('wind_direction_10m', M.raw.wd) }, M.orient, new Date(), M.ccaa);
      drawChart(); drawDays();
    } catch (e) { b.classList.remove('on'); $('[data-models] [data-m="best_match"]').classList.add('on'); note(`${b.textContent} no cubre este punto. Mostramos el modelo automático.`); }
    b.classList.remove('busy');
  }));
}
function note(t) { const box = $('[data-k="chart"]'); if (!box) return; const p = document.createElement('p'); p.className = 'note'; p.textContent = t; box.parentNode.insertBefore(p, box); setTimeout(() => p.remove(), 5000); }
// fiabilidad: acuerdo entre modelos en la hora punta de hoy
async function agree() {
  const box = $$('[data-k="agree"]'); if (!box.length) return;
  const { M, A } = S; const tz = M.raw.tz || 'Europe/Madrid';
  try {
    const ms = ['meteofrance_arome_france_hd', 'icon_eu', 'ecmwf_ifs025'], nm = { meteofrance_arome_france_hd: 'AROME', icon_eu: 'ICON-EU', ecmwf_ifs025: 'ECMWF' };
    const ck = `sn-agree-${M.id}-${A.key.slice(0, 13)}`; let j = null; try { j = JSON.parse(sessionStorage.getItem(ck)); } catch { }
    if (!j) { const r = await fetch(`${OM}?latitude=${M.lat}&longitude=${M.lon}&hourly=wind_speed_10m&models=${ms.join(',')}&wind_speed_unit=kn&timezone=${encodeURIComponent(tz)}&forecast_days=2`); j = await r.json(); try { sessionStorage.setItem(ck, JSON.stringify(j)); } catch { } }
    if (S.M !== M) return;
    const d = A.today; const peak = d.hours.filter(h => h.light).reduce((b, h) => (h.ws || 0) > (b?.ws || 0) ? h : b, null) || d.hours[12];
    const idx = j.hourly.time.indexOf(peak.t);
    const vals = ms.map(m => [nm[m], j.hourly[`wind_speed_10m_${m}`]?.[idx]]).filter(v => v[1] != null);
    if (vals.length < 2) throw 0;
    const diff = Math.max(...vals.map(v => v[1])) - Math.min(...vals.map(v => v[1]));
    const lvl = diff <= 3 ? ['ALTA', 'var(--lime)'] : diff <= 6 ? ['MEDIA', 'var(--w4)'] : ['BAJA', 'var(--w6)'];
    const cols = { AROME: '#C6F432', 'ICON-EU': '#33D1E0', ECMWF: '#FFC93C' };
    const html = vals.map(v => `<div class="m"><span>${v[0]}</span><div class="t"><i style="left:calc(${Math.min(v[1], 35) / 35 * 100}% - 7px);background:${cols[v[0]]}"></i></div><b>${L.r0(v[1])} kn</b></div>`).join('') + `<div class="mono agl" style="color:${lvl[1]}">● ${lvl[0]} · diferencia de ${L.r0(diff)} kn a las ${L.hh(peak.t)} h</div>`;
    box.forEach(b => b.innerHTML = html);
  } catch { box.forEach(b => b.innerHTML = '<p class="lead small">No hay datos de varios modelos para este punto.</p>'); }
}

// ---------- home: el mar más cercano a ti ----------
if (document.body.classList.contains('home') && DATA?.m) {
  const src = $('[data-slot="src"] span'), gbtn = $('[data-geo]');
  let SEC = null;
  async function show(slug, label, why) {
    if (slug === S.M?.slug) { src.textContent = label; return; }
    try {
      SEC = SEC || (await import(`./sections.js?v=${window.SN?.v || ''}`)).makeSections(B);
      const M = await (await fetch(`${B}/data/m/${slug}.json?v=${window.SN?.v || ''}`)).json();
      const m = { ...M, a: L.analyse(M.raw, M.orient, new Date(), M.ccaa) };
      if (!m.a?.now) return;
      $('[data-slot="live"]').innerHTML = SEC.liveCard(m, { h: 'h2' });
      $('[data-slot="window"]').innerHTML = SEC.windowCard(m);
      $('[data-slot="sun"]').innerHTML = SEC.sunCard(m);
      $('[data-slot="sea"]').innerHTML = SEC.seaCard(m);
      $$('[data-slot="fname"]').forEach(e => e.textContent = m.name);
      mount(M); drawDays();
      src.textContent = label; document.body.dataset.feat = why;
    } catch (e) { console.warn(e); }
  }
  async function nearest(la, lo) { const I = await loadIdx(); return I.c.reduce((b, c) => { const d = (c.lat - la) ** 2 + ((c.lon - lo) * Math.cos(la * Math.PI / 180)) ** 2; return d < b[0] ? [d, c] : b; }, [1e9, null]); }
  function geo(manual) {
    if (!navigator.geolocation) { if (manual) gbtn.textContent = 'Tu navegador no permite la ubicación'; return; }
    if (manual) gbtn.textContent = 'Buscando tu ubicación…';
    navigator.geolocation.getCurrentPosition(async p => {
      const { latitude: la, longitude: lo } = p.coords; const [d2, c] = await nearest(la, lo);
      const km = Math.round(Math.sqrt(d2) * 111);
      store.set('sn-geo', { slug: c.slug, t: Date.now() });
      await show(c.slug, `Más cerca de ti: ${c.name}${km > 2 ? ` · a ${km} km` : ''}`, 'geo'); gbtn.hidden = true;
    }, err => { if (err.code === 1) store.set('sn-geo-no', 1); if (manual) gbtn.textContent = 'No has dado permiso de ubicación'; fallback(); }, { timeout: 8000, maximumAge: 30 * 60e3 });
  }
  function fallback() {
    const last = store.get('sn-last', null), fav = store.get('sn-fav', [])[0], g = store.get('sn-geo', null);
    if (g && Date.now() - g.t < 30 * 864e5) return loadIdx().then(I => { const c = I.bySlug[g.slug]; if (c) show(c.slug, `Tu zona: ${c.name}`, 'geo-cache'); });
    if (fav) return show(fav.slug, `Tu spot guardado: ${fav.name}`, 'fav');
    if (last) return loadIdx().then(I => { const c = I.bySlug[last]; if (c) show(c.slug, `Tu último spot: ${c.name}`, 'last'); });
  }
  gbtn?.addEventListener('click', () => { store.set('sn-geo-no', 0); geo(true); });
  (async () => {
    let st = 'prompt'; try { st = (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { }
    if (st === 'denied' || store.get('sn-geo-no', 0)) return fallback();
    fallback(); geo(false);
  })();
}

// ---------- consentimiento de cookies (modo de consentimiento de Google) ----------
{
  const box = $('#cookies');
  const set = v => { try { localStorage.setItem('sn-consent', v); } catch { } if (window.gtag) gtag('consent', 'update', { analytics_storage: v }); box.hidden = true; if (v === 'granted') (window.dataLayer = window.dataLayer || []).push({ event: 'consent_granted' }); };
  let cur = null; try { cur = localStorage.getItem('sn-consent'); } catch { }
  if (box && !cur) box.hidden = false;
  $$('[data-consent]').forEach(b => b.addEventListener('click', () => set(b.dataset.consent)));
  $$('[data-cookies]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); box.hidden = false; }));
}
