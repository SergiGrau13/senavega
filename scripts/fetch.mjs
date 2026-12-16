// Descarga la previsión de Open-Meteo respetando el límite gratuito (10.000 llamadas/día):
//  · Cataluña: previsión cada hora
//  · Resto de España: previsión cada 3 horas
//  · Estado del mar (todas): cada 6 horas
// El estado anterior se lee de la web publicada (data/snapshot.json), así no hace falta guardar datos en el repo.
import fs from 'fs';

const SITE = process.env.SITE_URL || 'https://sergigrau13.github.io/senavega';
const FORCE = process.env.FORCE_ALL === '1';
const munis = JSON.parse(fs.readFileSync('data/municipios.json'));
const now = new Date();
const hourUTC = now.getUTCHours();
const MAXAGE = { cat: 50 * 60e3, rest: 170 * 60e3, mar: 350 * 60e3 }; // margen por si un run se retrasa

let prev = { m: {} };
try { prev = JSON.parse(fs.readFileSync('.cache/snapshot.json')); console.log('Snapshot de la caché:', prev.updated); } catch { }
if (!prev.updated) try {
  const r = await fetch(`${SITE}/data/snapshot.json`, { cache: 'no-store' });
  if (r.ok) prev = await r.json();
  console.log('Snapshot anterior:', prev.updated, Object.keys(prev.m || {}).length, 'municipios');
} catch (e) { console.log('Sin snapshot anterior:', e.message); }
const snap = { updated: now.toISOString(), m: prev.m || {} };

const age = (iso) => iso ? now - new Date(iso) : Infinity;
const isCat = m => m.ccaa === 'Cataluña';
const needF = munis.filter(m => { const p = snap.m[m.id]; return FORCE || !p || !p.t || age(p.fu) > (isCat(m) ? MAXAGE.cat : MAXAGE.rest) || (!isCat(m) && hourUTC % 3 === 0 && age(p.fu) > 60 * 60e3); });
const needM = munis.filter(m => { const p = snap.m[m.id]; return FORCE || !p || !p.mt || age(p.mu) > MAXAGE.mar || (hourUTC % 6 === 0 && age(p.mu) > 60 * 60e3); });
console.log(`Este run: previsión ${needF.length} · mar ${needM.length} (hora UTC ${hourUTC})`);

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url) {
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(url);
      if (r.status === 429) { console.log('429, esperando'); await sleep(65000); continue; }
      if (!r.ok) { console.log('HTTP', r.status, (await r.text()).slice(0, 200)); await sleep(3000); continue; }
      return await r.json();
    } catch (e) { console.log('Error', e.message); await sleep(3000); }
  }
  return null;
}
const chunk = (a, n) => a.reduce((o, x, i) => (i % n ? o[o.length - 1].push(x) : o.push([x]), o), []);
const r1 = a => a ? a.map(v => v == null ? null : Math.round(v * 10) / 10) : null;
const ri = a => a ? a.map(v => v == null ? null : Math.round(v)) : null;
const ll = g => `latitude=${g.map(m => m.lat).join(',')}&longitude=${g.map(m => m.lon).join(',')}`;

for (const g of chunk(needF, 40)) {
  const url = `https://api.open-meteo.com/v1/forecast?${ll(g)}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,temperature_2m,cloud_cover,precipitation&daily=sunrise,sunset&wind_speed_unit=kn&timezone=auto&forecast_days=5`;
  const j = await get(url); if (!j) continue;
  const arr = Array.isArray(j) ? j : [j];
  arr.forEach((d, i) => {
    const m = g[i]; if (!d || !d.hourly) return;
    const p = snap.m[m.id] || {};
    Object.assign(p, {
      tz: d.timezone, t: d.hourly.time, ws: r1(d.hourly.wind_speed_10m), wg: r1(d.hourly.wind_gusts_10m), wd: ri(d.hourly.wind_direction_10m),
      ta: r1(d.hourly.temperature_2m), cc: ri(d.hourly.cloud_cover), pr: r1(d.hourly.precipitation), sr: d.daily.sunrise, ss: d.daily.sunset, fu: now.toISOString()
    });
    snap.m[m.id] = p;
  });
  await sleep(1500);
}
for (const g of chunk(needM, 40)) {
  const url = `https://marine-api.open-meteo.com/v1/marine?${ll(g)}&hourly=wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_period,sea_surface_temperature&timezone=auto&forecast_days=5`;
  const j = await get(url); if (!j) continue;
  const arr = Array.isArray(j) ? j : [j];
  arr.forEach((d, i) => {
    const m = g[i]; if (!d || !d.hourly) return;
    const p = snap.m[m.id] || {};
    p.mt = { t: d.hourly.time, wh: r1(d.hourly.wave_height), wp: r1(d.hourly.wave_period), wdir: ri(d.hourly.wave_direction), sh: r1(d.hourly.swell_wave_height), sp: r1(d.hourly.swell_wave_period), sst: r1(d.hourly.sea_surface_temperature) };
    p.mu = now.toISOString();
    snap.m[m.id] = p;
  });
  await sleep(1500);
}
fs.mkdirSync('.cache', { recursive: true });
fs.writeFileSync('.cache/snapshot.json', JSON.stringify(snap));
const ok = Object.values(snap.m).filter(p => p.t).length;
console.log(`Snapshot: ${ok}/${munis.length} con previsión, ${Object.values(snap.m).filter(p => p.mt).length} con mar`);
