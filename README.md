# Cálculo eléctrico (PWA)

Cargas monofásicas y trifásicas con autorellenado (ingresado > típico > calculado), equilibrio de fases y exportación a Markdown con ecuaciones LaTeX.

## Publicar en GitHub Pages
1. Sube todo el contenido de esta carpeta a un repositorio.
2. Settings > Pages > Deploy from a branch > `main` / carpeta raíz.
3. Abre `https://TU_USUARIO.github.io/NOMBRE_REPO/` y, en el celular, "Agregar a pantalla de inicio".

## Probar en local
`python3 -m http.server 8000` y abre http://localhost:8000 (los módulos JS no funcionan abriendo el archivo con doble clic).

## Pruebas del núcleo
`node --test tests/calc.test.mjs`

## Estructura
- `js/core/schema.js`: contrato de datos del proyecto (versionado). Todo módulo futuro lee y escribe este formato.
- `js/core/calc.js`: cálculos puros, sin DOM.
- `js/core/report.js`: exportación a Markdown.
- `data/tipicos.json`: base de valores típicos editable. **Los valores incluidos son provisorios; reemplazar por los de la norma y anotar la fuente.**
- `sw.js`: funcionamiento sin conexión. Al cambiar archivos, sube el número de versión `V`.

## Ajustes y nube
- Pestaña «Ajustes y nube»: constantes, fórmulas y tipos de carga editables (se guardan en este navegador; se pueden exportar/importar y guardar en GitHub).
- Las fórmulas usan un evaluador restringido (ver `js/core/formulas.js`). Importar un `ajustes.json` ajeno aplica sus fórmulas: revísalas antes.
- `js/core/nube.js` usa la API de contenidos de GitHub con un token propio. Para otro backend, reemplaza ese archivo manteniendo `leer`, `escribir` y `listar`.

## Pendiente (próximas etapas)
Modo intervención (estado actual vs propuesto), horarios y simultaneidad, conductores y caída de tensión, protecciones, banco de condensadores, FV, guardado en GitHub por API, gráficos.
