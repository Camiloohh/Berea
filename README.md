# Berea

**La Biblia en la web, como un libro real, con una comunidad que estudia junto a cada versículo.**

El nombre viene de Hechos 17:11: los de Berea «escudriñaban cada día las Escrituras».

![Estudio palabra por palabra del Salmo 23](docs/estudio.png)

## Qué hace

- **Leer.** Un libro 3D que se hojea con el ratón, el teclado o el dedo; en celulares, lectura continua. Voz en alto, temas claro y oscuro, y funciona sin conexión con lo que ya abriste.
- **31 Biblias en 20 idiomas**, más el hebreo, el arameo y el griego originales y su romanización.
- **Estudiar.** Comparar versiones, leer palabra por palabra con su origen, seguir referencias cruzadas y buscar en todo el texto, también en el original escribiendo con letras latinas (`agape`).
- **Marcar.** Rotulador de colores, notas, marcapáginas y conexiones entre pasajes. Sin cuenta se guardan en el dispositivo; con cuenta, viajan contigo.
- **Compartir.** Reflexiones, preguntas, testimonios y enseñanzas unidas al versículo del que hablan, con respuestas, denuncias y moderación.
- **En español e inglés**, para invitados y para quien entra con Google.

## Principios

- **Rápida en equipos modestos.** `npm run test:perf` simula un celular, una tableta y una laptop lentos.
- **Barata de mantener.** Cabe en el plan gratuito de Cloudflare: la Biblia son archivos estáticos y el servidor solo atiende a la comunidad.
- **Privada.** Sin publicidad ni rastreadores. No se guardan el correo ni la foto de nadie, ni imágenes, videos o audios.

## Tecnología

| Parte | Con qué |
|---|---|
| Interfaz | SolidJS, TypeScript y Vite. El libro es HTML y CSS 3D, sin motor gráfico |
| Servidor | Cloudflare Workers con Hono |
| Datos | Cloudflare D1 (SQLite) con búsqueda de texto completo |
| Pruebas | Vitest y Playwright |

## Verla en tu computador

Necesitas Node 22.18 o superior y, para las pruebas de interfaz, Google Chrome.

Los textos bíblicos no están en el repositorio por su tamaño. La primera vez hay que descargarlos y prepararlos como explica [Regenerar o añadir textos](#regenerar-o-añadir-textos).

```
npm install
npm run data
npm run db:local
npm run dev
```

Abre http://localhost:5173. Para el acceso de prueba sin Google, copia `.dev.vars.example` como `.dev.vars`; solo funciona en `localhost`.

`npm run preview` sirve la versión final en http://localhost:8787, igual que en producción.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run check` | Revisa los tipos |
| `npm test` | Prueba el lector de citas y los textos generados |
| `npm run test:api` | Prueba la API (con el servidor local encendido) |
| `npm run test:ui` | Recorre la web como una persona, en Chrome |
| `npm run test:perf` | Mide celular, tableta y laptop lentos |
| `npm run data` | Regenera `public/bible` desde `data/raw` |

Las pruebas crean usuarios y aportes en la base **local**. Para vaciarla: borra `.wrangler/state` con el servidor apagado y ejecuta `npm run db:local`.

## Dónde está cada cosa

- `src/bible`: libro y paginado (`engine.ts`, `paginate.ts`), rotulador (`pen.ts`), casillas de páginas (`Pages.tsx`), estudio y búsqueda.
- `src/lib/view.tsx`: carga cada página al abrirla. No usa `<Suspense>`, porque ocultaría la página entera mientras llega un dato.
- `src/community`: aportes, comentarios, compositor del inicio (`Quick.tsx`) y editor completo.
- `src/pages/Home.tsx`: inicio con el versículo del día, las publicaciones y la tabla de libros.
- `worker`: API, acceso con Google y sesiones.
- `shared`: libros, citas y tipos que usan ambos lados.
- `worker/pages.ts`, `scripts/prerender.mjs`: lo que leen los buscadores.
- `shared/versions.ts`: catálogo de versiones, con su idioma y su licencia.
- `scripts`: convierten los textos originales en `public/bible`. `data/etym.txt` y `data/gloss-es.txt` se editan a mano.
- `migrations`: tablas de la base de datos.

Lo que marca un invitado queda en su dispositivo. Al entrar se une a su cuenta; si hay dos cambios sobre lo mismo, gana el más reciente.

## Palabras y etimologías

El origen de cada palabra tiene tres capas, y la web distingue siempre cuál es cuál:

1. **Ficha propia** para las palabras principales, en `data/etym.txt`: una línea con el número Strong, otra en español y otra en inglés. Las citas se enlazan solas y `npm test` comprueba que cada versículo citado contiene la palabra.
2. **Derivación de Strong** (1890) para casi todas, traducida por `scripts/derivation.mjs`.
3. **Comunidad:** cualquiera propone una explicación, que aparece como «Sin verificar» hasta que alguien de `MOD_EMAILS` la aprueba en `/moderacion`. Si se edita, vuelve a quedar sin verificar.

## Regenerar o añadir textos

`public/bible` y `data/raw` no van en Git por su tamaño: guarda una copia de `data/raw`. Para rehacerla:

- `data/raw/<carpeta>/x/`: archivos USFM de cada versión, desde eBible.org. Las carpetas están en `SRC`, en `scripts/build-data.mjs`.
- `data/raw/step/`: `tahot-*`, `tagnt-*`, `tbesh` y `tbesg`, de [STEPBible-Data](https://github.com/STEPBible/STEPBible-Data).
- `data/raw/strongs/`: `greek.js` y `hebrew.js`, de [Open Scriptures](https://github.com/openscriptures/strongs).
- `data/raw/xref/x/cross_references.txt`: de OpenBible.info.

Para añadir una versión: una línea en `shared/versions.ts`, otra en `SRC` y `npm run data`. Antes, lee su página de licencia: que esté en eBible no significa que se pueda redistribuir. El plan gratuito de Cloudflare admite 20.000 archivos por publicación; ahora son unos 11.100.

Todas las versiones usan la numeración más común, para que el mismo versículo coincida al compararlas.

## Buscadores

- Al compilar, `scripts/prerender.mjs` crea una página por capítulo e idioma (2.378), con su título, descripción, dirección oficial y texto. Son estáticas.
- `worker/pages.ts` sirve `/robots.txt` y `/sitemap.xml`, y pone título y descripción a cada aporte para que se vea bien al compartirlo.
- Sin `SITE_URL` las páginas no llevan imagen para redes ni enlaces entre idiomas, que exigen la dirección completa.

## Textos y licencias

- La lista completa, con titulares y licencias, está en `shared/versions.ts` y se muestra en `/acerca`. Son textos de dominio público, CC BY o CC BY-SA, vía [eBible.org](https://ebible.org). Solo se adaptaron el formato y la numeración.
- Hebreo, griego, romanización y significados breves: [STEP Bible](https://www.stepbible.org), Tyndale House, CC BY 4.0. Parte de los significados en español está revisada en `data/gloss-es.txt`.
- Derivaciones: diccionarios de Strong, edición digital de Open Scriptures, CC BY-SA.
- Referencias cruzadas: [OpenBible.info](https://www.openbible.info/labs/cross-references/), CC BY.

RVR1960, NVI, LBLA y otras versiones modernas tienen derechos de autor: requieren permiso escrito de sus editoriales. La danesa de 1931 se descartó porque su Antiguo Testamento sigue protegido.

El código todavía no tiene una licencia de uso: mientras no se elija una, todos los derechos quedan reservados. Los textos conservan cada uno la suya.
