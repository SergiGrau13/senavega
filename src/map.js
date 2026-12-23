// Se Navega · mapa de viento en directo (Leaflet + partículas en canvas)
import * as L from './lib.js';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const B = window.SN?.base || '';
const DATA = JSON.parse($('#sn-data').textContent);
const M = DATA.m, R = M.raw, NEAR = DATA.near || [];
const tz = R.tz || 'Europe/Madrid';
const LF = window.L;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = $('#lmap'), cv = $('#wcanvas');
if (!LF || !el) throw new Error('Leaflet no disponible');

const map = LF.map(el, { zoomControl: false, attributionControl: true, scrollWheelZoom: innerWidth >= 1100 }).setView([M.lat + (innerWidth >= 1100 ? 0 : .02), M.lon - (innerWidth >= 1100 ? .12 : 0)], innerWidth >= 1100 ? 11 : 11);
const ATT = { osm: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', om: 'datos <a href="https://open-meteo.com/">Open-Meteo</a>' };
const BASES = {
  mapa: LF.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'darktiles', attribution: `${ATT.osm} · ${ATT.om}` }),
  sat: LF.tileLayer('https://www.ign.es/wmts/pnoa-ma?request=GetTile&service=WMTS&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&format=image/jpeg&tilematrixset=GoogleMapsCompatible&TileMatrix={z}&TileRow={y}&TileCol={x}', { maxZoom: 19, maxNativeZoom: 19, className: 'sattiles', attribution: `Ortofoto PNOA cedida por © <a href="https://www.ign.es">Instituto Geográfico Nacional</a> · ${ATT.om}` })
};
map.createPane('chart'); map.getPane('chart').style.zIndex = 420;
const CHART = LF.layerGroup([
  LF.tileLayer.wms('https://ows.emodnet-bathymetry.eu/wms', { pane: 'chart', layers: 'emodnet:mean_multicolour', format: 'image/png', transparent: true, version: '1.1.1', opacity: .42, className: 'bathy', attribution: 'Batimetría <a href="https://emodnet.ec.europa.eu/en/bathymetry">EMODnet</a>' }),
  LF.tileLayer.wms('https://ows.emodnet-bathymetry.eu/wms', { pane: 'chart', layers: 'emodnet:contours', format: 'image/png', transparent: true, version: '1.1.1', opacity: .9 }),
  LF.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', { pane: 'chart', maxZoom: 18, attribution: 'Balizas © <a href="https://www.openseamap.org">OpenSeaMap</a>' })
]);
const pref = (() => { try { return JSON.parse(localStorage.getItem('sn-maplayers')) || {}; } catch { return {}; } })();
let base = BASES[pref.base] ? pref.base : 'mapa', chartOn = !!pref.chart;
BASES[base].addTo(map); if (chartOn) CHART.addTo(map);

// ---------- estado ----------
const A = L.analyse(R, M.orient, new Date(), M.ccaa);
let k = A.i0, layer = 'ws';
const N = R.t.length;
const offs = n => n.t0 ? Math.round((Date.parse(n.t0) - Date.parse(R.t[0])) / 3600e3) : 0;
const val = (n, key, i) => { const a = n[key]; if (!a) return null; if (key === 'wh' || key === 'sst') return a[i] ?? null; const j = i - offs(n); return a[j] ?? null; };

// ---------- marcadores ----------
const pts = [{ ...M, sel: true, ws: R.ws, wg: R.wg, wd: R.wd, wh: R.mt?.wh, sst: R.mt?.sst, t0: R.t[0] }, ...NEAR];
const unit = { ws: 'kn', wg: 'kn', wh: 'm', sst: '°C' };
const colFor = (key, v) => v == null ? '#33474D' : key === 'wh' ? ['#1d5f6e', '#2a8fa3', '#33D1E0', '#9cf0f7', '#ffffff'][Math.min(4, Math.floor(v / .6))] : key === 'sst' ? (v < 14 ? '#2FB5C9' : v < 18 ? '#3DDC97' : v < 22 ? '#FFC93C' : '#FF8A3D') : L.col(v);
const fmtV = (key, v) => v == null ? '–' : key === 'wh' ? L.fmt1(v) : L.r0(v);
const markers = pts.map(p => {
  const m = LF.marker([p.lat, p.lon], { icon: LF.divIcon({ className: 'mkw', html: '', iconSize: [0, 0] }), keyboard: true, title: p.name }).addTo(map);
  if (!p.sel) m.on('click', () => { location.href = `${B}/viento/${p.slug}/`; });
  return { p, m };
});
function drawMarkers() {
  markers.forEach(({ p, m }) => {
    const v = val(p, layer, k), d = val(p, 'wd', k), c = colFor(layer, v), arrow = (layer === 'ws' || layer === 'wg') && d != null;
    m.setIcon(LF.divIcon({
      className: 'mkw', iconSize: [0, 0],
      html: `<div class="mk ${p.sel ? 'sel' : ''}" style="--c:${c}">${arrow ? `<i class="mkd" style="transform:rotate(${d + 180}deg)"></i>` : ''}<span class="${L.dark(layer === 'wh' || layer === 'sst' ? 99 : v) ? '' : 'lt'}">${fmtV(layer, v)}</span></div><b class="mkn">${L.esc(p.name)}</b>`
    }));
  });
}

// ---------- rejilla de viento (se pide desde el navegador del visitante) ----------
let grid = null;
async function loadGrid() {
  const lats = [], lons = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { lats.push((M.lat + i * .055).toFixed(3)); lons.push((M.lon + j * .075).toFixed(3)); }
  const ck = `sn-grid-${M.id}-${A.key.slice(0, 13)}`;
  try { const c = JSON.parse(sessionStorage.getItem(ck)); if (c) return c; } catch { }
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lons.join(',')}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kn&timezone=${encodeURIComponent(tz)}&forecast_days=5`);
    if (!r.ok) throw 0; const j = await r.json(); const arr = Array.isArray(j) ? j : [j];
    const g = arr.map((d, i) => ({ lat: +lats[i], lon: +lons[i], t0: d.hourly.time[0], ws: d.hourly.wind_speed_10m, wd: d.hourly.wind_direction_10m, wg: d.hourly.wind_gusts_10m }));
    try { sessionStorage.setItem(ck, JSON.stringify(g)); } catch { }
    return g;
  } catch { return pts.map(p => ({ lat: p.lat, lon: p.lon, t0: p.t0, ws: p.ws, wd: p.wd, wg: p.wg })); }
}

// ---------- partículas ----------
const wpane = map.createPane('wind'); wpane.style.zIndex = 450; wpane.style.pointerEvents = 'none'; wpane.appendChild(cv);
const ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), field = null, parts = [], moving = false, raf = 0;
const CELL = 14;
function size() { const r = el.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); LF.DomUtil.setPosition(cv, map.containerPointToLayerPoint([0, 0])); }
function buildField() {
  if (!grid) return;
  const key = layer === 'wg' ? 'wg' : 'ws';
  const G = grid.map(g => { const p = map.latLngToContainerPoint([g.lat, g.lon]); const j = k - (g.t0 ? Math.round((Date.parse(g.t0) - Date.parse(R.t[0])) / 3600e3) : 0); const s = g[key]?.[j], d = g.wd?.[j]; if (s == null || d == null) return null; const th = (d + 180) * Math.PI / 180; return { x: p.x, y: p.y, s, u: Math.sin(th), v: -Math.cos(th) }; }).filter(Boolean);
  if (!G.length) { field = null; return; }
  const cols = Math.ceil(W / CELL) + 1, rows = Math.ceil(H / CELL) + 1; const f = new Float32Array(cols * rows * 3);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * CELL, y = r * CELL; let sw = 0, su = 0, sv = 0, ss = 0;
    for (const g of G) { const d2 = (g.x - x) ** 2 + (g.y - y) ** 2 + 400; const w = 1 / (d2 * d2); sw += w; su += g.u * w; sv += g.v * w; ss += g.s * w; }
    const o = (r * cols + c) * 3; f[o] = su / sw; f[o + 1] = sv / sw; f[o + 2] = ss / sw;
  }
  field = { f, cols, rows };
}
const at = (x, y) => { if (!field || x < 0 || y < 0 || x >= W || y >= H) return null; const c = Math.round(x / CELL), r = Math.round(y / CELL); const o = (r * field.cols + c) * 3; return [field.f[o], field.f[o + 1], field.f[o + 2]]; };
const seed = () => ({ x: Math.random() * W, y: Math.random() * H, age: Math.random() * 80 | 0 });
function resetParts() { const n = Math.min(innerWidth >= 1100 ? 2600 : 1100, Math.round(W * H / 220)); parts = Array.from({ length: n }, seed); ctx.clearRect(0, 0, W, H); }
const COLS = L.C;
function frame() {
  raf = requestAnimationFrame(frame);
  if (moving || !field || layer === 'wh' || layer === 'sst') return;
  ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = 'rgba(0,0,0,.9)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  const buckets = COLS.map(() => []);
  for (const p of parts) {
    const v = at(p.x, p.y); if (!v || p.age > 90) { Object.assign(p, seed(), { age: 0 }); continue; }
    const sp = .35 + v[2] * .07; const nx = p.x + v[0] * sp, ny = p.y + v[1] * sp;
    const ci = v[2] < 8 ? 0 : v[2] < 12 ? 1 : v[2] < 16 ? 2 : v[2] < 20 ? 3 : v[2] < 25 ? 4 : v[2] < 30 ? 5 : v[2] < 35 ? 6 : 7;
    buckets[ci].push(p.x, p.y, nx, ny); p.x = nx; p.y = ny; p.age++;
  }
  ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  buckets.forEach((b, i) => { if (!b.length) return; ctx.strokeStyle = COLS[i]; ctx.globalAlpha = .9; ctx.beginPath(); for (let j = 0; j < b.length; j += 4) { ctx.moveTo(b[j], b[j + 1]); ctx.lineTo(b[j + 2], b[j + 3]); } ctx.stroke(); });
  ctx.globalAlpha = 1;
}
function drawStatic() { // sin animación: flechas fijas
  ctx.clearRect(0, 0, W, H); if (!field || layer === 'wh' || layer === 'sst') return;
  for (let y = 20; y < H; y += 46) for (let x = 20; x < W; x += 46) { const v = at(x, y); if (!v) continue; ctx.strokeStyle = L.col(v[2]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - v[0] * 10, y - v[1] * 10); ctx.lineTo(x + v[0] * 10, y + v[1] * 10); ctx.stroke(); }
}
function refresh() { size(); buildField(); if (reduce) drawStatic(); else resetParts(); }
map.on('movestart zoomstart', () => { moving = true; ctx.clearRect(0, 0, W, H); });
map.on('moveend zoomend', () => { moving = false; refresh(); });
addEventListener('resize', () => { map.invalidateSize(); refresh(); });

// ---------- tiempo ----------
const range = $('#trange'), when = $('#when');
function setHour(i) {
  k = Math.max(0, Math.min(N - 1, i)); range.value = k; $('#cells').style.setProperty('--p', `calc(${(k + .5) / N * 100}% - 1.5px)`);
  const t = R.t[k], d = L.dayName(t);
  when.innerHTML = `${d.dow} ${L.hh(t)}:00<small>${k === A.i0 ? 'ahora' : (k > A.i0 ? '+' : '') + (k - A.i0) + ' h'}</small>`;
  const h = A.hours[k]; const bk = $('[data-k="bigk"]');
  if (bk && h) bk.innerHTML = `${L.arrow(h.wd, 22, '#C6F432')}<div><b>${L.r0(h.ws)}</b><small>kn ${L.dir16(h.wd)}<br>rachas ${L.r0(h.wg)}</small></div>`;
  drawMarkers(); buildField(); if (reduce) drawStatic();
}
range.addEventListener('input', () => setHour(+range.value));
let timer = null;
$('#play').addEventListener('click', e => {
  const b = e.currentTarget;
  if (timer) { clearInterval(timer); timer = null; b.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 1.5l7 4.5-7 4.5z" fill="#06141A"/></svg>'; b.setAttribute('aria-label', 'Reproducir'); return; }
  b.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="#06141A"/></svg>'; b.setAttribute('aria-label', 'Pausa');
  timer = setInterval(() => setHour(k + 1 >= N ? A.i0 : k + 1), 700);
});

// ---------- fondo y carta náutica ----------
const lp = $('#lpanel');
const saveL = () => { try { localStorage.setItem('sn-maplayers', JSON.stringify({ base, chart: chartOn })); } catch { } };
const syncL = () => { $$('[data-base]').forEach(b => b.classList.toggle('on', b.dataset.base === base)); const c = $('[data-chart]'); if (c) { c.classList.toggle('on', chartOn); c.setAttribute('aria-pressed', chartOn); } $('#chartlegend')?.toggleAttribute('hidden', !chartOn); el.classList.toggle('is-sat', base === 'sat'); };
$('#lbtn')?.addEventListener('click', () => { lp.hidden = !lp.hidden; $('#lbtn').setAttribute('aria-expanded', !lp.hidden); });
$$('[data-base]').forEach(b => b.addEventListener('click', () => { if (b.dataset.base === base) return; map.removeLayer(BASES[base]); base = b.dataset.base; BASES[base].addTo(map); saveL(); syncL(); }));
$('[data-chart]')?.addEventListener('click', () => { chartOn = !chartOn; chartOn ? CHART.addTo(map) : map.removeLayer(CHART); saveL(); syncL(); });
syncL();

// ---------- capas ----------
const LG = { ws: ['kn', '35'], wg: ['kn', '35'], wh: ['m', '3'], sst: ['°C', '26'] };
$$('[data-layer]').forEach(b => b.addEventListener('click', () => {
  layer = b.dataset.layer; $$('[data-layer]').forEach(x => x.classList.toggle('on', x === b));
  $('[data-k="lgu"]').textContent = LG[layer][0]; $('[data-k="lgmax"]').textContent = LG[layer][1];
  $('.vlegend').classList.toggle('sea', layer === 'wh' || layer === 'sst');
  drawMarkers(); refresh();
}));
$$('[data-zoom]').forEach(b => b.addEventListener('click', () => b.dataset.zoom > 0 ? map.zoomIn() : map.zoomOut()));

// ---------- tooltip ----------
const tip = $('#tip');
map.on('click', e => {
  if (!grid) return; const key = layer === 'wg' ? 'wg' : 'ws';
  let sw = 0, ss = 0, sg = 0, su = 0, sv = 0;
  for (const g of grid) { const j = k - (g.t0 ? Math.round((Date.parse(g.t0) - Date.parse(R.t[0])) / 3600e3) : 0); const s = g.ws?.[j], gg = g.wg?.[j], d = g.wd?.[j]; if (s == null) continue; const d2 = (g.lat - e.latlng.lat) ** 2 + ((g.lon - e.latlng.lng) * .75) ** 2 + 1e-5; const w = 1 / (d2 * d2); sw += w; ss += s * w; sg += (gg ?? s) * w; const th = d * Math.PI / 180; su += Math.sin(th) * w; sv += Math.cos(th) * w; }
  if (!sw) return; const dir = (Math.atan2(su, sv) * 180 / Math.PI + 360) % 360;
  const km = Math.round(LF.latLng(M.lat, M.lon).distanceTo(e.latlng) / 1000);
  tip.hidden = false; tip.innerHTML = `<span class="mist">Punto del mapa · ${km} km</span><br><b>${L.r0(ss / sw)}</b> kn <span class="mist">· rachas ${L.r0(sg / sw)} · ${L.dir16(dir)}</span>`;
  const p = e.containerPoint; tip.style.left = Math.min(W - 200, p.x + 12) + 'px'; tip.style.top = Math.max(60, p.y - 60) + 'px';
  clearTimeout(tip._t); tip._t = setTimeout(() => tip.hidden = true, 4000);
});

// ---------- mi ubicación ----------
$('#locbtn').addEventListener('click', () => {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(async p => {
    const { latitude: la, longitude: lo } = p.coords;
    const d = await (await fetch(`${B}/data/search.json`)).json();
    const best = d.c.reduce((b, c) => { const dd = (c[5] - la) ** 2 + ((c[6] - lo) * Math.cos(la * Math.PI / 180)) ** 2; return dd < b[0] ? [dd, c] : b; }, [1e9, null])[1];
    if (best && best[1] !== M.slug) location.href = `${B}/viento/${best[1]}/`; else map.setView([la, lo], 12);
  });
});

// ---------- arranque ----------
setHour(A.i0); size();
grid = await loadGrid(); refresh(); if (!reduce) frame();
