// Datos sintéticos solo para probar el generador sin conexión (no se usa en producción)
import fs from 'fs';
const munis = JSON.parse(fs.readFileSync('data/municipios.json'));
const now = new Date(); const pad = n => String(n).padStart(2, '0');
const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
const t = [...Array(120)].map((_, i) => { const d = new Date(base.getTime() + i * 3600e3); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`; });
const days = [...Array(5)].map((_, i) => t[i * 24].slice(0, 10));
const snap = { updated: now.toISOString(), m: {} };
munis.forEach((m, k) => {
  const seed = (m.lat * 13 + m.lon * 7) % 6; const can = m.ccaa === 'Canarias';
  const ws = t.map((_, i) => { const h = i % 24, d = Math.floor(i / 24); const thermal = Math.max(0, Math.sin((h - 9) / 10 * Math.PI)); return Math.max(2, Math.round(((can ? 16 : 7) + thermal * (8 + seed) + Math.sin(d * 1.7 + seed) * 6) * 10) / 10); });
  snap.m[m.id] = {
    tz: can ? 'Atlantic/Canary' : 'Europe/Madrid', t, ws, wg: ws.map(v => Math.round(v * 1.33 * 10) / 10),
    wd: t.map((_, i) => Math.round((can ? 40 : 60 + seed * 40 + Math.sin(i / 12) * 30) % 360)),
    ta: t.map((_, i) => 14 + Math.sin((i % 24 - 8) / 12 * Math.PI) * 3), cc: t.map(() => 20), pr: t.map(() => 0),
    sr: days.map(d => d + 'T08:09'), ss: days.map(d => d + 'T17:24'), fu: now.toISOString(),
    mt: { t, wh: t.map((_, i) => Math.round((0.6 + Math.sin(i / 10) * .4 + seed / 10) * 10) / 10), wp: t.map(() => 6), wdir: t.map(() => 70), sh: t.map(() => .4), sp: t.map(() => 9), sst: t.map(() => can ? 20 : 14.2) }, mu: now.toISOString()
  };
});
fs.mkdirSync('.cache', { recursive: true });
fs.writeFileSync('.cache/snapshot.json', JSON.stringify(snap));
console.log('mock ok', Object.keys(snap.m).length);
