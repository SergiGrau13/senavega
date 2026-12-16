// Guías (contenido propio)
const art = {
  bars: c => `<svg width="100%" height="100%" viewBox="0 0 220 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[...Array(10)].map((_, k) => { const h = 20 + Math.sin(k / 1.5) * 30 + 30; return `<rect x="${14 + k * 20}" y="${100 - h}" width="12" height="${h}" rx="3" fill="${c}" opacity="${.3 + k * .06}"/>`; }).join('')}</svg>`,
  kite: c => `<svg width="100%" height="100%" viewBox="0 0 220 120" aria-hidden="true"><path d="M60 55c30-40 90-40 120 0l-14 8c-25-25-67-25-92 0z" fill="${c}"/><path d="M74 63L120 108 166 63" stroke="#EAF4F4" stroke-opacity=".4" fill="none"/></svg>`,
  wing: c => `<svg width="100%" height="100%" viewBox="0 0 220 120" aria-hidden="true"><path d="M50 70C70 30 120 15 175 30c-15 45-60 62-125 40z" fill="${c}"/><path d="M40 96h140M110 82v14" stroke="#EAF4F4" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg>`,
  sail: c => `<svg width="100%" height="100%" viewBox="0 0 220 120" aria-hidden="true"><path d="M106 14c40 26 52 60 45 84h-45z" fill="${c}"/><path d="M105 12v86M60 104h110" stroke="#EAF4F4" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg>`,
  model: c => `<svg width="100%" height="100%" viewBox="0 0 220 120" aria-hidden="true">${[0, 1, 2].map(i => `<path d="M10 ${80 - i * 8} C60 ${30 + i * 10} 110 ${90 - i * 12} 210 ${40 + i * 6}" stroke="${c}" stroke-width="3" fill="none" opacity="${.4 + i * .25}"/>`).join('')}</svg>`
};
const tbl = (head, rows) => `<table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

export const GUIDES = [
  {
    slug: 'leer-prevision', short: 'Leer la previsión', tag: 'Guía básica', color: '#33D1E0', art: art.bars('#33D1E0'),
    title: 'Cómo leer una previsión de viento y olas', desc: 'Nudos, rachas, factor de racha, dirección y periodo de ola explicados con ejemplos.',
    html: `<h2>Viento medio y rachas</h2><p>El <b>viento medio</b> es la media de unos 10 minutos a 10 metros de altura. Las <b>rachas</b> son los picos que llegan durante ese tiempo. Para navegar importan las dos: el viento medio decide la talla de material y las rachas, lo cómodo y seguro que será el día.</p>
<p>Divide las rachas entre el viento medio y obtienes el <b>factor de racha</b>. Hasta 1,4 es un viento limpio; entre 1,4 y 1,6 se nota racheado; por encima de 1,6 lo marcamos como «muy racheado» y no lo damos como navegable.</p>
<h2>Nudos y otras unidades</h2><p>Usamos nudos porque es la unidad del mundo náutico. Un nudo es 1,852 km/h. Como referencia rápida: 10 kn son unos 18 km/h, 15 kn unos 28 km/h, 20 kn unos 37 km/h y 30 kn unos 56 km/h.</p>
<h2>La dirección: de dónde viene el viento</h2><p>La dirección indica <b>de dónde viene</b> el viento, no hacia dónde va. Un viento de levante (E) viene del este. Las flechas de Se Navega apuntan hacia donde sopla, como lo verías en el agua.</p>
<p>Lo importante es comparar la dirección con la orientación de la playa. Si el viento entra del mar es <b>onshore</b>; si va paralelo a la orilla es <b>side-shore</b>; si sale de tierra es <b>offshore o terral</b>, el más peligroso porque te aleja de la costa.</p>
<h2>Olas: altura, periodo y mar de fondo</h2><p>La <b>altura de ola</b> es la altura significativa (la media del tercio más alto). El <b>periodo</b> son los segundos entre olas: con periodos cortos (4–6 s) el mar está picado por el viento local; con periodos largos (10 s o más) llega mar de fondo de una borrasca lejana, con olas más ordenadas y potentes.</p>
<h2>La mejor ventana</h2><p>Para cada día buscamos el tramo de horas seguidas con 12 nudos o más, sin terral, sin rachas excesivas y con luz. Es la «mejor ventana» que ves marcada en coral.</p>`
  },
  {
    slug: 'viento-kitesurf', short: 'Viento para kitesurf', tag: 'Kitesurf', color: '#C6F432', art: art.kite('#C6F432'),
    title: '¿Cuánto viento necesitas para hacer kitesurf?', desc: 'Tabla de tallas de cometa según tu peso y los nudos, y cómo elegir el día.',
    html: `<p>Con una tabla normal y una cometa grande, el kitesurf empieza a funcionar a partir de 12 nudos. El rango más cómodo está entre 15 y 22 nudos. Por encima de 25 necesitas una cometa pequeña y experiencia; por encima de 35 no es recomendable salir.</p>
<h2>Talla de cometa según el viento (rider de 75 kg)</h2>${tbl(['Viento medio', 'Cometa', 'Comentario'], [['12–14 kn', '12–14 m²', 'Mejor con tabla grande o foil'], ['15–18 kn', '10–12 m²', 'Rango ideal para aprender'], ['19–23 kn', '8–9 m²', 'Viento potente'], ['24–28 kn', '6–7 m²', 'Nivel medio-avanzado'], ['29–35 kn', '5 m²', 'Solo avanzados']])}
<p>Una regla rápida: <b>peso en kg × 2,2 ÷ nudos</b> da una talla aproximada en m². Si pesas más, sube una talla; si pesas menos, baja.</p>
<h2>Qué mirar además de los nudos</h2><ul><li><b>Dirección:</b> nunca con terral. Lo ideal es side-shore o side-onshore.</li><li><b>Rachas:</b> con factor de racha por encima de 1,5 la cometa tira a tirones.</li><li><b>Espacio:</b> en verano muchas playas tienen zonas de baño balizadas donde no se puede navegar.</li></ul>`
  },
  {
    slug: 'viento-wingfoil-windfoil', short: 'Viento para wingfoil', tag: 'Wingfoil · windfoil', color: '#FF6B3D', art: art.wing('#FF6B3D'),
    title: 'El viento ideal para wingfoil y windfoil', desc: 'Desde 10 nudos: cuándo sale a cuenta el foil y qué tamaño de ala elegir.',
    html: `<p>El foil levanta la tabla del agua y reduce mucho el rozamiento, así que funciona con menos viento que el kite o el windsurf clásicos. El windfoil empieza a planear con 9–10 nudos y el wingfoil con 12–14 nudos con un ala grande.</p>
<h2>Tamaño de ala de wing (75 kg)</h2>${tbl(['Viento medio', 'Ala'], [['10–12 kn', '6–6,5 m²'], ['13–16 kn', '5–5,5 m²'], ['17–20 kn', '4–4,5 m²'], ['21–25 kn', '3,5 m²'], ['26 kn o más', '3 m² o menos']])}
<h2>Días de foil</h2><p>Los días «justos» de 9 a 12 nudos, que para el kite o el windsurf se quedan cortos, suelen ser buenos días de foil. En Se Navega los marcamos como «Justo: solo foil». Cuidado con el fondo: el foil necesita al menos un metro de agua.</p>`
  },
  {
    slug: 'viento-windsurf', short: 'Viento para windsurf', tag: 'Windsurf', color: '#FFC93C', art: art.sail('#FFC93C'),
    title: 'Viento para windsurf: vela y tabla según los nudos', desc: 'Superficie de vela recomendada según el viento y tu peso.',
    html: `<p>Para planear con una tabla de freeride hacen falta unos 12–14 nudos con una vela grande. Entre 16 y 25 nudos es el rango más divertido; por encima de 30 solo para velas pequeñas y nivel alto.</p>
<h2>Superficie de vela (75 kg)</h2>${tbl(['Viento medio', 'Vela'], [['10–12 kn', '7,5–8,5 m²'], ['13–16 kn', '6,5–7 m²'], ['17–20 kn', '5,3–5,8 m²'], ['21–25 kn', '4,7–5 m²'], ['26–30 kn', '4–4,4 m²']])}
<p>Si pesas 90 kg, suma alrededor de medio metro a cada talla; si pesas 60 kg, réstalo.</p>
<h2>Elegir el día</h2><p>Mira la mejor ventana del día y el factor de racha. Con olas, fíjate en el periodo: el mar de fondo ordenado con viento side-shore es el día perfecto de olas.</p>`
  },
  {
    slug: 'modelos-y-metodologia', short: 'Modelos y metodología', tag: 'Metodología', color: '#8EA8AF', art: art.model('#33D1E0'),
    title: 'Modelos y metodología de Se Navega', desc: 'De dónde salen los datos, cada cuánto se actualizan y cómo calculamos si se navega.',
    html: `<h2>Fuentes de datos</h2><p>Los datos de viento y temperatura vienen de la API de <a href="https://open-meteo.com/" rel="noopener">Open-Meteo</a>, que elige el mejor modelo disponible para cada punto: AROME de Météo-France (alta resolución, cerca de la costa), ICON del servicio meteorológico alemán y el modelo global de ECMWF. Las olas, el mar de fondo y la temperatura del agua salen de su API marina.</p>
<h2>Un punto en el mar por municipio</h2><p>Para cada uno de los municipios con costa de España (límites del Instituto Geográfico Nacional) calculamos su tramo de costa principal, un punto de previsión a poco más de un kilómetro mar adentro y la orientación de la playa.</p>
<h2>Frecuencia de actualización</h2><ul><li>Cataluña: cada hora.</li><li>Resto de la costa: cada 3 horas.</li><li>Estado del mar: cada 6 horas.</li></ul><p>Los modelos se recalculan varias veces al día, así que estas frecuencias recogen cada nueva pasada. Al cambiar de modelo en la página de un municipio, los datos se piden al momento.</p>
<h2>Cuándo decimos «se navega»</h2><ul><li>Viento medio entre 12 y 35 nudos.</li><li>Factor de racha (rachas ÷ viento medio) de 1,6 o menos.</li><li>Viento que no sea terral: lo calculamos con el ángulo entre la dirección del viento y la orientación de la playa (hasta 45° onshore, de 45° a 100° side-shore, más de 100° offshore).</li><li>Con luz de día, entre el amanecer y el atardecer.</li></ul>
<p>Es una previsión orientativa. Comprueba siempre las condiciones reales, las normas de la playa y tu nivel antes de entrar al agua.</p>`
  }
];
