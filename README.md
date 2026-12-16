# Se Navega

Previsión de viento y olas para kitesurf, windsurf, wingfoil y windfoil en todos los municipios de costa de España.

- **Datos:** Open-Meteo (previsión y API marina). Cataluña se actualiza cada hora, el resto de la costa cada 3 horas y el estado del mar cada 6 horas, para quedar dentro del plan gratuito (10.000 llamadas al día).
- **Municipios:** límites municipales del IGN (`es-atlas`); `scripts/build-municipios.mjs` calcula los municipios con costa, un punto de previsión en el mar y la orientación de la playa.
- **Web:** HTML estático generado por `scripts/build.mjs` y publicado en GitHub Pages con GitHub Actions (`.github/workflows/deploy.yml`).
- **Mapa en directo:** Leaflet con mapa base de OpenStreetMap (oscurecido con CSS) y partículas de viento calculadas en el navegador.

## Comandos

```
npm ci
npm run mock    # datos de prueba sin conexión
npm run fetch   # datos reales de Open-Meteo
npm run build   # genera dist/
```

## Dominio propio

Para usar senavega.com: añade la variable `CNAME=senavega.com`, cambia `SITE_URL` a `https://senavega.com` y `BASE_PATH` a vacío en el workflow, y configura el DNS según la documentación de GitHub Pages.
