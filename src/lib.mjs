// Se Navega · lógica y componentes compartidos (Node al generar y navegador al actualizar)

export const C = ['#2B6E8F', '#2FB5C9', '#3DDC97', '#C6F432', '#FFC93C', '#FF8A3D', '#FF4D6D', '#C04CFD'];
export const col = k => k == null ? '#33474D' : k < 8 ? C[0] : k < 12 ? C[1] : k < 16 ? C[2] : k < 20 ? C[3] : k < 25 ? C[4] : k < 30 ? C[5] : k < 35 ? C[6] : C[7];
export const dark = k => k != null && k >= 8; // texto oscuro sobre el color
const D16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
export const dir16 = d => d == null ? '–' : D16[Math.round(((d % 360) + 360) % 360 / 22.5) % 16];
const LOCAL = [[[20, 45], 'Gregal', 'Gregal'], [[45, 112], 'Levante', 'Llevant'], [[112, 202], 'Siroco', 'Migjorn'], [[202, 247], 'Lebeche', 'Garbí'], [[247, 292], 'Poniente', 'Ponent'], [[292, 337], 'Mistral', 'Mestral'], [[337, 380], 'Norte', 'Tramuntana']];
const CATR = new Set(['Cataluña', 'Illes Balears', 'Comunitat Valenciana']);
const ATL = new Set(['Galicia', 'Asturias', 'Cantabria', 'País Vasco']);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt1 = v => v == null ? '–' : (Math.round(v * 10) / 10).toString().replace('.', ',');
export const r0 = v => v == null ? '–' : Math.round(v);

// diferencia angular 0..180
const adiff = (a, b) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; };
// viento que viene de `from` en una playa que mira hacia `orient`
export function shore(from, orient) {
  if (from == null || orient == null) return null;
  const d = adiff(from, orient);
  return d <= 45 ? 'onshore' : d <= 100 ? 'side' : 'offshore';
}
export const SHORE_TXT = { onshore: 'Onshore (de mar)', side: 'Side-shore (lateral)', offshore: 'Offshore (terral)' };

// --- tallas para un rider de 75 kg ---
const interp = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [a, A] = tab[i - 1], [b, B] = tab[i]; return A + (B - A) * (x - a) / (b - a); } return tab[tab.length - 1][1]; };
export function sizes(ws, kg = 75) {
  if (ws == null || ws < 8) return null;
  const f = kg / 75;
  const kite = Math.min(17, Math.max(5, 75 * 2.2 / ws * f));
  const sail = interp([[10, 8.5], [12, 7.5], [15, 6.5], [18, 5.8], [20, 5.3], [23, 4.8], [26, 4.4], [30, 4.0], [40, 3.4]], ws) * f;
  const wing = interp([[10, 6.5], [12, 6], [15, 5], [18, 4.5], [20, 4], [24, 3.5], [28, 3], [34, 2.5]], ws) * f;
  const rng = (v, s) => { const a = Math.floor(v * 2) / 2, b = a + s; return `${fmt1(a)}–${fmt1(b)}`; };
  return {
    kite: ws < 11 ? 'Flojo' : ws > 35 ? 'Excesivo' : `${Math.max(5, Math.round(kite - .5))}–${Math.round(kite + .5)} m²`,
    sail: ws > 40 ? 'Excesivo' : `${rng(sail, .5)} m²`,
    wing: ws > 34 ? 'Excesivo' : `${rng(wing, .5)} m²`,
    foil: ws < 9 ? 'Flojo' : ws <= 20 ? 'Óptimo' : ws <= 26 ? 'Posible' : 'Duro'
  };
}
export function wetsuit(t) {
  if (t == null) return null;
  return t >= 22 ? 'Lycra o shorty' : t >= 18 ? 'Neopreno 3/2 mm' : t >= 15 ? 'Neopreno 4/3 mm' : 'Neopreno 5/4 mm + escarpines';
}

// --- tiempo local ---
export function localHourKey(tz, d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:00`;
}
const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MON = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const dayName = iso => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1, d)); return { dow: DOW[dt.getUTCDay()], dm: `${d} ${MON[m - 1]}` }; };
export const hh = iso => iso.slice(11, 13);

// --- modelo de datos de un municipio ---
// raw: {t:[iso...], ws, wg, wd, ta, cc, pr, sr:[iso], ss:[iso], tz, mt?:{t, wh, wp, wdir, sh, sp, sst}}
export function analyse(raw, orient, now = new Date(), ccaa) {
  if (!raw || !raw.t) return null;
  const key = localHourKey(raw.tz || 'Europe/Madrid', now);
  let i0 = raw.t.indexOf(key); if (i0 < 0) i0 = 0;
  const days = [];
  const byDay = {};
  raw.t.forEach((t, i) => { const d = t.slice(0, 10); (byDay[d] = byDay[d] || []).push(i); });
  const sun = {}; (raw.sr || []).forEach((s, j) => { sun[s.slice(0, 10)] = [s, raw.ss[j]]; });
  const H = i => {
    const ws = raw.ws[i], wg = raw.wg[i], wd = raw.wd[i];
    const sh = shore(wd, orient);
    const d = raw.t[i].slice(0, 10), [sr, ss] = sun[d] || [];
    const light = sr ? raw.t[i] >= sr.slice(0, 13) + ':00' && raw.t[i] < ss : true;
    const gf = ws ? wg / ws : 0;
    const ok = ws != null && ws >= 12 && ws <= 35 && gf <= 1.6 && sh !== 'offshore' && light;
    return { i, t: raw.t[i], ws, wg, wd, sh, light, ok, gf, ta: raw.ta?.[i], cc: raw.cc?.[i], pr: raw.pr?.[i] };
  };
  const hours = raw.t.map((_, i) => H(i));
  for (const d of Object.keys(byDay).slice(0, 5)) {
    const hs = byDay[d].map(i => hours[i]);
    // mejor ventana del día: tramo más largo de horas navegables
    let best = null, cur = null;
    for (const h of hs) { if (h.ok) { cur = cur ? { ...cur, b: h.i, n: cur.n + 1, s: cur.s + h.ws } : { a: h.i, b: h.i, n: 1, s: h.ws }; if (!best || cur.n > best.n || (cur.n === best.n && cur.s > best.s)) best = { ...cur }; } else cur = null; }
    const light = hs.filter(h => h.light);
    const mx = Math.max(...(light.length ? light : hs).map(h => h.ws ?? 0));
    const mxH = (light.length ? light : hs).find(h => h.ws === mx) || hs[0];
    const okN = hs.filter(h => h.ok).length;
    const offN = light.filter(h => h.sh === 'offshore' && h.ws >= 12).length;
    let tag = mx < 8 ? ['low', 'FLOJO'] : mx < 12 ? ['low', 'JUSTO'] : okN ? ['ok', 'NAVEGABLE'] : offN ? ['warn', 'TERRAL'] : mx > 35 ? ['warn', 'EXCESIVO'] : ['low', 'RACHEADO'];
    const slots = [0, 3, 6, 9, 12, 15, 18, 21].map(hr => { const h = hs.find(x => +hh(x.t) === hr) || hs[Math.min(hs.length - 1, Math.floor(hr / 3))]; return h; });
    days.push({ d, ...dayName(d), hours: hs, mx, mxDir: dir16(mxH.wd), okN, best, tag, slots, sun: sun[d] });
  }
  // mejor día
  const bi = days.reduce((b, d, i) => d.okN > (days[b]?.okN || 0) ? i : b, -1);
  if (bi >= 0 && days[bi].okN) days[bi].tag = ['ok', 'MEJOR DÍA'], days[bi].bestDay = true;
  const now_ = hours[i0];
  let mar = null;
  if (raw.mt && raw.mt.t) {
    let j = raw.mt.t.indexOf(key); if (j < 0) j = 0;
    const g = a => a ? a[j] : null;
    mar = { wh: g(raw.mt.wh), wp: g(raw.mt.wp), wdir: g(raw.mt.wdir), sh: g(raw.mt.sh), sp: g(raw.mt.sp), sst: g(raw.mt.sst), next: (raw.mt.wh || []).slice(j, j + 24) };
  }
  const today = days.find(d => d.d === key.slice(0, 10)) || days[0];
  return { key, i0, now: now_, days, today, mar, hours, orient, ccaa };
}

export function verdict(a) {
  const n = a.now; if (!n || n.ws == null) return { t: 'Sin datos', cls: 'low', p: 'No hay datos de previsión para esta hora.' };
  const w = a.today.best;
  const win = w ? `Mejor ventana hoy: ${hh(a.hours[w.a].t)}–${String(+hh(a.hours[w.b].t) + 1).padStart(2, '0')} h.` : 'Hoy no hay ventana navegable con luz.';
  const local = localWind(n.wd, a.ccaa);
  if (n.ok) return { t: 'Se navega', cls: 'ok', p: `${local ? local + ' ' : ''}de ${r0(n.ws)} kn con rachas de ${r0(n.wg)} (factor ${fmt1(n.gf)}). ${win}` };
  if (!n.light) return { t: 'De noche', cls: 'low', p: `${r0(n.ws)} kn de ${dir16(n.wd)} ahora. ${win}` };
  if (n.sh === 'offshore' && n.ws >= 12) return { t: 'Terral: no se navega', cls: 'warn', p: `${r0(n.ws)} kn de ${dir16(n.wd)}: el viento sopla de tierra hacia el mar y te aleja de la orilla. ${win}` };
  if (n.ws > 35) return { t: 'Demasiado viento', cls: 'warn', p: `${r0(n.ws)} kn con rachas de ${r0(n.wg)}. ${win}` };
  if (n.ws >= 12 && n.gf > 1.6) return { t: 'Muy racheado', cls: 'warn', p: `${r0(n.ws)} kn con rachas de ${r0(n.wg)} (factor ${fmt1(n.gf)}). ${win}` };
  return { t: n.ws >= 9 ? 'Justo: solo foil' : 'No se navega', cls: 'low', p: `${r0(n.ws)} kn de ${dir16(n.wd)} ahora. ${win}` };
}
export function localWind(d, ccaa) {
  if (d == null) return '';
  if (ccaa === 'Canarias') return d >= 0 && d < 80 || d >= 350 ? 'Alisio' : '';
  if (ATL.has(ccaa)) return d >= 20 && d < 80 ? 'Nordés' : d >= 337 || d < 20 ? 'Norte' : d >= 247 && d < 337 ? 'Noroeste' : d >= 180 && d < 247 ? 'Suroeste' : '';
  for (const [[a, b], es, ca] of LOCAL) if ((d >= a && d < b) || (d + 360 >= a && d + 360 < b)) return CATR.has(ccaa) ? ca : es;
  return '';
}
// ---------- componentes HTML/SVG ----------
export const arrow = (deg, s = 12, c = '#06141A') => `<svg width="${s}" height="${s}" viewBox="0 0 12 12" style="transform:rotate(${(deg ?? 0) + 180}deg)" aria-hidden="true"><path d="M6 1l3.5 9L6 8 2.5 10z" fill="${c}"/></svg>`;

export function dial(ws, wg, wd, orient, size = 300, ccaa) {
  const cx = 150, cy = 150; let h = '';
  const pol = (r, a) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)];
  const arc = (r, a0, a1) => { const [x0, y0] = pol(r, a0), [x1, y1] = pol(r, a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
  if (orient != null) {
    const o = orient, sect = (a0, a1, c, op) => h += `<path d="${arc(108, o + a0, o + a1)}" stroke="${c}" stroke-opacity="${op}" stroke-width="10" fill="none"/>`;
    sect(-44, 44, '#3DDC97', .55); sect(46, 99, '#FFC93C', .45); sect(-99, -46, '#FFC93C', .45); sect(101, 259, '#FF4D6D', .28);
  }
  const g0 = -135, g1 = 135, kv = v => g0 + (g1 - g0) * Math.min(Math.max(v || 0, 0), 40) / 40;
  h += `<defs><linearGradient id="gg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2FB5C9"/><stop offset=".35" stop-color="#3DDC97"/><stop offset=".5" stop-color="#C6F432"/><stop offset=".65" stop-color="#FFC93C"/><stop offset=".85" stop-color="#FF8A3D"/><stop offset="1" stop-color="#FF4D6D"/></linearGradient></defs>`;
  h += `<path d="${arc(134, g0, g1)}" stroke="rgba(234,244,244,.08)" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  if (ws > 0.3) h += `<path d="${arc(134, g0, kv(ws))}" stroke="url(#gg)" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  if (wg > ws) h += `<path d="${arc(134, kv(ws), kv(wg))}" stroke="#FF6B3D" stroke-width="8" fill="none" stroke-opacity=".45" stroke-dasharray="2 3"/>`;
  for (let v = 0; v <= 40; v += 5) { const [x, y] = pol(146, kv(v)); h += `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" class="t8">${v}</text>`; }
  for (let a = 0; a < 360; a += 5) { const big = a % 45 === 0; const [x0, y0] = pol(big ? 92 : 96, a), [x1, y1] = pol(101, a); h += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#EAF4F4" stroke-opacity="${big ? .6 : .18}" stroke-width="${big ? 1.6 : 1}"/>`; }
  [['N', 0], ['E', 90], ['S', 180], ['O', 270]].forEach(([t, a]) => { const [x, y] = pol(80, a); h += `<text x="${x}" y="${y + 4}" text-anchor="middle" class="tc">${t}</text>`; });
  if (wd != null) h += `<g transform="rotate(${wd} ${cx} ${cy})"><path d="M${cx} ${cy - 104} l9 18 h-5 v20 h-8 v-20 h-5z" fill="#C6F432"/></g>`;
  h += `<circle cx="${cx}" cy="${cy}" r="62" fill="#06141A" stroke="rgba(234,244,244,.1)"/>`;
  h += `<text x="${cx}" y="${cy + 14}" text-anchor="middle" class="tbig">${r0(ws)}</text>`;
  h += `<text x="${cx}" y="${cy + 34}" text-anchor="middle" class="t11">NUDOS · ${dir16(wd)} ${wd == null ? '' : Math.round(wd) + '°'}</text>`;
  const lw = localWind(wd, ccaa); if (lw) h += `<text x="${cx}" y="${cy - 30}" text-anchor="middle" class="tlw">${esc(lw.toUpperCase())}</text>`;
  return `<svg class="dial" width="${size}" height="${size}" viewBox="0 0 300 300" role="img" aria-label="Viento ${r0(ws)} nudos de ${dir16(wd)}, rachas ${r0(wg)}">${h}</svg>`;
}

// gráfico hora a hora, dibujado al ancho real (en el navegador)
export function hourlySvg(hours, W, desk, win) {
  const H = desk ? 300 : 230, pl = desk ? 40 : 30, pr = desk ? 24 : 14, pt = 26, pb = 58;
  const n = hours.length, cw = (W - pl - pr) / n;
  const mxv = Math.max(30, ...hours.map(h => h.wg || 0));
  const top = Math.ceil(mxv / 10) * 10;
  const y = v => pt + (H - pt - pb) * (1 - (v || 0) / top);
  let s = '';
  for (let v = 0; v <= top; v += 10) s += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(234,244,244,.07)"/><text x="${pl - 8}" y="${y(v) + 3}" text-anchor="end" class="t9">${v}</text>`;
  if (win) { const a = hours.findIndex(h => h.i === win.a), b = hours.findIndex(h => h.i === win.b); if (a >= 0 && b >= 0) { s += `<rect x="${pl + a * cw}" y="${pt - 14}" width="${(b - a + 1) * cw}" height="${H - pt - pb + 14}" rx="10" fill="rgba(255,107,61,.10)" stroke="rgba(255,107,61,.5)" stroke-dasharray="3 3"/><text x="${pl + a * cw + 6}" y="${pt - 3}" class="twin">VENTANA</text>`; } }
  hours.forEach((h, i) => { if (!h.light) s += `<rect x="${pl + i * cw}" y="${pt}" width="${cw}" height="${H - pt - pb}" fill="rgba(0,0,0,.18)"/>`; });
  hours.forEach((h, i) => { const bw = cw * .56, x = pl + i * cw + (cw - bw) / 2; s += `<rect x="${x}" y="${y(h.ws)}" width="${bw}" height="${Math.max(0, y(0) - y(h.ws))}" rx="${Math.min(5, bw / 2)}" fill="${col(h.ws)}" opacity=".9"/>`; });
  const pts = hours.map((h, i) => [pl + i * cw + cw / 2, y(h.wg)]);
  s += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="#FF6B3D" stroke-width="2" stroke-dasharray="4 3"/>`;
  pts.forEach(p => s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#06141A" stroke="#FF6B3D" stroke-width="1.6"/>`);
  const step = cw < 16 ? 2 : 1;
  hours.forEach((h, i) => {
    const cx = pl + i * cw + cw / 2;
    if (i % step === 0) s += `<text x="${cx}" y="${y(h.ws) - 6}" text-anchor="middle" class="tval">${r0(h.ws)}</text>`;
    if (i % step === 0) s += `<g transform="translate(${cx} ${H - pb + 16}) rotate(${(h.wd ?? 0) + 180})"><path d="M0 -6 l4 10 -4 -2.5 -4 2.5z" fill="#8EA8AF"/></g>`;
    if (i % step === 0) s += `<text x="${cx}" y="${H - pb + 36}" text-anchor="middle" class="${h.ok ? 'thot' : 't9'}">${hh(h.t)}</text>`;
    if (desk && i % step === 0) s += `<text x="${cx}" y="${H - pb + 50}" text-anchor="middle" class="t9">${r0(h.wg)}</text>`;
  });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de viento hora a hora">${s}</svg>`;
}

export function dayRows(a) {
  return a.days.map(x => `<div class="day ${x.bestDay ? 'best' : ''}"><div class="dn"><b>${x.dow}</b><small>${x.dm}</small></div>
  <div class="strip">${x.slots.map(h => `<div style="background:${col(h.ws)};${dark(h.ws) ? '' : 'color:#EAF4F4'}" title="${hh(h.t)} h · ${r0(h.ws)} kn ${dir16(h.wd)}">${r0(h.ws)}${arrow(h.wd, 9, dark(h.ws) ? '#06141A' : '#EAF4F4')}</div>`).join('')}</div>
  <div class="mx"><b>${r0(x.mx)}</b><small>kn ${x.mxDir}</small><br><span class="tag ${x.tag[0]}">${x.tag[1]}</span></div></div>`).join('');
}

export function liveMinis(a) {
  const n = a.now, m = a.mar;
  return `<div class="mini"><small>Rachas</small><b>${r0(n.wg)}<u>kn</u></b></div>
  <div class="mini"><small>Aire</small><b>${r0(n.ta)}<u>°C</u></b></div>
  <div class="mini"><small>Olas</small><b>${m && m.wh != null ? fmt1(m.wh) : '–'}<u>m</u></b></div>
  <div class="mini"><small>Agua</small><b>${m && m.sst != null ? r0(m.sst) : '–'}<u>°C</u></b></div>`;
}

export function sportsHtml(ws) {
  const z = sizes(ws) || { kite: 'Flojo', sail: 'Flojo', wing: 'Flojo', foil: ws >= 8 ? 'Posible' : 'Flojo' };
  const I = {
    kite: '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M3 9c5-7 15-7 20 0l-3 2c-4-4-10-4-14 0z" fill="#C6F432"/><path d="M6 11l7 12 7-12" stroke="#8EA8AF" stroke-width="1" fill="none"/></svg>',
    sail: '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M12 3c6 4 8 10 7 17H12z" fill="#33D1E0"/><path d="M5 23h16" stroke="#8EA8AF" stroke-width="1.6" stroke-linecap="round"/></svg>',
    wing: '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M3 14C6 6 14 3 23 6c-3 8-10 12-20 8z" fill="#FF6B3D"/><path d="M8 13l10-5" stroke="#06141A" stroke-width="1.4"/></svg>',
    foil: '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M4 9h18l-3 3H7z" fill="#EAF4F4"/><path d="M13 12v8M7 20h12" stroke="#EAF4F4" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  return `<div class="sport">${I.kite}<div><small>Kite (75 kg)</small><b>${z.kite}</b></div></div>
  <div class="sport">${I.sail}<div><small>Windsurf</small><b>${z.sail}</b></div></div>
  <div class="sport">${I.wing}<div><small>Wingfoil</small><b>${z.wing}</b></div></div>
  <div class="sport">${I.foil}<div><small>Windfoil</small><b>${z.foil}</b></div></div>`;
}

export function waveBars(v, W) {
  const H = 70; if (!v || !v.length) return '';
  const mx = Math.max(1, ...v.map(x => x || 0)); const bw = W / v.length; let s = '';
  v.forEach((x, i) => { const h = ((x || 0) / (mx * 1.15)) * (H - 30); s += `<rect x="${(i * bw + 1.5).toFixed(1)}" y="${(H - 14 - h).toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="#33D1E0" opacity="${(.35 + (x || 0) / mx * .6).toFixed(2)}"/>`; if (i % 6 === 0) s += `<text x="${(i * bw + 1).toFixed(1)}" y="${H - 2}" class="t9">+${i}h</text>`; });
  const im = v.indexOf(Math.max(...v)); s += `<text x="${W - 2}" y="10" text-anchor="end" class="t9">máx ${fmt1(v[im])} m (+${im} h)</text>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Altura de ola próximas 24 horas">${s}</svg>`;
}
