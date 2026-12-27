// Lo que leen los buscadores y las redes: robots.txt, mapas del sitio y los aportes con su propio título.
import { BOOKS } from '../shared/books'
import { EVENTS } from '../shared/gospels'
import { PLACES } from '../shared/places'
import { slug, type Lang } from '../shared/refs'
import { CHAPTERS } from '../shared/revelation'
import { enPath, TITLE } from '../shared/seo'
import { tripPath, TRIPS } from '../shared/trips'
import type { Env } from './env'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const xml = (body: string, age: number) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': `public, max-age=${age}` } })
const urls = (items: string[], extra = '') => `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${extra}>\n${items.join('\n')}\n</urlset>`

function bible(site: string) {
  // Cada página nombra a su gemela en el otro idioma
  const pair = (es: string, en: string) => [es, en].map((x) => `<url><loc>${site}${x}</loc><xhtml:link rel="alternate" hreflang="es" href="${site}${es}"/><xhtml:link rel="alternate" hreflang="en" href="${site}${en}"/></url>`)
  const at = (b: number, c: number, l: Lang) => `/biblia/${slug(b, l)}/${c}`
  return urls([
    `<url><loc>${site}/</loc></url>`, ...pair('/es', '/en'),
    ...[...Object.keys(TITLE), ...Object.keys(TRIPS).map(tripPath), ...PLACES.map((p) => `/posturas/${p.id}`), ...CHAPTERS.map((_, i) => `/apocalipsis/${i + 1}`), ...EVENTS.map((e) => `/evangelios/${e.id}`)].flatMap((p) => pair(p, enPath(p))),
    ...BOOKS.flatMap((b) => Array.from({ length: b.ch }, (_, i) => pair(at(b.n, i + 1, 'es'), at(b.n, i + 1, 'en'))).flat()),
  ], ' xmlns:xhtml="http://www.w3.org/1999/xhtml"')
}

async function shared(req: Request, env: Env, site: string, id: number) {
  const file = await env.ASSETS.fetch(new URL('/', req.url)), shell = new Response(file.body, file)
  shell.headers.delete('ETag') // es la de la portada: aquí el contenido cambia
  const p = await env.DB.prepare('SELECT p.title, p.word, substr(p.body, 1, 5000) body, p.lang, w.name author FROM posts p JOIN users w ON w.id = p.user_id WHERE p.id = ? AND p.hidden = 0')
    .bind(id).first<{ title: string; word: string | null; body: string; lang: string; author: string }>()
  // Oculto o borrado: la aplicación lo explica, y los buscadores lo olvidan
  if (!p) return new HTMLRewriter().on('head', { element: (e) => void e.append('<meta name="robots" content="noindex" />', { html: true }) }).transform(new Response(shell.body, { status: 404, headers: shell.headers }))
  const flat = p.body.replace(/\s+/g, ' ').trim(), cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)
  const name = p.title || p.word || cut(flat, 60), desc = cut(flat, 158), url = `${site}/aporte/${id}`
  const og = Object.entries({ title: name, description: desc, url, image: `${site}/og.png` }).map(([k, v]) => `<meta property="og:${k}" content="${esc(v)}" />`).join('')
  return new HTMLRewriter()
    .on('html', { element: (e) => void e.setAttribute('lang', p.lang) })
    .on('title', { element: (e) => void e.setInnerContent(`${name} | Berea`) })
    .on('meta[name=description]', { element: (e) => void e.setAttribute('content', desc) })
    .on('meta[property="og:type"]', { element: (e) => void e.setAttribute('content', 'article') })
    .on('head', { element: (e) => void e.append(`<link rel="canonical" href="${esc(url)}" />${og}`, { html: true }) })
    .on('#app', { element: (e) => void e.setInnerContent(`<div id="pre"><h1>${esc(name)}</h1><p>${esc(p.author)}</p><p>${esc(p.body)}</p></div>`, { html: true }) })
    .transform(new Response(shell.body, shell))
}

/** Devuelve undefined si la petición es de la API. */
export async function pages(req: Request, env: Env, ctx: ExecutionContext): Promise<Response | undefined> {
  const u = new URL(req.url), site = (env.SITE_URL || u.origin).replace(/\/$/, '')
  if (u.pathname.startsWith('/api/')) return
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 })
  const post = u.pathname.match(/^\/aporte\/(\d{1,12})$/)
  if (post) return shared(req, env, site, +post[1]!)
  // La API no se bloquea entera: Google la necesita para ver la comunidad
  if (u.pathname === '/robots.txt') return new Response(['User-agent: *', ...['/api/auth/', '/avisos', '/comunidad/nuevo', '/mi-estudio', '/moderacion'].map((x) => `Disallow: ${x}`), '', `Sitemap: ${site}/sitemap.xml`, ''].join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } })
  if (u.pathname === '/sitemap.xml') return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['biblia', 'comunidad'].map((x) => `<sitemap><loc>${site}/sitemap-${x}.xml</loc></sitemap>`).join('')}</sitemapindex>`, 86400)
  if (u.pathname === '/sitemap-biblia.xml') return xml(bible(site), 86400)
  if (u.pathname === '/sitemap-comunidad.xml') {
    const key = new Request(u.origin + u.pathname), cache = (caches as unknown as { default: Cache }).default, hit = await cache.match(key)
    if (hit) return hit
    const { results } = await env.DB.prepare('SELECT id, COALESCE(edited, created) t FROM posts WHERE hidden = 0 ORDER BY id DESC LIMIT 5000').all<{ id: number; t: number }>()
    const res = xml(urls(results.map((p) => `<url><loc>${site}/aporte/${p.id}</loc><lastmod>${new Date(p.t).toISOString()}</lastmod></url>`)), 3600)
    ctx.waitUntil(cache.put(key, res.clone()))
    return res
  }
  return env.ASSETS.fetch(req)
}
