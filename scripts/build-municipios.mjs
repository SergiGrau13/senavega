// Genera data/municipios.json: municipios con costa (IGN via es-atlas), punto de previsión en el mar y orientación de la playa
import fs from 'fs';
import * as topo from 'topojson-client';
import * as d3 from 'd3-geo';
import {createRequire} from 'module';
const require=createRequire(import.meta.url);
const SCI=require('spanish-cities-info');
const INE=Object.fromEntries(SCI.getAllCities().map(c=>[c.ineCode,c]));
const T=JSON.parse(fs.readFileSync('node_modules/es-atlas/es/municipalities.json'));
const W=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json'));
const foreign=topo.feature(W,W.objects.countries).features.filter(f=>['620','250','020','504','826'].includes(f.id));
const provs=Object.fromEntries(T.objects.provinces.geometries.map(g=>[g.id,g.properties.name]));
const CCAA={'03':'Comunitat Valenciana','12':'Comunitat Valenciana','46':'Comunitat Valenciana','04':'Andalucía','11':'Andalucía','14':'Andalucía','18':'Andalucía','21':'Andalucía','29':'Andalucía','41':'Andalucía','07':'Illes Balears','08':'Cataluña','17':'Cataluña','43':'Cataluña','15':'Galicia','27':'Galicia','36':'Galicia','33':'Asturias','39':'Cantabria','48':'País Vasco','20':'País Vasco','30':'Región de Murcia','35':'Canarias','38':'Canarias','51':'Ceuta','52':'Melilla'};
// arcs of national outline
const borderArcs=new Set(); const walk=a=>Array.isArray(a)?a.forEach(walk):borderArcs.add(a<0?~a:a);
walk(T.objects.border.geometries[0].arcs);
const rew=f=>{if(d3.geoArea(f)>2*Math.PI){const r=g=>g.type==='Polygon'?g.coordinates.forEach(x=>x.reverse()):g.coordinates.forEach(p=>p.forEach(x=>x.reverse()));r(f.geometry);}return f;};
const muniFeat=topo.feature(T,T.objects.municipalities).features.map(rew);
const land=rew(topo.feature(T,T.objects.border).features?topo.feature(T,T.objects.border).features[0]:topo.feature(T,T.objects.border));
const arcCoords=i=>{const a=topo.feature(T,{type:'LineString',arcs:[i]}).geometry.coordinates;return a;};
const isForeign=ll=>foreign.some(f=>d3.geoContains(f,ll));
const coastArc=new Map();
for(const i of borderArcs){const c=arcCoords(i); if(c.length<2) continue; const m=c[Math.floor(c.length/2)];
  const e=0.03; const nb=[[e,0],[-e,0],[0,e],[0,-e]].map(([a,b])=>[m[0]+a,m[1]+b]);
  if(nb.some(isForeign)) continue; coastArc.set(i,c);}
const slug=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/['’`]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const out=[]; const geoms=T.objects.municipalities.geometries;
const muniOf=new Map(); geoms.forEach((g,idx)=>muniOf.set(g.id,idx));
const len=c=>{let L=0;for(let i=1;i<c.length;i++)L+=d3.geoDistance(c[i-1],c[i]);return L*6371;};
geoms.forEach((g,idx)=>{const arcs=new Set();walk.call(null,[]);const w=a=>Array.isArray(a)?a.forEach(w):arcs.add(a<0?~a:a);w(g.arcs);
  const mine=[...arcs].filter(a=>coastArc.has(a)); if(!mine.length) return;
  const total=mine.reduce((s,a)=>s+len(coastArc.get(a)),0); if(total<0.3) return;
  // pick longest arc, its midpoint
  const best=mine.map(a=>coastArc.get(a)).sort((a,b)=>len(b)-len(a))[0];
  const m=best[Math.floor(best.length/2)], p0=best[Math.max(0,Math.floor(best.length/2)-1)], p1=best[Math.min(best.length-1,Math.floor(best.length/2)+1)];
  const feat=muniFeat[idx];
  // normal candidates
  const kx=Math.cos(m[1]*Math.PI/180); let dx=(p1[0]-p0[0])*kx, dy=p1[1]-p0[1]; const L=Math.hypot(dx,dy)||1; dx/=L; dy/=L;
  const off=0.012; let sea=null,bear=null;
  for(const sgn of [1,-1]){const nx=-dy*sgn, ny=dx*sgn; const q=[m[0]+nx*off/kx, m[1]+ny*off];
    if(!d3.geoContains(land,q) && !isForeign(q)){sea=q; bear=(Math.atan2(nx,ny)*180/Math.PI+360)%360; break;}}
  if(!sea){sea=m;bear=null}
  const c=d3.geoCentroid(feat);
  const prov=g.id.slice(0,2);
  const ine=INE[g.id]; if(!ine||!CCAA[prov]) return;
  out.push({id:g.id,name:ine.name,slug:slug(g.properties.name),prov:provs[prov]||prov,provId:prov,ccaa:ine.community,
    lat:+sea[1].toFixed(4),lon:+sea[0].toFixed(4),orient:bear==null?null:Math.round(bear),coastKm:+total.toFixed(1),clat:+c[1].toFixed(4),clon:+c[0].toFixed(4)});
});
// slug collisions
const seen={}; out.forEach(o=>{seen[o.slug]=(seen[o.slug]||0)+1}); out.forEach(o=>{if(seen[o.slug]>1) o.slug=o.slug+'-'+slug(o.prov)});
out.sort((a,b)=>a.ccaa.localeCompare(b.ccaa)||a.prov.localeCompare(b.prov)||a.name.localeCompare(b.name));
fs.writeFileSync('data/municipios.json',JSON.stringify(out,null,0));
// interior: nearest coastal municipality
const R=(a,b,c,d)=>d3.geoDistance([b,a],[d,c])*6371;
const coastIds=new Set(out.map(o=>o.id));
const interior=SCI.getAllCities().filter(c=>!coastIds.has(c.ineCode)).map(c=>{let best=null,bd=1e9;for(const o of out){const d=R(c.latitude,c.longitude,o.clat,o.clon);if(d<bd){bd=d;best=o;}}return [c.name,c.province,best.slug,Math.round(bd)];});
fs.writeFileSync('data/interior.json',JSON.stringify(interior));
const by={}; out.forEach(o=>by[o.ccaa]=(by[o.ccaa]||0)+1); console.log(out.length, by, out.filter(o=>o.orient==null).length,'sin orientación');
