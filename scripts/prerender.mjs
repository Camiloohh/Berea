// Páginas para buscadores: cada capítulo tiene su propio HTML, con título, descripción y texto.
// Son archivos estáticos: no gastan servidor. Quien tiene JavaScript ve la aplicación normal.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BOOKS } from '../shared/books.ts'
import { EVENTS, SHORT } from '../shared/gospels.ts'
import { JOURNEYS } from '../shared/journeys.ts'
import { build } from '../shared/kin.ts'
import { ABOUT, TWO } from '../shared/people.ts'
import { PLANS, planName } from '../shared/plans.ts'
import { ALLUSIONS, CHAPTERS } from '../shared/revelation.ts'
import { FACTS, PERIODS } from '../shared/timeline.ts'
import { PASSAGES, SCHOOLS } from '../shared/views.ts'
import { bookName, fromSpan, label, slug, unvid } from '../shared/refs.ts'
import { DESC, enPath, TITLE } from '../shared/seo.ts'
import { PAUL, tripPath, TRIPS } from '../shared/trips.ts'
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
  const crumbs = (...xs) => site && { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: xs.map(([x, p], i) => ({ '@type': 'ListItem', position: i + 1, name: x, item: site + p })) }
  const to = (p, lang) => (lang === 'en' ? enPath(p) : p)
  /** Enlaces a las herramientas, para que los buscadores las encuentren desde cualquier página. */
  const tools = (lang) => `<nav><a href="/${lang}">Berea</a>${Object.keys(TITLE).map((p) => ` · <a href="${to(p, lang)}">${esc(TITLE[p][lang])}</a>`).join('')}</nav>`
  let n = 0
  for (const lang of ['es', 'en']) {
    const [title, desc, h1, ot, nt] = HOME[lang], ver = MAIN[lang], vn = version(ver).name
    const books = (a, z) => `<ul>${BOOKS.slice(a, z).map((b) => `<li><a href="${at(b.n, 1, lang)}">${esc(b[lang])}</a></li>`).join('')}</ul>`
    write(`/${lang}`, { lang, title, desc, alt: { es: '/es', en: '/en', 'x-default': '/' }, body: `<h1>${h1}</h1><p>${desc}</p><h2>${ot}</h2>${books(0, 39)}<h2>${nt}</h2>${books(39, 66)}${tools(lang)}`, data: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Berea', url: `${site}/`, inLanguage: lang } })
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
          data: crumbs(['Berea', `/${lang}`], [b[lang], at(b.n, 1, lang)], [ref, at(b.n, c, lang)]),
        }); n++
      }
    }
  }
  const places = JSON.parse(readFileSync(join(ROOT, 'public/geo/places.json'), 'utf8')), kin = build(JSON.parse(readFileSync(join(ROOT, 'src/study/tree/people.json'), 'utf8')))
  const li = (xs) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`, ol = (xs) => li(xs).replace(/^<ul>/, '<ol>').replace(/<\/ul>$/, '</ol>')
  // Las herramientas, en los dos idiomas: las direcciones en inglés llevan «/en» delante (src/lib/router.ts)
  for (const lang of ['es', 'en']) {
    const L = (es, en) => (lang === 'es' ? es : en), go = (p) => to(p, lang), T = (x) => esc(x[lang])
    const text = (b) => JSON.parse(readFileSync(join(ROOT, `public/bible/${MAIN[lang]}/${b}.json`), 'utf8')).c
    const cite = (a, z) => label(fromSpan(a, z), lang), link = (a, z) => { const r = unvid(a); return `<a href="${at(r.b, Math.max(1, r.c), lang)}">${esc(cite(a, z))}</a>` }
    const page = (p, title, desc, body, parent) => {
      mkdirSync(join(DIST, go(p), '..'), { recursive: true })
      write(go(p), {
        lang, title: title.endsWith('Berea') ? title : `${title} | Berea`, desc: clip(desc, 158), body: body + tools(lang), alt: { es: p, en: enPath(p), 'x-default': p },
        data: crumbs(['Berea', `/${lang}`], ...(parent ? [[TITLE[parent][lang], go(parent)]] : []), [title, go(p)]),
      })
    }
    const root = (p, body, n = '') => page(p, TITLE[p][lang], DESC[p][lang].replace('{n}', n), body)
    root('/comunidad', `<h1>${L('Comunidad', 'Community')}</h1><p>${T(DESC['/comunidad'])}</p>`)
    root('/acerca', `<h1>${T(TITLE['/acerca'])}</h1><p>${T(DESC['/acerca'])}</p>`)
    root('/planes', `<h1>${L('Planes de lectura de la Biblia', 'Bible reading plans')}</h1><p>${T(DESC['/planes'])}</p>${li(PLANS.map((p) => esc(planName(p.id, undefined, lang))))}`)

    root('/evangelios', `<h1>${L('Evangelios en paralelo', 'Gospels in parallel')}</h1><p>${T(DESC['/evangelios'])}</p>${li(EVENTS.map((e) => `<a href="${go(`/evangelios/${e.id}`)}">${T(e)}</a>`))}`)
    const gospel = [40, 41, 42, 43].map(text)
    const verses = ({ a, z }) => { const x = unvid(a), y = unvid(z), out = []; for (let c = x.c; c <= y.c; c++) gospel[x.b - 40][c - 1].forEach((v, i) => { if (v && (c > x.c || i + 1 >= x.v) && (c < y.c || i + 1 <= y.v)) out.push(`<sup>${i + 1}</sup> ${esc(plain(v))}`) }); return out.join(' ') }
    for (const e of EVENTS) {
      const segs = e.at.flat(), own = segs.filter((s) => !s.other)
      page(`/evangelios/${e.id}`, `${e[lang]} · ${L('Evangelios en paralelo', 'Gospels in parallel')}`, `${e[lang]}: ${own.map((s) => cite(s.a, s.z)).join('; ')}. ${L('El relato en los Evangelios, uno al lado del otro.', 'The story in the Gospels, side by side.')} ${verses(own[0] ?? segs[0]).replace(/<sup>\d+<\/sup> /g, '')}`.replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
        `<h1>${T(e)}</h1>${segs.map((s) => `<h2>${link(s.a, s.z)}</h2><p>${verses(s)}</p>`).join('')}`, '/evangelios')
    }

    root('/apocalipsis', `<h1>${L('El Antiguo Testamento en Apocalipsis', 'The Old Testament in Revelation')}</h1>${CHAPTERS.map((c, i) => `<h2><a href="${go(`/apocalipsis/${i + 1}`)}">${i + 1}. ${esc(c[L(0, 1)])}</a></h2>`).join('')}`)
    CHAPTERS.forEach((c, i) => {
      const xs = ALLUSIONS.filter((x) => x.c === i + 1), name = `${bookName(66, lang)} ${i + 1}: ${c[L(0, 1)]}`
      page(`/apocalipsis/${i + 1}`, `${name} · ${L('El Antiguo Testamento en Apocalipsis', 'The Old Testament in Revelation')}`, `${name}. ${L('De dónde vienen sus imágenes', 'Where its images come from')}: ${xs.map((x) => x[lang]).join('; ')}.`,
        `<h1>${esc(name)}</h1>${li(xs.map((x) => `${link(x.a, x.z)}: ${T(x)} (${x.ot.map((o) => link(o.a, o.z)).join('; ')})`))}`, '/apocalipsis')
    })

    root('/posturas', `<h1>${L('Posturas sobre el fin de los tiempos', 'Views on the end times')}</h1>${SCHOOLS.map((s) => `<h2>${T(s.name)}</h2><p>${T(s.says)}</p>`).join('')}${li(PASSAGES.map((p) => `<a href="${go(`/posturas/${p.id}`)}">${T(p.q)}</a> (${cite(p.a, p.z)})`))}`)
    for (const p of PASSAGES) page(`/posturas/${p.id}`, `${p.q[lang]} ${cite(p.a, p.z)}`, `${cite(p.a, p.z)} ${L('según las posturas amilenial, postmilenial, premilenial y preterista.', 'in the amillennial, postmillennial, premillennial and preterist views.')} ${p.same[lang]}`,
      `<h1>${T(p.q)}</h1><p>${link(p.a, p.z)}</p><p>${T(p.same)}</p>${SCHOOLS.map((s) => `<h2>${T(s.name)}</h2><p>${T(p.v[s.id].say)}</p>${li(p.v[s.id].why.map(T))}<p>${T(p.v[s.id].ask)}</p>`).join('')}`, '/posturas')

    const year = (y) => (y < 0 ? `${-y} ${L('a. C.', 'BC')}` : L(`${y} d. C.`, `AD ${y}`))
    root('/linea-de-tiempo', `<h1>${L('Línea de tiempo de la Biblia', 'Bible timeline')}</h1>${PERIODS.map((p) => `<h2>${T(p)}</h2>`).join('')}${li(FACTS.map((f) => `${T(f)} (${year(f.from.y)})`))}`)

    const fits = (a, b) => (a.length + b.length < 158 ? `${a} ${b}` : a)
    const placeName = new Map(places.map((p) => [p[0], p[L(1, 2)]])), trip = (id) => `<a href="${go(tripPath(id))}">${T(id === PAUL.id ? PAUL : JOURNEYS.find((j) => j.id === id))}</a>`
    root('/mapas', `<h1>${L('Mapa de la Biblia', 'Bible map')}</h1><p>${T(DESC['/mapas']).replace('{n}', places.length)}</p><h2>${L('Viajes y recorridos', 'Journeys')}</h2>${li([PAUL.id, ...JOURNEYS.map((j) => j.id)].map((id) => `${trip(id)}: ${T(TRIPS[id].intro)}`))}<h2>${L('Lugares más nombrados', 'Most mentioned places')}</h2>${li(places.slice(0, 150).map((p) => esc(p[L(1, 2)])))}`, places.length)
    const stops = (j) => ol(j.stops.map((s) => `<b>${esc(placeName.get(s.place))}</b>: ${T(s)} (${s.refs.map(([a, z]) => link(a, z)).join('; ')})`))
    for (const j of JOURNEYS) page(tripPath(j.id), TRIPS[j.id].title[lang], fits(TRIPS[j.id].intro[lang], L(`${j.stops.length} paradas con sus versículos.`, `${j.stops.length} stops with their verses.`)),
      `<h1>${T(j)}</h1><p>${T(TRIPS[j.id].intro)}</p>${j.note ? `<p>${T(j.note)}</p>` : ''}${stops(j)}${PAUL.of.includes(j.id) ? li([PAUL.id, ...PAUL.of.filter((id) => id !== j.id)].map(trip)) : ''}`, '/mapas')
    page(tripPath(PAUL.id), TRIPS[PAUL.id].title[lang], TRIPS[PAUL.id].intro[lang], `<h1>${T(PAUL)}</h1><p>${T(TRIPS[PAUL.id].intro)}</p>${PAUL.of.map((id) => `<h2>${trip(id)}</h2><p>${T(TRIPS[id].intro)}</p>${stops(JOURNEYS.find((j) => j.id === id))}`).join('')}`, '/mapas')

    const who = (p) => `<b>${T(p)}</b>${ABOUT[p.id] ? `: ${T(ABOUT[p.id])}` : ''}`
    root('/arbol', `<h1>${L('Árbol genealógico de la Biblia', 'Bible family tree')}</h1><p>${T(DESC['/arbol']).replace('{n}', kin.list.length)}</p><h2>${L('De Adán a Jesús según Mateo', 'From Adam to Jesus according to Matthew')}</h2>${li(kin.matthew.map(who))}<h2>${L('De David a Jesús según Lucas', 'From David to Jesus according to Luke')}</h2>${li(kin.luke.slice(kin.luke.indexOf(kin.david)).map(who))}<h2>${L('Otras personas', 'Other people')}</h2>${li(kin.list.filter((p) => ABOUT[p.id] && !kin.matthew.includes(p) && !kin.luke.includes(p)).map(who))}<h2>${L('Mateo y Lucas dan dos listas', 'Matthew and Luke give two lists')}</h2>${li(TWO.map(T))}`, kin.list.length)
  }
  // Lo que necesita la web para abrirse sin internet (src/lib/offline.ts)
  const files = (dir) => { try { return readdirSync(join(DIST, dir)).map((f) => `/${dir}/${f}`) } catch { return [] } }
  writeFileSync(join(DIST, 'app.json'), JSON.stringify([...files('assets'), ...files('geo'), '/boot.js', '/icon.svg', '/manifest.webmanifest']))
  console.log(`${n} capítulos y ${done.size - n} páginas más, listos para buscadores`)
}
