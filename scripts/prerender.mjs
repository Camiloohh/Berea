// Páginas para buscadores: cada capítulo tiene su propio HTML, con título, descripción y texto.
// Son archivos estáticos: no gastan servidor. Quien tiene JavaScript ve la aplicación normal.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BOOKS } from '../shared/books.ts'
import { EVENTS } from '../shared/gospels.ts'
import { JOURNEYS } from '../shared/journeys.ts'
import { build } from '../shared/kin.ts'
import { ABOUT, TWO } from '../shared/people.ts'
import { PLANS, planName } from '../shared/plans.ts'
import { ALLUSIONS, CHAPTERS } from '../shared/revelation.ts'
import { FACTS, PERIODS } from '../shared/timeline.ts'
import { PASSAGES, SCHOOLS } from '../shared/views.ts'
import { fromSpan, label, slug } from '../shared/refs.ts'
import { version } from '../shared/versions.ts'
import { plain } from './usfm.mjs'

const ROOT = join(import.meta.dirname, '..'), DIST = join(ROOT, 'dist')
const MAIN = { es: 'rv1909', en: 'bsb' } // las mismas de src/lib/prefs.ts
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…')
const HOME = {
  es: ['Berea: la Biblia en línea para leer y estudiar en comunidad', 'Lee la Biblia gratis en 31 versiones y en hebreo y griego. Compara traducciones, estudia cada palabra y comparte con una comunidad que lee contigo.', 'La Biblia en línea', 'Antiguo Testamento', 'Nuevo Testamento'],
  en: ['Berea: read and study the Bible online, together', 'Read the Bible free in 31 versions plus Hebrew and Greek. Compare translations, study every word and share with a community that reads with you.', 'The Bible online', 'Old Testament', 'New Testament'],
}
export function prerender() {
  const site = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8').match(/"SITE_URL":\s*"([^"]*)"/)[1].replace(/\/$/, '')
  if (!site) console.warn('SITE_URL está vacío en wrangler.jsonc: las páginas saldrán sin imagen ni dirección completa para redes.')
  const shell = readFileSync(join(DIST, 'index.html'), 'utf8')
  const done = new Set()
  const write = (path, { lang, title, desc, body, alt, data }) => {
    if (done.has(path)) throw new Error('Dos páginas con la misma dirección: ' + path)
    done.add(path)
    const url = site + path
    const head = [
      `<link rel="canonical" href="${url}" />`,
      `<meta property="og:title" content="${esc(title)}" />`, `<meta property="og:description" content="${esc(desc)}" />`,
      // Estas etiquetas exigen la dirección completa
      ...(site ? [`<meta property="og:url" content="${url}" />`, `<meta property="og:image" content="${site}/og.png" />`, ...Object.entries(alt ?? {}).map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${site}${p}" />`)] : []),
      ...(data ? [`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`] : []),
    ].join('\n    ')
    const html = shell
      .replace('<html lang="es">', () => (lang ? `<html lang="${lang}" data-lang="${lang}">` : '<html lang="es">'))
      .replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`)
      .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(desc))
      .replace('</head>', () => `  ${head}\n  </head>`)
      .replace('<div id="app"></div>', () => `<div id="app"><div id="pre">${body}</div></div>`)
    if (!html.includes('id="pre"') || !html.includes(esc(title))) throw new Error('index.html cambió: revisa scripts/prerender.mjs')
    writeFileSync(join(DIST, path + '.html'), html)
  }
  const at = (b, c, lang) => `/biblia/${slug(b, lang)}/${c}`
  const name = (b, c, lang) => label({ b, c, v1: 0, v2: 0 }, lang)
  let n = 0
  for (const lang of ['es', 'en']) {
    const [title, desc, h1, ot, nt] = HOME[lang], ver = MAIN[lang], vn = version(ver).name
    const books = (a, z) => `<ul>${BOOKS.slice(a, z).map((b) => `<li><a href="${at(b.n, 1, lang)}">${esc(b[lang])}</a></li>`).join('')}</ul>`
    write(`/${lang}`, { lang, title, desc, alt: { es: '/es', en: '/en', 'x-default': '/' }, body: `<h1>${h1}</h1><p>${desc}</p><h2>${ot}</h2>${books(0, 39)}<h2>${nt}</h2>${books(39, 66)}`, data: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Berea', url: `${site}/`, inLanguage: lang } })
    for (const b of BOOKS) {
      const text = JSON.parse(readFileSync(join(ROOT, `public/bible/${ver}/${b.n}.json`), 'utf8')).c
      mkdirSync(join(DIST, 'biblia', slug(b.n, lang)), { recursive: true })
      for (let c = 1; c <= b.ch; c++) {
        const vs = text[c - 1].map((v) => plain(v ?? '')), ref = name(b.n, c, lang)
        const nav = Array.from({ length: b.ch }, (_, i) => (i + 1 === c ? `<b>${c}</b>` : `<a href="${at(b.n, i + 1, lang)}">${i + 1}</a>`)).join(' ')
        write(at(b.n, c, lang), {
          lang, title: `${ref} · ${vn} | Berea`,
          desc: clip(`${lang === 'es' ? 'Lee' : 'Read'} ${ref} (${vn}): ${vs.filter(Boolean).join(' ')}`, 158),
          alt: { es: at(b.n, c, 'es'), en: at(b.n, c, 'en') },
          body: `<h1>${esc(ref)}</h1><p>${esc(vn)}</p>${vs.map((v, i) => (v ? `<p><sup>${i + 1}</sup> ${esc(v)}</p>` : '')).join('')}<nav><a href="/${lang}">Berea</a> · ${esc(b[lang])}: ${nav}</nav>`,
          data: site && { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Berea', `/${lang}`], [b[lang], at(b.n, 1, lang)], [ref, at(b.n, c, lang)]].map(([x, p], i) => ({ '@type': 'ListItem', position: i + 1, name: x, item: site + p })) },
        }); n++
      }
    }
  }
  write('/comunidad', { title: 'Comunidad: reflexiones, preguntas y testimonios | Berea', desc: 'Enseñanzas, preguntas, testimonios y reflexiones sobre la Biblia, unidas al pasaje del que hablan. Lee, responde y comparte la tuya.', body: '<h1>Comunidad</h1><p>Enseñanzas, preguntas, testimonios y reflexiones sobre la Biblia.</p>' })
  write('/evangelios', { title: 'Evangelios en paralelo: Mateo, Marcos, Lucas y Juan | Berea', desc: 'Lee el mismo relato en Mateo, Marcos, Lucas y Juan, uno al lado del otro y en la versión que prefieras.', body: `<h1>Evangelios en paralelo</h1><p>El mismo relato en Mateo, Marcos, Lucas y Juan.</p><ul>${EVENTS.map((e) => `<li><a href="/evangelios/${e.id}">${esc(e.es)}</a></li>`).join('')}</ul>` })
  const li = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`, cite = (a, z) => label(fromSpan(a, z), 'es')
  write('/apocalipsis', { title: 'El Antiguo Testamento en Apocalipsis | Berea', desc: 'Cada alusión de Apocalipsis a Daniel, Ezequiel, Isaías, Zacarías y los demás, junto al pasaje de donde viene.', body: `<h1>El Antiguo Testamento en Apocalipsis</h1>${CHAPTERS.map(([es], i) => `<h2>${i + 1}. ${esc(es)}</h2>${li(ALLUSIONS.filter((x) => x.c === i + 1).map((x) => `${cite(x.a, x.z)}: ${esc(x.es)} (${x.ot.map((o) => cite(o.a, o.z)).join('; ')})`))}`).join('')}` })
  write('/posturas', { title: 'Amilenial, postmilenial, premilenial y preterista: posturas comparadas | Berea', desc: 'Cómo entiende cada postura los pasajes más discutidos sobre el fin de los tiempos, con sus razones y sus fuentes, sin tomar partido.', body: `<h1>Posturas sobre el fin de los tiempos</h1>${SCHOOLS.map((s) => `<h2>${s.name.es}</h2><p>${esc(s.says.es)}</p>`).join('')}${li(PASSAGES.map((p) => `<a href="/posturas/${p.id}">${esc(p.q.es)}</a> (${cite(p.a, p.z)})`))}` })
  mkdirSync(join(DIST, 'posturas'), { recursive: true })
  for (const p of PASSAGES) write(`/posturas/${p.id}`, { title: `${p.q.es} ${cite(p.a, p.z)} | Berea`, desc: clip(`${cite(p.a, p.z)} según las posturas amilenial, postmilenial, premilenial y preterista. ${p.same.es}`, 158), body: `<h1>${esc(p.q.es)}</h1><p>${cite(p.a, p.z)}</p><p>${esc(p.same.es)}</p>${SCHOOLS.map((s) => `<h2>${s.name.es}</h2><p>${esc(p.v[s.id].say.es)}</p>${li(p.v[s.id].why.map((w) => esc(w.es)))}<p>${esc(p.v[s.id].ask.es)}</p>`).join('')}` })
  write('/linea-de-tiempo', { title: 'Línea de tiempo de la Biblia: reyes, profetas, imperios y profecías | Berea', desc: 'De Abraham a la primera iglesia: reyes de Judá e Israel, profetas, imperios y profecías, con las fechas discutidas marcadas.', body: `<h1>Línea de tiempo de la Biblia</h1>${PERIODS.map((p) => `<h2>${p.es}</h2>`).join('')}${li(FACTS.map((f) => `${esc(f.es)} (${f.from.y < 0 ? `${-f.from.y} a. C.` : `${f.from.y} d. C.`})`))}` })
  const places = JSON.parse(readFileSync(join(ROOT, 'public/geo/places.json'), 'utf8')), placeName = new Map(places.map((p) => [p[0], p[1]]))
  write('/mapas', { title: 'Mapas de la Biblia: lugares y recorridos | Berea', desc: `${places.length} lugares de la Biblia en un mapa con relieve, con sus versículos, y los viajes de Abraham, el Éxodo, Jesús y Pablo paso a paso.`, body: `<h1>Mapas de la Biblia</h1>${JOURNEYS.map((j) => `<h2>${esc(j.es)}</h2>${li(j.stops.map((s) => `${esc(placeName.get(s.place))}: ${esc(s.es)} (${s.refs.map(([a, z]) => cite(a, z)).join('; ')})`))}`).join('')}` })
  const kin = build(JSON.parse(readFileSync(join(ROOT, 'src/study/tree/people.json'), 'utf8'))), who = (p) => `<b>${esc(p.es)}</b>${ABOUT[p.id] ? `: ${esc(ABOUT[p.id].es)}` : ''}`
  write('/arbol', { title: 'Árbol genealógico de la Biblia: de Adán a Jesús | Berea', desc: `${kin.list.length} personas de la Biblia en un árbol interactivo, desde Adán hasta Jesús: quién fue cada una, su familia y en qué versículos aparece.`, body: `<h1>Árbol de la Vida: el árbol genealógico de la Biblia</h1><h2>De Adán a Jesús según Mateo</h2>${li(kin.matthew.map(who))}<h2>De David a Jesús según Lucas</h2>${li(kin.luke.slice(kin.luke.indexOf(kin.david)).map(who))}<h2>Otras personas</h2>${li(kin.list.filter((p) => ABOUT[p.id] && !kin.matthew.includes(p) && !kin.luke.includes(p)).map(who))}<h2>Mateo y Lucas dan dos listas</h2>${li(TWO.map((x) => esc(x.es)))}` })
  write('/planes', { title: 'Planes de lectura de la Biblia | Berea', desc: 'Lee la Biblia en un año, los Evangelios en un mes o un plan a tu medida, con tu avance y recordatorios, solo o en grupo.', body: `<h1>Planes de lectura</h1>${li(PLANS.map((p) => esc(planName(p.id, undefined, 'es'))))}` })
  write('/acerca', { title: 'Acerca de Berea', desc: 'Qué es Berea, cómo cuida tu privacidad y de dónde salen sus textos bíblicos, con sus licencias.', body: '<h1>Acerca de Berea</h1><p>Un lugar para leer y estudiar la Biblia juntos.</p>' })
  // Lo que necesita la web para abrirse sin internet (src/lib/offline.ts)
  const files = (dir) => { try { return readdirSync(join(DIST, dir)).map((f) => `/${dir}/${f}`) } catch { return [] } }
  writeFileSync(join(DIST, 'app.json'), JSON.stringify([...files('assets'), ...files('geo'), '/boot.js', '/icon.svg', '/manifest.webmanifest']))
  console.log(`${n} capítulos listos para buscadores`)
}
