// Genera la web estática en dist/ a partir de data/ y .cache/snapshot.json
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import * as topo from 'topojson-client';
import * as d3 from 'd3-geo';
import * as L from '../src/lib.mjs';
import { GUIDES } from '../src/guides.mjs';
const require = createRequire(import.meta.url);
const dcp = require('./dcp.cjs');

const BASE = (process.env.BASE_PATH ?? '/senavega').replace(/\/$/, '');
const SITE = (process.env.SITE_URL || 'https://sergigrau13.github.io/senavega').replace(/\/$/, '');
const OUT = 'dist';
const u = p => `${BASE}${p}`;
const abs = p => `${SITE}${p}`;
const { esc, col, r0, fmt1, dir16, arrow } = L;

const munis = JSON.parse(fs.readFileSync('data/municipios.json'));
const spots = JSON.parse(fs.readFileSync('data/spots.json'));
const interior = JSON.parse(fs.readFileSync('data/interior.json'));
const snap = JSON.parse(fs.readFileSync('.cache/snapshot.json'));
const NOW = new Date();
const slugify = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- datos analizados ----------
const byName = Object.fromEntries(munis.map(m => [m.name, m]));
const spotOf = {}; spots.forEach(s => { const m = byName[s.muni]; if (!m) return; (spotOf[m.id] = spotOf[m.id] || []).push(s); });
munis.forEach(m => {
  m.raw = snap.m[m.id];
  m.a = m.raw && m.raw.t ? L.analyse(m.raw, m.orient, NOW, m.ccaa) : null;
  m.rslug = slugify(m.ccaa);
  m.famous = spotOf[m.id]?.[0]?.spot === m.name || !!spotOf[m.id]?.some(s => s.about);
  m.about = spotOf[m.id]?.find(s => s.about)?.about;
  m.aliases = (spotOf[m.id] || []).map(s => s.spot).filter(s => s !== m.name);
});
const live = munis.filter(m => m.a && m.a.now && m.a.now.ws != null);
const dist = (a, b) => d3.geoDistance([a.clon, a.clat], [b.clon, b.clat]) * 6371;
munis.forEach(m => { m.near = munis.filter(o => o !== m).map(o => ({ o, d: dist(m, o) })).sort((x, y) => x.d - y.d).slice(0, 6); });
const REG = [...new Set(munis.map(m => m.ccaa))].sort((a, b) => munis.filter(m => m.ccaa === b).length - munis.filter(m => m.ccaa === a).length);
const famousList = spots.filter(s => s.about).map(s => byName[s.muni]).filter((m, i, a) => m && a.indexOf(m) === i);
const top5 = [...live].filter(m => m.a.now.ws <= 45).sort((a, b) => b.a.now.ws - a.a.now.ws).slice(0, 5);
const featured = (() => {
  const ok = famousList.filter(m => m.a?.now?.ok).sort((a, b) => Math.abs(18 - a.a.now.ws) - Math.abs(18 - b.a.now.ws));
  if (ok.length) return ok[0];
  const any = live.filter(m => m.a.now.ok).sort((a, b) => Math.abs(18 - a.a.now.ws) - Math.abs(18 - b.a.now.ws));
  return any[0] || byName['Vilassar de Mar'] || live[0];
})();
const updatedTxt = (() => { const d = new Date(snap.updated); return new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d); })();
const MODELTXT = 'Open-Meteo · mejor modelo disponible (AROME, ICON, ECMWF)';

// ---------- plantilla ----------
const MARK = n => `<svg width="${n}" height="${n}" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="10" fill="#C6F432"/><path d="M16 6v19H8z" fill="#06141A"/><path d="M18 9c5 3 8 9 7 16h-7z" fill="#06141A" opacity=".55"/><path d="M6 28c3-2 6 2 9 0s6-2 9 0 4 1 4 0" stroke="#06141A" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const ICON_SEARCH = c => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>`;
function page({ title, desc, path: p, body, jsonld = [], extraHead = '', cls = '' }) {
  return `<!DOCTYPE html>
<html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(p)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${abs(p)}"><meta property="og:locale" content="es_ES">
<meta name="theme-color" content="#06141A">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(MARK(34))}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${u('/assets/styles.css')}?v=${BUILD}">
${extraHead}
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head><body class="${cls}">
<header class="top">
  <a class="logo" href="${u('/')}" aria-label="Se Navega, inicio">${MARK(34)}se<b>navega</b></a>
  <nav class="main" aria-label="Principal"><a href="${u('/')}">Previsión</a><a href="${u('/mapa-viento-espana/')}">Mapa de viento</a><a href="${u('/municipios/')}">Municipios</a><a href="${u('/guias/')}">Guías</a></nav>
  <div class="hbtns">
    <button class="ibtn dt-only mis" id="favbtn" type="button">★ Mis spots</button>
    <button class="ibtn" id="searchbtn" type="button" aria-label="Buscar municipio">${ICON_SEARCH('#EAF4F4')}</button>
    <button class="ibtn mob-only" id="menubtn" type="button" aria-label="Menú"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EAF4F4" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg></button>
  </div>
</header>
<div class="mnav" id="mnav" hidden><a href="${u('/')}">Previsión</a><a href="${u('/mapa-viento-espana/')}">Mapa de viento</a><a href="${u('/municipios/')}">Municipios</a><a href="${u('/guias/')}">Guías</a><a href="#" data-fav>★ Mis spots</a></div>
${body}
${footer()}
<div class="sov" id="sov" hidden>
  <div class="sbox">
    <div class="sbar"><label class="in">${ICON_SEARCH('#4c6168')}<input id="sq" type="search" placeholder="Busca tu municipio o playa…" autocomplete="off" aria-label="Buscar municipio o playa"></label><button class="x" id="sclose" type="button">Cerrar</button></div>
    <button class="loc" id="sloc" type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6F432" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>Usar mi ubicación: costa más cercana</button>
    <div id="sres" class="sres"></div>
  </div>
</div>
<script>window.SN={base:${JSON.stringify(BASE)},v:${JSON.stringify(BUILD)}};</script>
<script type="module" src="${u('/assets/app.js')}?v=${BUILD}"></script>
</body></html>`;
}
function footer() {
  const top = famousList.slice(0, 6);
  return `<footer class="foot"><div class="fwrap">
  <div><a class="logo" href="${u('/')}">${MARK(30)}se<b>navega</b></a><p class="lead small">¿Se navega hoy? Viento y olas en todos los municipios de costa de España.</p></div>
  <div class="fcols">
    <div><h4>Top spots</h4>${top.map(m => `<a href="${u(`/viento/${m.slug}/`)}">Viento en ${esc(m.aliases[0] && m.aliases[0] !== m.name && !m.famous ? m.aliases[0] : m.name)}</a>`).join('')}</div>
    <div><h4>Regiones</h4>${REG.map(r => `<a href="${u(`/region/${slugify(r)}/`)}">${esc(r)}</a>`).join('')}</div>
    <div><h4>Guías</h4>${GUIDES.map(g => `<a href="${u(`/guias/${g.slug}/`)}">${esc(g.short)}</a>`).join('')}</div>
    <div><h4>Proyecto</h4><a href="${u('/mapa-viento-espana/')}">Mapa de viento de España</a><a href="${u('/municipios/')}">Todos los municipios</a><a href="${u('/guias/modelos-y-metodologia/')}">Modelos y metodología</a></div>
  </div></div>
  <div class="legal">Datos meteorológicos y marinos: <a href="https://open-meteo.com/" rel="noopener">Open-Meteo</a> (CC BY 4.0), con modelos AROME (Météo-France), ICON (DWD) y ECMWF. Mapas © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a> y © <a href="https://carto.com/attributions" rel="noopener">CARTO</a>. Límites municipales: IGN. Previsión orientativa: comprueba siempre las condiciones reales antes de entrar al agua. Actualizado ${esc(updatedTxt)}. © ${NOW.getFullYear()} Se Navega.</div>
</footer>`;
}
const BUILD = NOW.getTime().toString(36);

// ---------- piezas ----------
const ticker = () => `<div class="ticker" aria-label="Viento ahora en los spots con más viento"><div class="row"><span class="live">● AHORA</span>${[...live].sort((a, b) => b.a.now.ws - a.a.now.ws).slice(0, 16).map(m => `<a href="${u(`/viento/${m.slug}/`)}">${esc(m.name.toUpperCase())}<b>${r0(m.a.now.ws)} kn</b>${dir16(m.a.now.wd)}</a>`).join('')}</div></div>`;
const chipM = m => `<a class="chip" href="${u(`/viento/${m.slug}/`)}"><i class="dot" style="background:${col(m.a?.now?.ws)}"></i>${esc(m.aliases.find(a => ['Pozo Izquierdo', 'El Médano', 'Corralejo', 'Costa Calma', 'Caleta de Famara', 'El Palmar', 'La Manga'].includes(a)) || m.name)} <b class="kn">${r0(m.a?.now?.ws)}</b></a>`;
const nameOf = m => esc(m.name);
const crumb = m => `<nav class="crumb" aria-label="Ruta"><a href="${u('/')}">INICIO</a> › <a href="${u(`/region/${m.rslug}/`)}">${esc(m.ccaa.toUpperCase())}</a> › ${esc(m.prov.toUpperCase())}</nav>`;
const mdata = m => ({ id: m.id, name: m.name, slug: m.slug, lat: m.lat, lon: m.lon, orient: m.orient, ccaa: m.ccaa, raw: m.raw });

function liveCard(m, { link = true, h = 'div' } = {}) {
  const a = m.a; const n = a.now; const v = L.verdict(a);
  return `<article class="card live-card" data-live="${m.id}">
  <div class="live-head"><div><div class="crumb">${esc(m.ccaa.toUpperCase())} › ${esc(m.prov.toUpperCase())}</div><${h} class="spotname">${link ? `<a href="${u(`/viento/${m.slug}/`)}">${nameOf(m)}</a>` : nameOf(m)}</${h}><div class="upd">${m.orient != null ? `Playa orientada al ${dir16(m.orient)} (${m.orient}°)` : 'Costa'} · ${esc(MODELTXT)}</div></div><span class="badge">● ${hhNow(a)} H</span></div>
  <div class="dialwrap" data-k="dial">${L.dial(n.ws, n.wg, n.wd, m.orient, 300, m.ccaa)}</div>
  ${m.orient != null ? `<div class="maplegend center"><span><i class="dot" style="background:#3DDC97"></i> onshore</span><span><i class="dot" style="background:#FFC93C"></i> side-shore</span><span><i class="dot" style="background:#FF4D6D"></i> offshore (terral)</span></div>` : ''}
  <div class="minis" data-k="minis">${L.liveMinis(a)}</div>
  <div class="verdict v-${v.cls}" data-k="verdict"><div class="t"><b>${esc(v.t)}${v.cls === 'ok' ? ' ✓' : ''}</b>${n.sh ? `<span class="badge">${esc(L.SHORE_TXT[n.sh].split(' (')[0].toUpperCase())}</span>` : ''}</div><p>${esc(v.p)}</p>
  <div class="sports">${L.sportsHtml(n.ws)}</div></div>
  ${link ? `<a class="btn1 full" href="${u(`/viento/${m.slug}/`)}">Ver previsión y mapa de ${nameOf(m)} →</a>` : ''}
</article>`;
}
const hhNow = a => L.hh(a.now.t);

function windowCard(m) {
  const w = m.a.today.best; const hs = m.a.hours;
  if (!w) { const nb = m.a.days.find(d => d.best && d !== m.a.today); return `<div class="window none"><div><small>MEJOR VENTANA HOY</small><b>Sin ventana navegable</b><small>${nb ? `Próxima: ${nb.dow} ${L.hh(hs[nb.best.a].t)}–${String(+L.hh(hs[nb.best.b].t) + 1).padStart(2, '0')} h` : 'Sin ventanas en 5 días'}</small></div></div>`; }
  const sel = hs.slice(w.a, w.b + 1); const avg = sel.reduce((s, h) => s + h.ws, 0) / sel.length;
  return `<div class="window"><div><small>MEJOR VENTANA HOY</small><b>${L.hh(hs[w.a].t)}:00 – ${String(+L.hh(hs[w.b].t) + 1).padStart(2, '0')}:00</b><small>${esc(L.localWind(sel[0].wd, m.ccaa) || dir16(sel[0].wd))} ${dir16(sel[0].wd)} · ${w.n} h</small></div><div class="big">${r0(avg)}<u>kn medios</u></div></div>`;
}
function hourlyBlock(m, { title = true } = {}) {
  const a = m.a;
  const tabs = a.days.map((d, i) => `<button type="button" class="${i === a.days.indexOf(a.today) ? 'on' : ''}" data-day="${i}">${i === a.days.indexOf(a.today) ? 'Hoy' : d.dow + ' ' + d.dm.split(' ')[0]}</button>`).join('');
  const rows = a.today.hours.filter((_, i) => i >= 6).map(h => `<tr><td>${L.hh(h.t)}:00</td><td>${r0(h.ws)}</td><td>${r0(h.wg)}</td><td>${dir16(h.wd)}</td><td>${h.ok ? 'Sí' : 'No'}</td></tr>`).join('');
  return `<div class="ctrl"><div class="seg" data-models role="group" aria-label="Modelo"><button class="on" data-m="best_match">Auto</button><button data-m="meteofrance_arome_france_hd">AROME</button><button data-m="ecmwf_ifs025">ECMWF</button><button data-m="icon_eu">ICON-EU</button></div>
  <div class="seg" data-step role="group" aria-label="Intervalo"><button class="on" data-s="1">1 h</button><button data-s="3">3 h</button></div></div>
  <div class="seg days-tabs" data-days role="group" aria-label="Día">${tabs}</div>
  <div class="card chartcard"><div class="hd"><div><div class="eyebrow sm" data-k="chartday">${a.today.dow} ${a.today.dm} · nudos</div><div class="legend"><span><i style="background:var(--foam)"></i>Viento medio</span><span><i style="background:var(--kite)"></i>Rachas</span></div></div><div class="mono mx2" data-k="chartmax">máx <b>${r0(a.today.mx)}</b></div></div>
  <div class="chart" data-k="chart"><noscript><p class="lead small pad">Activa JavaScript para ver el gráfico. Datos en la tabla.</p></noscript></div>
  <div class="scale">${L.C.map(c => `<div style="background:${c}"></div>`).join('')}</div><div class="scalelab"><span>0</span><span>8</span><span>12</span><span>16</span><span>20</span><span>25</span><span>30</span><span>35+ kn</span></div>
  <details class="dtable"><summary>Tabla de datos de hoy</summary><table><thead><tr><th>Hora</th><th>Viento (kn)</th><th>Rachas (kn)</th><th>Dirección</th><th>Navegable</th></tr></thead><tbody>${rows}</tbody></table></details>
  </div>`;
}
function sunCard(m) {
  const s = m.a.today.sun || []; const h = m.a.now;
  return `<div class="card sea"><div class="eyebrow">Sol y luz</div><div class="seagrid">
  <div class="mini"><small>Amanecer</small><b>${s[0] ? s[0].slice(11, 16) : '–'}</b></div><div class="mini"><small>Atardecer</small><b>${s[1] ? s[1].slice(11, 16) : '–'}</b></div>
  <div class="mini"><small>Nubes</small><b>${r0(h.cc)}<u>%</u></b></div><div class="mini"><small>Lluvia</small><b>${fmt1(h.pr)}<u>mm</u></b></div></div>
  <div class="agree"><div class="eyebrow" style="margin-top:18px">Fiabilidad · acuerdo entre modelos</div><div data-k="agree"><p class="lead small">Comparando AROME, ICON-EU y ECMWF…</p></div></div></div>`;
}
function seaCard(m) {
  const s = m.a.mar;
  if (!s || s.wh == null) return `<div class="card sea"><div class="eyebrow">Estado del mar</div><p class="lead small" style="margin-top:10px">Sin cobertura del modelo marino en este punto.</p></div>`;
  const ws = sizes => sizes;
  const wet = L.wetsuit(s.sst); const feel = m.a.now.ta != null && m.a.now.ws != null ? Math.round(13.12 + .6215 * m.a.now.ta - 11.37 * Math.pow(m.a.now.ws * 1.852, .16) + .3965 * m.a.now.ta * Math.pow(m.a.now.ws * 1.852, .16)) : null;
  return `<div class="card sea"><div class="eyebrow">Estado del mar · ahora</div>
  <div class="seatop"><div class="wavebig"><b>${fmt1(s.wh)}</b><span>m de ola</span></div><svg width="120" height="60" viewBox="0 0 120 60" aria-hidden="true"><path d="M0 40 Q15 20 30 40 T60 40 T90 40 T120 40 V60 H0Z" fill="#33D1E0" opacity=".25"/><path d="M0 46 Q15 30 30 46 T60 46 T90 46 T120 46 V60 H0Z" fill="#33D1E0" opacity=".5"/><path d="M0 40 Q15 20 30 40 T60 40 T90 40 T120 40" stroke="#33D1E0" stroke-width="2" fill="none"/></svg></div>
  <div class="seagrid"><div class="mini"><small>Periodo</small><b>${r0(s.wp)}<u>s</u></b></div><div class="mini"><small>Dirección ola</small><b>${dir16(s.wdir)}<u>${r0(s.wdir)}°</u></b></div>
  <div class="mini"><small>Mar de fondo</small><b>${fmt1(s.sh)}<u>m · ${r0(s.sp)} s</u></b></div><div class="mini"><small>Agua</small><b>${fmt1(s.sst)}<u>°C</u></b></div></div>
  <div class="eyebrow" style="margin-top:16px">Altura de ola · próximas 24 h</div><div class="wbars" data-k="waves" data-v="${esc(JSON.stringify(s.next))}"></div>
  ${wet ? `<div class="neo"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#33D1E0" stroke-width="1.8" aria-hidden="true"><path d="M8 3h8l2 5-3 2v11H9V10L6 8z"/></svg><span>Recomendado: <b>${esc(wet)}</b>.${feel != null ? ` Con ${r0(m.a.now.ws)} kn la sensación térmica fuera del agua es de ${feel} °C.` : ''}</span></div>` : ''}</div>`;
}
function daysBlock(m) {
  return `<div class="hours"><span></span><div class="h"><span>00</span><span>03</span><span>06</span><span>09</span><span>12</span><span>15</span><span>18</span><span>21</span></div><span></span></div><div class="days" data-k="days">${L.dayRows(m.a)}</div>`;
}

// ---------- mapa de España (SVG) ----------
const ATLAS = JSON.parse(fs.readFileSync('node_modules/es-atlas/es/autonomous_regions.json'));
const border = topo.feature(ATLAS, ATLAS.objects.border);
const MW = 800, MH = 640;
const proj = dcp.geoConicConformalSpain().fitSize([MW, MH], border);
const gp = d3.geoPath(proj);
const spainPath = gp(border);
const compBorder = proj.getCompositionBorders();
function spainMap({ big = false, labels = true } = {}) {
  let s = `<defs><pattern id="mdots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#EAF4F4" fill-opacity=".09"/></pattern></defs><rect x="-110" y="-10" width="${MW + 230}" height="${MH + 20}" fill="url(#mdots)"/>`;
  s += `<path d="${spainPath}" fill="#1B3943" stroke="rgba(234,244,244,.45)" stroke-width="1"/><path d="${compBorder}" fill="none" stroke="rgba(234,244,244,.25)" stroke-dasharray="4 4"/>`;
  const pts = munis.map(m => ({ m, p: proj([m.lon, m.lat]) })).filter(x => x.p);
  pts.sort((a, b) => (a.m.a?.now?.ws || 0) - (b.m.a?.now?.ws || 0));
  pts.forEach(({ m, p }) => { const k = m.a?.now?.ws; s += `<a href="${u(`/viento/${m.slug}/`)}"><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${big ? 4.2 : 3.6}" fill="${col(k)}" stroke="#06141A" stroke-width=".8"><title>${esc(m.name)}: ${r0(k)} kn ${dir16(m.a?.now?.wd)}</title></circle></a>`; });
  if (labels) {
    const lab = [...famousList.filter(m => m.a), ...top5].filter((m, i, a) => a.indexOf(m) === i).slice(0, 12);
    const used = [];
    lab.forEach(m => { const p = proj([m.lon, m.lat]); if (!p) return; if (used.some(q => Math.abs(q[0] - p[0]) < 60 && Math.abs(q[1] - p[1]) < 16)) return; used.push(p); const k = m.a.now.ws; const left = p[0] > 520 ? false : p[0] < 300;
      s += `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(m.a.now.wd ?? 0) + 180})"><path d="M0 -16 l4 8 h-8z" fill="${col(k)}"/></g><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="7" fill="${col(k)}" stroke="#06141A" stroke-width="1.6"/>`;
      s += `<text x="${(p[0] + (left ? -12 : 12)).toFixed(1)}" y="${(p[1] + 5).toFixed(1)}" text-anchor="${left ? 'end' : 'start'}" class="mlab">${esc(m.aliases.find(a => ['Pozo Izquierdo', 'El Médano', 'Corralejo', 'Costa Calma'].includes(a)) || m.name)} <tspan fill="${col(k)}">${r0(k)}</tspan></text>`; });
  }
  s += `<text x="-60" y="${MH - 150}" class="t12">CANARIAS</text>`;
  return `<svg class="spain" viewBox="-110 -10 ${MW + 230} ${MH + 20}" role="img" aria-label="Mapa de viento actual en la costa de España">${s}</svg>`;
}
const mapLegend = `<div class="maplegend"><span><i class="dot" style="background:${L.C[1]}"></i> &lt;12</span><span><i class="dot" style="background:${L.C[2]}"></i> 12–16</span><span><i class="dot" style="background:${L.C[3]}"></i> 16–20</span><span><i class="dot" style="background:${L.C[4]}"></i> 20–25</span><span><i class="dot" style="background:${L.C[5]}"></i> 25–30</span><span><i class="dot" style="background:${L.C[6]}"></i> 30+ kn</span></div>`;
const rankRow = (m, i) => { const n = m.a.now; return `<a class="rk" href="${u(`/viento/${m.slug}/`)}"><span class="n">${String(i + 1).padStart(2, '0')}</span><div><b>${esc(m.name)}</b><small>${esc(m.prov)} · racha ${r0(n.wg)}${n.ok ? ' · se navega' : ''}</small></div><div class="v">${arrow(n.wd, 16, '#8EA8AF')}<span class="pill" style="background:${col(n.ws)}">${r0(n.ws)} kn</span></div><div class="bar"><i style="width:${Math.min(100, n.ws / 40 * 100)}%;background:${col(n.ws)}"></i></div></a>`; };

// ---------- escribir ----------
const files = {};
const write = (p, html) => { files[p] = html; };

// HOME
{
  const m = featured;
  const faq = [
    ['¿Cuántos nudos hacen falta para hacer kitesurf?', 'A partir de 12–14 nudos con una cometa grande (12–14 m²) para un rider de 75 kg. Entre 16 y 22 nudos es el rango más cómodo; por encima de 25 hace falta cometa pequeña y experiencia.'],
    ['¿Qué modelo meteorológico es más fiable en España?', 'Para el día de hoy y mañana, los modelos de alta resolución como AROME (1,3 km) captan mejor las térmicas y los efectos de la costa. A partir del tercer día suele ser más fiable ECMWF. En cada municipio mostramos cuánto coinciden los modelos.'],
    ['¿Qué es el viento terral u offshore y por qué es peligroso?', 'Es el viento que sopla de tierra hacia el mar. Parece flojo y limpio desde la orilla, pero te aleja de la costa y es racheado. Por eso marcamos «Terral» en rojo y nunca lo damos como navegable.'],
    ['¿Cuál es el mejor spot de kitesurf de España?', 'Tarifa es la referencia por la cantidad de días de viento, pero en Canarias (El Médano, Pozo Izquierdo, Fuerteventura) el alisio sopla casi a diario en verano. El mejor spot hoy es el que tenga viento de mar y entre 15 y 25 nudos: lo verás en el ranking.'],
    ['¿Qué diferencia hay entre viento medio y rachas?', 'El viento medio es la media de 10 minutos; las rachas son los picos. Si las rachas superan en más de un 60 % al viento medio, el día será incómodo y lo marcamos como «racheado».']];
  const body = `<main>
<div class="hero"><svg class="bg" id="flow" preserveAspectRatio="none" aria-hidden="true"></svg>
<div class="wrap in"><div>
<div class="eyebrow"><i></i>¿Se navega hoy? · ${esc(updatedTxt)}</div>
<h1 class="h1">Previsión de viento <span class="l2">y olas en España</span><span class="l3">Para <b>kitesurf, windsurf, wingfoil y windfoil</b>: nudos, rachas, dirección y mar de fondo hora a hora en todos los municipios de costa de España.</span></h1>
<button class="search" type="button" data-open-search>${ICON_SEARCH('#4c6168')}<span>Busca tu municipio o playa…</span><span class="go">Ver viento →</span></button>
<div class="quick">${famousList.slice(0, 7).filter(x => x.a).map(chipM).join('')}</div>
<div class="stats"><div><b>${munis.length}</b><span>municipios de costa</span></div><div><b>4</b><span>modelos meteo</span></div><div><b>1 h</b><span>actualización</span></div></div>
</div>
${liveCard(m, { h: 'h2' })}
</div></div>

<section><div class="wrap"><div class="eyebrow"><i></i>Hora a hora · destacado</div>
<h2 class="sec">Viento hoy en <em>${nameOf(m)}</em></h2>
<p class="lead">Viento medio, rachas y dirección cada hora. La franja resaltada es la mejor ventana para navegar según intensidad, rachas, orientación de la playa y luz.</p>
<div class="secgrid"><div class="c8">${hourlyBlock(m)}</div><div class="c4 side">${windowCard(m)}${sunCard(m)}</div></div></div></section>

<section><div class="wrap"><div class="eyebrow"><i></i>Próximos 5 días</div><h2 class="sec">¿Qué día <em>sopla más</em>?</h2>
<p class="lead">Intensidad cada 3 horas en ${nameOf(m)}, con aviso automático de viento terral según la orientación de la playa.</p>
<div class="secgrid"><div class="c7">${daysBlock(m)}</div><div class="c5">${seaCard(m)}</div></div></div></section>

<section><div class="wrap"><div class="eyebrow"><i></i>Mapa de viento</div><h2 class="sec">España <em>sopla ahora</em></h2>
<p class="lead">Viento actual en toda la costa: cada punto es un municipio con mar. Toca cualquiera para abrir su mapa y su previsión.</p>
<div class="secgrid"><div class="c7"><div class="card mapcard">${spainMap()}${mapLegend}</div></div>
<div class="c5"><div class="eyebrow" style="margin:16px 0 12px">Top 5 · dónde sopla ahora</div><div class="rank">${top5.map(rankRow).join('')}</div><a class="more" href="${u('/mapa-viento-espana/')}">Ver el ranking completo →</a></div></div></div></section>

<section><div class="wrap"><div class="eyebrow"><i></i>Toda la costa</div><h2 class="sec">Viento en cada municipio <em>de costa</em></h2>
<p class="lead">Los ${munis.length} municipios con mar de España tienen su página de previsión. Aquí, los más navegados de cada región.</p>
<div class="regions">${REG.filter(r => munis.filter(x => x.ccaa === r).length > 2).map(r => { const L_ = munis.filter(x => x.ccaa === r && x.a); const pick = [...L_.filter(x => x.famous), ...L_.sort((a, b) => b.a.now.ws - a.a.now.ws)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 7);
    return `<div class="card region"><div class="rh"><h3><a href="${u(`/region/${slugify(r)}/`)}">${esc(r)}</a></h3><span>${munis.filter(x => x.ccaa === r).length} MUNICIPIOS</span></div><ul>${pick.map(x => `<li><a href="${u(`/viento/${x.slug}/`)}"><i class="dot" style="background:${col(x.a.now.ws)}"></i>${esc(x.name)}<em>${r0(x.a.now.ws)}</em></a></li>`).join('')}<li class="all"><a href="${u(`/region/${slugify(r)}/`)}">+ todos los municipios →</a></li></ul></div>`; }).join('')}</div></div></section>

<section><div class="wrap"><div class="eyebrow"><i></i>Guías</div><h2 class="sec">Aprende a <em>leer el viento</em></h2><div class="guides">${GUIDES.slice(0, 4).map(guideCard).join('')}</div></div></section>

<section><div class="wrap"><div class="secgrid nomt"><div class="c5"><div class="eyebrow"><i></i>Cómo funciona</div><h2 class="sec">Una previsión pensada para navegar</h2><div class="card about"><p>Para cada municipio con costa calculamos un punto de previsión en el mar, frente a la playa, y la orientación de la costa. Con eso sabemos si el viento entra de mar, lateral o es terral, y te decimos si se navega, cuándo y con qué talla de material.</p><p>Los datos vienen de Open-Meteo, que combina los mejores modelos para cada zona: AROME de Météo-France a 1,3 km, ICON del servicio alemán y ECMWF. Cataluña se actualiza cada hora y el resto de la costa cada 3 horas.</p></div></div>
<div class="c7"><div class="eyebrow faqe"><i></i>Preguntas frecuentes</div><h2 class="sec">Dudas sobre el viento</h2><div class="faq">${faq.map((q, i) => `<details class="q" ${i ? '' : 'open'}><summary class="qh">${esc(q[0])}<i>+</i></summary><p>${esc(q[1])}</p></details>`).join('')}</div></div></div>
<div class="cta"><div><h2>Que no se te escape ni un día de viento.</h2><p>Guarda tus municipios con ★ y tenlos siempre a un toque desde «Mis spots».</p></div><button class="btn" type="button" data-open-search>Buscar mi spot →</button></div>
</div></section></main>
<script type="application/json" id="sn-data">${JSON.stringify({ m: mdata(m) }).replace(/</g, '\\u003c')}</script>`;
  write('/index.html', page({
    title: '¿Se navega hoy? Previsión de viento y olas en España | Se Navega', desc: `Previsión de viento, rachas y olas hora a hora en los ${munis.length} municipios de costa de España. Para kitesurf, windsurf, wingfoil y windfoil, con AROME, ECMWF e ICON-EU.`,
    path: '/', body, cls: 'home', jsonld: [
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Se Navega', url: abs('/'), potentialAction: { '@type': 'SearchAction', target: abs('/?q={q}'), 'query-input': 'required name=q' } },
      { '@context': 'https://schema.org', '@type': 'Organization', name: 'Se Navega', url: abs('/') },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(q => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) }]
  }));
}
function guideCard(g) { return `<a class="card guide" href="${u(`/guias/${g.slug}/`)}"><div class="art" style="background:linear-gradient(135deg,${g.color}33,${g.color}08)">${g.art}</div><small>${esc(g.tag)}</small><h3>${esc(g.title)}</h3><p>${esc(g.desc)}</p></a>`; }

// MUNICIPIO
for (const m of munis) {
  if (!m.a) { write(`/viento/${m.slug}/index.html`, page({ title: `Viento en ${m.name} hoy | Se Navega`, desc: `Previsión de viento y olas en ${m.name}.`, path: `/viento/${m.slug}/`, body: `<main class="wrap"><h1 class="sec">Viento en ${nameOf(m)}</h1><p class="lead">Estamos actualizando la previsión de este municipio. Vuelve a intentarlo en unos minutos.</p></main>` })); continue; }
  const a = m.a, n = a.now, v = L.verdict(a), w = a.today.best;
  const rib = a.hours.slice(a.i0, a.i0 + 12);
  const lw = L.localWind(n.wd, m.ccaa);
  const nearTxt = m.near.slice(0, 4).map(x => `<a href="${u(`/viento/${x.o.slug}/`)}">${esc(x.o.name)}</a>`);
  const best5 = a.days.filter(d => d.best).map(d => `${d.dow} ${L.hh(a.hours[d.best.a].t)}–${String(+L.hh(a.hours[d.best.b].t) + 1).padStart(2, '0')} h`);
  const oDir = m.orient != null ? dir16(m.orient) : null;
  const onRange = m.orient != null ? `${dir16(m.orient - 45)} a ${dir16(m.orient + 45)}` : null;
  const offRange = m.orient != null ? `${dir16(m.orient + 135)} a ${dir16(m.orient + 225)}` : null;
  const about = m.about || `${m.name} (${m.prov}) tiene ${fmt1(m.coastKm)} km de costa${oDir ? ` y su playa principal mira al ${oDir} (${m.orient}°)` : ''}. ${onRange ? `Con vientos de ${onRange} el viento entra de mar (onshore), lo más seguro para navegar. Con vientos de ${offRange} sopla terral y te aleja de la orilla.` : ''}`;
  const faq = [
    [`¿Se navega hoy en ${m.name}?`, `${v.t}. ${v.p}`],
    [`¿Qué viento es mejor para navegar en ${m.name}?`, onRange ? `Los vientos de ${onRange}, que entran de mar. Los laterales también funcionan. Evita los de ${offRange}, que son terral.` : 'Los vientos que entran de mar o laterales a la playa.'],
    [`¿Cuándo es el próximo día con viento en ${m.name}?`, best5.length ? `Hay ventanas navegables en los próximos días: ${best5.join(', ')}.` : 'En los próximos 5 días no hay ninguna ventana navegable con luz según la previsión actual.'],
    [`¿Qué neopreno necesito en ${m.name}?`, a.mar?.sst != null ? `El agua está a ${fmt1(a.mar.sst)} °C: ${L.wetsuit(a.mar.sst).toLowerCase()}.` : 'Depende de la temperatura del agua; consulta el bloque de estado del mar.']];
  const near = m.near.map(x => ({ name: x.o.name, slug: x.o.slug, lat: x.o.lat, lon: x.o.lon, km: Math.round(x.d), ws: x.o.raw?.ws, wd: x.o.raw?.wd, wg: x.o.raw?.wg, t0: x.o.raw?.t?.[0], wh: x.o.raw?.mt?.wh, sst: x.o.raw?.mt?.sst }));
  const body = `<main class="muni">
<div class="mapscreen">
  <div class="mapbox" id="lmap" aria-label="Mapa de viento en directo de ${esc(m.name)}"></div>
  <canvas id="wcanvas" class="wcanvas" aria-hidden="true"></canvas>
  <div class="float layers" role="group" aria-label="Capas"><button class="chip on" data-layer="ws">Viento</button><button class="chip" data-layer="wg">Rachas</button><button class="chip" data-layer="wh">Olas</button><button class="chip" data-layer="sst">Agua °C</button></div>
  <div class="float glass vlegend" aria-hidden="true"><span data-k="lgu">kn</span><span data-k="lgmax">35</span><div class="bar"></div><span>0</span></div>
  <div class="float glass zoom"><button type="button" data-zoom="1" aria-label="Acercar">+</button><button type="button" data-zoom="-1" aria-label="Alejar">−</button></div>
  <button class="float glass locate" type="button" id="locbtn" aria-label="Mi ubicación"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6F432" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button>
  <div class="float glass tooltip" id="tip" hidden></div>
  <div class="float glass scrub"><div class="r1"><button class="play" type="button" id="play" aria-label="Reproducir"><svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 1.5l7 4.5-7 4.5z" fill="#06141A"/></svg></button><div class="when" id="when">${a.today.dow} ${L.hh(n.t)}:00<small>ahora</small></div><span class="model">AUTO · OPEN-METEO</span></div>
  <div class="tl"><div class="cells" id="cells">${a.hours.map(h => `<i style="height:${30 + Math.min(h.ws || 0, 35) / 35 * 70}%;background:${col(h.ws)};opacity:${(h.ws || 0) < 8 ? .6 : .95}"></i>`).join('')}</div><input type="range" id="trange" min="0" max="${a.hours.length - 1}" value="${a.i0}" aria-label="Hora de la previsión"><div class="tdays">${a.days.map((d, i) => i ? `<span>${d.dow} ${d.dm.split(' ')[0]}</span>` : `<b>${d.dow} ${d.dm.split(' ')[0]}</b>`).join('')}</div></div></div>
  <aside class="sheet">
    <div class="handle"></div>
    ${crumb(m)}
    <div class="sh-head"><div><h1>Viento en ${nameOf(m)}</h1><div class="meta">${oDir ? `Playa orientada al ${oDir}` : 'Costa'} · actualizado ${esc(updatedTxt)}</div></div>
    <div class="bigk" data-k="bigk">${arrow(n.wd, 22, '#C6F432')}<div><b>${r0(n.ws)}</b><small>kn ${dir16(n.wd)}<br>rachas ${r0(n.wg)}</small></div></div></div>
    <div class="navpill v-${v.cls}" data-k="pill"><b>${esc(v.t)}${v.cls === 'ok' ? ' ✓' : ''}</b><span>${w ? `MEJOR ${L.hh(a.hours[w.a].t)}–${String(+L.hh(a.hours[w.b].t) + 1).padStart(2, '0')} H` : 'SIN VENTANA HOY'}</span></div>
    <div class="ribbon" data-k="ribbon">${rib.map(h => `<div class="${w && h.i >= w.a && h.i <= w.b ? 'win' : ''}" style="background:${col(h.ws)};${L.dark(h.ws) ? '' : 'color:#EAF4F4'}">${r0(h.ws)}${arrow(h.wd, 9, L.dark(h.ws) ? '#06141A' : '#EAF4F4')}</div>`).join('')}</div>
    <div class="rlab">${rib.map(h => `<span>${L.hh(h.t)}</span>`).join('')}</div>
    <div class="acts"><a class="btn1" href="#prevision">Ver previsión completa ↓</a><button class="btn2" type="button" data-fav-toggle="${m.slug}" data-fav-name="${esc(m.name)}">★ Guardar</button></div>
    <div class="eyebrow nearh">Municipios de costa cercanos</div>
    <div class="near">${m.near.slice(0, 5).map(x => `<a class="nc" href="${u(`/viento/${x.o.slug}/`)}"><div><b>${esc(x.o.name)}</b><small>${Math.round(x.d)} km</small></div><div class="k"><span style="background:${col(x.o.a?.now?.ws)}">${r0(x.o.a?.now?.ws)} kn</span></div></a>`).join('')}</div>
    <p class="seolink">Mapa de viento en directo de ${nameOf(m)} y alrededores: ${nearTxt.join(', ')}. Ver todos los <a href="${u(`/region/${m.rslug}/#${slugify(m.prov)}`)}">municipios de costa de ${esc(m.prov)}</a>.</p>
  </aside>
</div>

<section id="prevision"><div class="wrap"><div class="secgrid nomt"><div class="c5"><div class="eyebrow"><i></i>Ahora</div><h2 class="sec">¿Se navega ahora en <em>${nameOf(m)}</em>?</h2>${liveCard(m, { link: false, h: 'div' })}</div>
<div class="c7"><div class="eyebrow"><i></i>Hora a hora</div><h2 class="sec">Previsión de viento <em>por horas</em></h2>${hourlyBlock(m)}<div class="two">${windowCard(m)}</div></div></div></div></section>

<section><div class="wrap"><div class="eyebrow"><i></i>Próximos 5 días</div><h2 class="sec">Previsión a 5 días en <em>${nameOf(m)}</em></h2>
<p class="lead">Intensidad cada 3 horas, con aviso de viento terral según la orientación de la playa.</p>
<div class="secgrid"><div class="c7">${daysBlock(m)}</div><div class="c5">${seaCard(m)}<div style="height:20px"></div>${sunCard(m)}</div></div></div></section>

<section><div class="wrap"><div class="secgrid nomt"><div class="c5"><div class="eyebrow"><i></i>Sobre el spot</div><h2 class="sec">${nameOf(m)}</h2>
<div class="card about"><p>${esc(about)}</p><div class="facts">
<div class="mini"><small>Orientación</small><b>${oDir || '–'}<u>${m.orient != null ? m.orient + '°' : ''}</u></b></div><div class="mini"><small>Costa</small><b>${fmt1(m.coastKm)}<u>km</u></b></div>
<div class="mini"><small>Viento de mar</small><b>${onRange ? esc(onRange.replace(' a ', '–')) : '–'}</b></div><div class="mini"><small>Terral</small><b class="red">${offRange ? esc(offRange.replace(' a ', '–')) : '–'}</b></div></div>
<div class="nearc">${m.near.slice(0, 6).map(x => `<a class="chip" href="${u(`/viento/${x.o.slug}/`)}">${esc(x.o.name)} · ${Math.round(x.d)} km</a>`).join('')}</div></div></div>
<div class="c7"><div class="eyebrow faqe"><i></i>Preguntas frecuentes</div><h2 class="sec">Viento en ${nameOf(m)}</h2><div class="faq">${faq.map((q, i) => `<details class="q" ${i ? '' : 'open'}><summary class="qh">${esc(q[0])}<i>+</i></summary><p>${esc(q[1])}</p></details>`).join('')}</div></div></div></div></section>
</main>
<script type="application/json" id="sn-data">${JSON.stringify({ m: mdata(m), near }).replace(/</g, '\\u003c')}</script>`;
  write(`/viento/${m.slug}/index.html`, page({
    title: `¿Se navega hoy en ${m.name}? Viento y olas hora a hora | Se Navega`,
    desc: `${r0(n.ws)} kn de ${dir16(n.wd)}${lw ? ` (${lw})` : ''} con rachas de ${r0(n.wg)} en ${m.name}. Previsión de viento a 5 días, olas, agua y mejor ventana para kitesurf, windsurf y wingfoil.`,
    path: `/viento/${m.slug}/`, body, cls: 'mpage',
    extraHead: `<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"><script defer src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script><script type="module" src="${u('/assets/map.js')}?v=${BUILD}"></script>`,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Inicio', item: abs('/') }, { '@type': 'ListItem', position: 2, name: m.ccaa, item: abs(`/region/${m.rslug}/`) }, { '@type': 'ListItem', position: 3, name: m.name, item: abs(`/viento/${m.slug}/`) }] },
      { '@context': 'https://schema.org', '@type': 'Place', name: m.name, address: { '@type': 'PostalAddress', addressLocality: m.name, addressRegion: m.prov, addressCountry: 'ES' }, geo: { '@type': 'GeoCoordinates', latitude: m.clat, longitude: m.clon } },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(q => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) }]
  }));
}

// REGIONES
for (const r of REG) {
  const list = munis.filter(m => m.ccaa === r);
  const provs = [...new Set(list.map(m => m.prov))];
  const topR = list.filter(m => m.a).sort((a, b) => b.a.now.ws - a.a.now.ws).slice(0, 5);
  const body = `<main><section class="first"><div class="wrap"><nav class="crumb"><a href="${u('/')}">INICIO</a> › <a href="${u('/municipios/')}">MUNICIPIOS</a> › ${esc(r.toUpperCase())}</nav>
  <h1 class="sec big">Viento en la costa de <em>${esc(r)}</em></h1><p class="lead">Previsión de viento y olas en los ${list.length} municipios con costa de ${esc(r)}, ordenados por provincia. Actualizado ${esc(updatedTxt)}.</p>
  <div class="secgrid"><div class="c7">${provs.map(p => `<div class="card region" id="${slugify(p)}"><div class="rh"><h2 class="h3">${esc(p)}</h2><span>${list.filter(m => m.prov === p).length} MUNICIPIOS</span></div><ul class="mlist">${list.filter(m => m.prov === p).map(m => { const n = m.a?.now; return `<li><a href="${u(`/viento/${m.slug}/`)}"><i class="dot" style="background:${col(n?.ws)}"></i><span>${esc(m.name)}</span>${n ? `${arrow(n.wd, 12, '#8EA8AF')}<em>${r0(n.ws)} kn</em>${n.ok ? '<s class="okt">SE NAVEGA</s>' : ''}` : ''}</a></li>`; }).join('')}</ul></div>`).join('')}</div>
  <div class="c5"><div class="eyebrow" style="margin-bottom:12px">Dónde sopla más ahora</div><div class="rank">${topR.map(rankRow).join('')}</div></div></div></div></section></main>`;
  write(`/region/${slugify(r)}/index.html`, page({ title: `Viento en la costa de ${r}: previsión por municipios | Se Navega`, desc: `Previsión de viento, rachas y olas en los ${list.length} municipios de costa de ${r}. Kitesurf, windsurf y wingfoil.`, path: `/region/${slugify(r)}/`, body }));
}
// ÍNDICE DE MUNICIPIOS
write('/municipios/index.html', page({ title: 'Todos los municipios de costa de España | Se Navega', desc: `Previsión de viento en los ${munis.length} municipios con costa de España, por comunidad autónoma.`, path: '/municipios/', body: `<main><section class="first"><div class="wrap"><h1 class="sec big">Los ${munis.length} municipios <em>de costa</em></h1><p class="lead">Elige tu comunidad o busca directamente tu municipio.</p><div class="regions">${REG.map(r => `<a class="card region" href="${u(`/region/${slugify(r)}/`)}"><div class="rh"><h2 class="h3">${esc(r)}</h2><span>${munis.filter(m => m.ccaa === r).length} MUNICIPIOS</span></div><p class="lead small">${[...new Set(munis.filter(m => m.ccaa === r).map(m => m.prov))].map(esc).join(' · ')}</p></a>`).join('')}</div></div></section></main>` }));
// MAPA ESPAÑA
{
  const all = live.filter(m => m.a.now.ws <= 50).sort((a, b) => b.a.now.ws - a.a.now.ws);
  write('/mapa-viento-espana/index.html', page({ title: 'Mapa de viento de España en directo | Se Navega', desc: 'Mapa del viento actual en toda la costa española y ranking de los municipios con más viento ahora mismo.', path: '/mapa-viento-espana/', body: `<main><section class="first"><div class="wrap"><div class="eyebrow"><i></i>${esc(updatedTxt)}</div><h1 class="sec big">Mapa de viento de <em>España</em></h1><p class="lead">Cada punto es un municipio de costa, coloreado por el viento medio actual. Toca uno para ver su mapa en directo y su previsión.</p>
  <div class="secgrid"><div class="c7"><div class="card mapcard">${spainMap({ big: true })}${mapLegend}</div></div><div class="c5"><div class="eyebrow" style="margin:16px 0 12px">Ranking · los 20 con más viento</div><div class="rank">${all.slice(0, 20).map(rankRow).join('')}</div></div></div></div></section></main>` }));
}
// GUÍAS
write('/guias/index.html', page({ title: 'Guías para leer el viento | Se Navega', desc: 'Guías para entender la previsión de viento y olas y elegir material de kitesurf, windsurf y wingfoil.', path: '/guias/', body: `<main><section class="first"><div class="wrap"><h1 class="sec big">Guías para <em>leer el viento</em></h1><div class="guides">${GUIDES.map(guideCard).join('')}</div></div></section></main>` }));
for (const g of GUIDES) write(`/guias/${g.slug}/index.html`, page({ title: `${g.title} | Se Navega`, desc: g.desc, path: `/guias/${g.slug}/`, body: `<main><article class="first guide-page"><div class="wrap narrow"><nav class="crumb"><a href="${u('/')}">INICIO</a> › <a href="${u('/guias/')}">GUÍAS</a></nav><div class="eyebrow" style="margin-top:14px">${esc(g.tag)}</div><h1 class="sec big">${esc(g.title)}</h1><p class="lead">${esc(g.desc)}</p><div class="prose">${g.html}</div><div class="cta small"><div><h2>¿Se navega hoy?</h2><p>Busca tu municipio y mira el viento hora a hora.</p></div><button class="btn" type="button" data-open-search>Buscar mi spot →</button></div></div></article></main>`, jsonld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.desc, inLanguage: 'es', publisher: { '@type': 'Organization', name: 'Se Navega' } }] }));
// 404
write('/404.html', page({ title: 'Página no encontrada | Se Navega', desc: 'Página no encontrada.', path: '/404.html', body: `<main><section class="first"><div class="wrap"><h1 class="sec big">Aquí no <em>sopla</em> nada</h1><p class="lead">No encontramos esta página. Busca tu municipio:</p><button class="search" type="button" data-open-search>${ICON_SEARCH('#4c6168')}<span>Busca tu municipio o playa…</span><span class="go">Buscar →</span></button></div></section></main>` }));

// ---------- datos para el navegador ----------
const search = {
  c: munis.map(m => [m.name, m.slug, m.prov, r0(m.a?.now?.ws), m.a?.now?.wd ?? null, m.clat, m.clon, m.aliases.join('|')]),
  s: spots.filter(s => s.spot !== s.muni).map(s => [s.spot, byName[s.muni].slug, byName[s.muni].name]),
  i: interior
};

// ---------- volcado ----------
fs.rmSync(OUT, { recursive: true, force: true });
for (const [p, html] of Object.entries(files)) { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); }
fs.mkdirSync(`${OUT}/assets`, { recursive: true }); fs.mkdirSync(`${OUT}/data`, { recursive: true });
fs.copyFileSync('src/lib.mjs', `${OUT}/assets/lib.js`);
for (const f of ['app.js', 'map.js']) fs.copyFileSync(`src/${f}`, `${OUT}/assets/${f}`);
fs.writeFileSync(`${OUT}/assets/styles.css`, fs.readFileSync('src/styles.css', 'utf8') + '\n' + fs.readFileSync('src/extra.css', 'utf8'));
fs.writeFileSync(`${OUT}/data/search.json`, JSON.stringify(search));
fs.copyFileSync('.cache/snapshot.json', `${OUT}/data/snapshot.json`);
fs.writeFileSync(`${OUT}/.nojekyll`, '');
if (process.env.CNAME) fs.writeFileSync(`${OUT}/CNAME`, process.env.CNAME);
const lastmod = NOW.toISOString();
const urls = Object.keys(files).filter(p => p !== '/404.html').map(p => p.replace(/index\.html$/, ''));
fs.writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(p => `<url><loc>${abs(p)}</loc><lastmod>${lastmod}</lastmod><changefreq>hourly</changefreq><priority>${p === '/' ? '1.0' : p.startsWith('/viento/') ? '0.8' : '0.6'}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${abs('/sitemap.xml')}\n`);
console.log(`Generadas ${Object.keys(files).length} páginas · destacado: ${featured?.name} · con datos: ${live.length}/${munis.length}`);
