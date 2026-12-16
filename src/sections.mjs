// Secciones de previsión: se generan en el servidor y se vuelven a pintar en el navegador
import * as L from './lib.mjs';
const { esc, col, r0, fmt1, dir16, arrow } = L;
export const MODELTXT = 'Open-Meteo · mejor modelo disponible (AROME, ICON, ECMWF)';
export function makeSections(BASE = '') {
const u = p => `${BASE}${p}`;
const nameOf = m => esc(m.name);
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


return { liveCard, windowCard, sunCard, seaCard, daysBlock };
}
