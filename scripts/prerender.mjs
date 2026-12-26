// Páginas para buscadores: cada capítulo tiene su propio HTML, con título, descripción y texto.
// Son archivos estáticos: no gastan servidor. Quien tiene JavaScript ve la aplicación normal.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BOOKS } from '../shared/books.ts'
import { EVENTS } from '../shared/gospels.ts'
import { label, slug } from '../shared/refs.ts'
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
  write('/acerca', { title: 'Acerca de Berea', desc: 'Qué es Berea, cómo cuida tu privacidad y de dónde salen sus textos bíblicos, con sus licencias.', body: '<h1>Acerca de Berea</h1><p>Un lugar para leer y estudiar la Biblia juntos.</p>' })
  console.log(`${n} capítulos listos para buscadores`)
}
