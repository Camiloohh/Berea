<img src="docs/logo/berea-fiel.svg" width="96" alt="">

# Berea

**La Biblia en la web, como un libro real, con una comunidad que estudia junto a cada versículo.**

El nombre viene de Hechos 17:11: los de Berea «escudriñaban cada día las Escrituras».

![Estudio palabra por palabra del Salmo 23](docs/estudio.png)

<p><img src="docs/celular-leer.png" width="240" alt="Lectura en el celular con Juan 3:16 elegido"> <img src="docs/celular-estudiar.png" width="240" alt="Panel de estudio en el celular, con tema oscuro"></p>

## Qué hace

- **Leer.** Un libro 3D que se hojea con el ratón, el teclado o el dedo; en celulares, lectura continua. Voz en alto, temas claro y oscuro.
- **Sin internet.** Lo que ya abriste sigue ahí, y puedes descargar Biblias enteras con su material de estudio.
- **31 Biblias en 20 idiomas**, más el hebreo, el arameo y el griego originales y su romanización.
- **Estudiar.** Comparar versiones, leer palabra por palabra con su origen, seguir referencias cruzadas y buscar en todo el texto, también en el original escribiendo con letras latinas (`agape`).
- **Lenguas originales.** La gramática de cada palabra explicada con sencillez, las diferencias entre ocho ediciones griegas, los diccionarios de Abbott-Smith (griego) y Brown-Driver-Briggs (hebreo) y una concordancia completa que se filtra por libro y por forma.
- **Taller de estudio.** Cuadernos por tema con versículos, palabras, conexiones y textos propios en el orden que quieras; se exportan a Word y PDF con sus citas. Los cuatro evangelios en paralelo, relato por relato. Y dos comentarios clásicos junto a cada versículo, en inglés.
- **Profecía y fin de los tiempos.** El Antiguo Testamento que resuena en Apocalipsis, lado a lado. Las posturas premilenial, amilenial, postmilenial y preterista sobre un mismo pasaje, con sus argumentos y fuentes y sin tomar partido. Y una línea de tiempo de reyes, profetas, imperios y profecías que marca las fechas discutidas.
- **Mapas.** Casi 800 lugares de la Biblia sobre el relieve real, con sus versículos y lo segura que es su ubicación, y recorridos parada a parada: Abraham, el Éxodo, David, Jesús, Pablo y otros.
- **Árbol de la Vida.** Casi 800 personas de Adán a Jesús, con las listas de Mateo 1 y Lucas 3 a la vista. Se recorre, se abren y cierran familias, y cada persona tiene su ficha y sus versículos.
- **Planes de lectura.** Ocho listos y uno a tu medida, con avance y recordatorio en tu calendario.
- **Grupos privados.** Para iglesias, células y clases: se entra con invitación, se conversa y se sigue un plan juntos.
- **Marcar.** Rotulador de colores, notas, marcapáginas y conexiones entre pasajes. Sin cuenta se guardan en el dispositivo; con cuenta, viajan contigo.
- **Compartir.** Reflexiones, preguntas, testimonios y enseñanzas unidas al versículo del que hablan, con respuestas, denuncias y moderación.
- **En el celular**, como web o como aplicación de Android.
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
| Android | Java sin librerías: abre la web a pantalla completa con Chrome (Trusted Web Activity). Pesa 30 KB |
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
- `src/study`: cuadernos, evangelios en paralelo, comentarios, Apocalipsis, posturas, línea de tiempo, planes de lectura, mapas (`chart.ts` es el lienzo) y Árbol de la Vida (`crown.ts` calcula su forma y `canopy.ts` lo dibuja).
- `src/lib/offline.ts`, `src/bible/Offline.tsx`: descargas para usar sin internet. Qué archivos lleva cada una lo decide `scripts/packs.mjs`.
- `shared/gospels.ts`, `shared/revelation.ts`, `shared/places.ts`, `shared/views.ts`, `shared/timeline.ts`, `shared/plans.ts`, `shared/journeys.ts`: sus tablas, que se editan a mano. `npm test` comprueba que cada cita exista.
- `worker`: API, acceso con Google y sesiones. `worker/groups.ts`: grupos privados; a quien no es miembro se le responde que no existen.
- `public/geo`: mapas ya preparados. `scripts/places.tsv` tiene los nombres en español.
- `scripts/people.txt`: quién es hijo de quién en el árbol, escrito a mano con sangrías. `node scripts/people.mjs --ver` lo convierte en `src/study/tree` y avisa si un padre y un hijo no se nombran juntos en el texto. `shared/people.ts` tiene las fichas.
- `shared`: libros, citas y tipos que usan ambos lados.
- `worker/pages.ts`, `scripts/prerender.mjs`: lo que leen los buscadores. Los títulos están en `shared/seo.ts` y los de cada recorrido, en `shared/trips.ts`; la aplicación usa los mismos.
- `shared/versions.ts`: catálogo de versiones, con su idioma y su licencia.
- `src/lib/logo.tsx`: el logo, que toma el color del sitio donde se pone. El original está en `docs/logo`.
- `android`: la aplicación.
- `scripts`: convierten los textos originales en `public/bible`. `data/etym.txt` y `data/gloss-es.txt` se editan a mano.
- `migrations`: tablas de la base de datos. Si una versión nueva trae una migración, `npm run db:remote` va antes que `npm run deploy`.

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
- `data/raw/bdb/`: `BrownDriverBriggs.xml` y `LexicalIndex.xml`, de [HebrewLexicon](https://github.com/openscriptures/HebrewLexicon).
- `data/raw/jfb/complete.json` y `data/raw/mhenry/complete.json`: comentarios `jamieson-fausset-brown` y `matthew-henry` de [bible.helloao.org](https://bible.helloao.org) (`/api/c/<comentario>/complete.json`).
- `data/raw/xref/x/cross_references.txt`: de OpenBible.info.

Los mapas sí están en el repositorio (`public/geo`, unos 400 KB). Solo hay que rehacerlos, con `node scripts/geo.mjs`, si cambian los nombres o las fuentes, que van en `data/raw/geo/`:

- `ancient.jsonl`: de [Bible-Geocoding-Data](https://github.com/openbibleinfo/Bible-Geocoding-Data).
- `ne_10m_land`, `ne_10m_minor_islands`, `ne_10m_lakes` y `ne_10m_rivers_lake_centerlines` (`.geojson`): de [Natural Earth](https://www.naturalearthdata.com).
- `relief/<z>-<x>-<y>.png`: teselas `terrarium` de [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), nivel 6 (x 33-41, y 23-27) y nivel 8 (x 152-154, y 102-106).

Para añadir una versión: una línea en `shared/versions.ts`, otra en `SRC` y `npm run data`. Antes, lee su página de licencia: que esté en eBible no significa que se pueda redistribuir. El plan gratuito de Cloudflare admite 20.000 archivos por publicación; ahora son unos 14.200.

Todas las versiones usan la numeración más común, para que el mismo versículo coincida al compararlas.

## Aplicación de Android

`android/` es una aplicación mínima que muestra https://berea.site con el Chrome del teléfono, sin su barra. Todo cambio de la web llega solo; únicamente hay que publicar otra versión si cambian el icono, el nombre o los atajos. Necesita Android 8 o superior.

Con JDK 17, el SDK de Android 35 y Gradle 8.14, desde `android/`:

```
gradle assembleDebug
```

**Pantalla completa.** Chrome solo quita su barra si `public/.well-known/assetlinks.json`, ya publicado en la web, contiene la huella SHA-256 de la firma con la que se hizo la aplicación. Cada computador firma las pruebas con su propia clave: mira la tuya con `gradle signingReport`.

**Firma de publicación.** Se crea una sola vez y no se puede perder. Desde `android/`:

```
keytool -genkeypair -v -keystore berea.jks -alias berea -keyalg RSA -keysize 4096 -validity 10000
```

Después crea `android/firma.properties` con `archivo=berea.jks`, `alias=berea` y `clave=` la que elegiste, añade su huella a `assetlinks.json` y compila con `gradle bundleRelease` (Google Play) o `gradle assembleRelease` (APK). Si se publica en Google Play, añade también la huella que muestra Play Console en «Firma de aplicaciones». Git ignora la clave y ese archivo: nunca los subas.

## Buscadores

- Al compilar, `scripts/prerender.mjs` crea una página por capítulo e idioma (2.378), con su título, descripción, dirección oficial y texto, y otra por herramienta, recorrido, relato de los Evangelios y capítulo de Apocalipsis (en inglés, con `/en` delante). Son estáticas.
- `worker/pages.ts` sirve `/robots.txt` y `/sitemap.xml`, y pone título y descripción a cada aporte para que se vea bien al compartirlo.
- Sin `SITE_URL` las páginas no llevan imagen para redes ni enlaces entre idiomas, que exigen la dirección completa.

## Textos y licencias

- La lista completa, con titulares y licencias, está en `shared/versions.ts` y se muestra en `/acerca`. Son textos de dominio público, CC BY o CC BY-SA, vía [eBible.org](https://ebible.org). Solo se adaptaron el formato y la numeración.
- Hebreo, griego, romanización y significados breves: [STEP Bible](https://www.stepbible.org), Tyndale House, CC BY 4.0. Parte de los significados en español está revisada en `data/gloss-es.txt`.
- Gramática de cada palabra y diferencias entre ediciones griegas: también de STEP Bible (TAHOT y TAGNT), CC BY 4.0. Las explicaciones de `shared/grammar.ts` son de Berea.
- Diccionario griego: G. Abbott-Smith, *A Manual Greek Lexicon of the New Testament* (1922), dominio público, en la edición de STEP Bible (TBESG), CC BY 4.0; `scripts/abbott.mjs` cambia el formato y enlaza las citas. Las definiciones hebreas de TBESH **no** se publican: exigen permiso de Online Bible.
- Personas del Árbol de la Vida: los versículos de cada una, de STEP Bible (TAHOT y TAGNT), CC BY 4.0; el parentesco y las fichas son de Berea.
- Diccionario hebreo: Brown, Driver y Briggs (1906), dominio público, en la edición de [Open Scriptures](https://github.com/openscriptures/HebrewLexicon), CC BY 4.0. Es una edición en curso: trae los sentidos y pocas citas. `scripts/bdb.mjs` cambia el formato y pasa las citas a nuestra numeración.
- Derivaciones: diccionarios de Strong, edición digital de Open Scriptures, CC BY-SA.
- Referencias cruzadas: [OpenBible.info](https://www.openbible.info/labs/cross-references/), CC BY.
- Mapas: lugares y versículos de [OpenBible.info](https://www.openbible.info/geo/), CC BY 4.0, con nombres en español de Berea; costas y ríos de Natural Earth, dominio público; relieve de Terrain Tiles, con datos de SRTM y GMTED2010 (USGS), ETOPO1 (NOAA) y EU-DEM (Copernicus, Unión Europea). La atribución completa está en `/acerca`.
- Reyes de Judá e Israel: cronología de E. R. Thiele (1951). Las alusiones de Apocalipsis y los resúmenes de las posturas son de Berea; las obras citadas están en `shared/views.ts`.

RVR1960, NVI, LBLA y otras versiones modernas tienen derechos de autor: requieren permiso escrito de sus editoriales. La danesa de 1931 se descartó porque su Antiguo Testamento sigue protegido.

El código todavía no tiene una licencia de uso: mientras no se elija una, todos los derechos quedan reservados. Los textos conservan cada uno la suya.
