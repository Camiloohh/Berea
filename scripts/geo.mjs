// Mapas de la Biblia: lugares, costas, ríos y relieve → public/geo (se guarda en el repositorio).
// Solo hace falta volver a ejecutarlo si cambian los nombres (scripts/places.tsv) o las fuentes:
//   data/raw/geo/ancient.jsonl                 github.com/openbibleinfo/Bible-Geocoding-Data, CC BY 4.0
//   data/raw/geo/ne_10m_{land,minor_islands,lakes,rivers_lake_centerlines}.geojson   naturalearthdata.com, dominio público
//   data/raw/geo/relief/{z}-{x}-{y}.png        Terrain Tiles (terrarium), registry.opendata.aws/terrain-tiles
// Uso: node scripts/geo.mjs   (el relieve se dibuja con Chrome, como las pruebas)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { BOOKS } from '../shared/books.ts'

const ROOT = join(import.meta.dirname, '..'), RAW = join(ROOT, 'data/raw/geo'), OUT = join(ROOT, 'public/geo')
const read = (f) => readFileSync(join(RAW, f), 'utf8')
const save = (f, x) => { const s = typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x); writeFileSync(join(OUT, f), s); console.log(f, (s.length / 1024).toFixed(0) + ' KB') }
mkdirSync(OUT, { recursive: true })

/* ---------- Lugares y versículos ---------- */
const num = new Map(BOOKS.map((b) => [b.osis ?? b.id, b.n]))
const vid = (osis) => { const [b, c, v] = osis.split('.'), n = num.get(b); if (!n) throw new Error('Libro desconocido: ' + osis); return n * 1e6 + c * 1000 + +v }
const raw = new Map()
for (const line of read('ancient.jsonl').split('\n')) {
  if (!line) continue
  const a = JSON.parse(line)
  let best, top = -Infinity
  for (const i of a.identifications ?? []) for (const r of i.resolutions ?? []) {
    const k = i.score.time_total + (r.best_path_score ?? 0) / 1e6
    if (r.lonlat && k > top) { top = k; best = { ll: r.lonlat.split(',').map(Number), s: i.score.time_total } }
  }
  if (best) raw.set(a.url_slug, { ...best, en: a.friendly_id.replace(/ \d+$/, ''), t: a.types, vs: (a.verses ?? []).filter((v) => v.osis.split('.').length === 3).map((v) => vid(v.osis)) })
}
// 0 poblado, 1 región, 2 monte, 3 agua, 4 valle o paraje
const kind = (t, id) => {
  const has = (...x) => x.some((y) => t.includes(y))
  if (/^(mount|mountains)-/.test(id)) return 2
  if (has('settlement') && !/^(valley|sea|brook)-|^(jordan|arnon|kishon|besor)$/.test(id)) return 0
  if (has('river', 'body of water', 'spring', 'wadi', 'pool', 'canal', 'ford') || /(^|-)sea(-|$)/.test(id)) return 3
  if (has('mountain', 'hill', 'mountain range', 'mountain ridge', 'cliff')) return 2
  return has('region', 'island', 'people group') ? 1 : 4
}
const places = [], refs = {}
for (const line of readFileSync(join(ROOT, 'scripts/places.tsv'), 'utf8').split('\n')) {
  if (!line || line[0] === '#') continue
  const [id, names, altEs = '', altEn = '', join_ = '', at = ''] = line.split('\t'), a = raw.get(id)
  if (!a) throw new Error('No está en los datos: ' + id)
  const [es, en = a.en] = names.split('/')
  const vs = [...new Set([id, ...join_.split(',').filter(Boolean)].flatMap((x) => { if (!raw.has(x)) throw new Error('No está en los datos: ' + x); return raw.get(x).vs }))].sort((x, y) => x - y)
  const [lon, lat] = at ? at.split(',').map(Number) : a.ll
  // Qué tan segura es la ubicación, según las obras que reúne OpenBible: 2 segura, 1 probable, 0 discutida
  const sure = a.s >= 700 ? 2 : a.s >= 400 ? 1 : 0
  places.push([id, es, en, +lon.toFixed(4), +lat.toFixed(4), kind(a.t, id), sure, vs.length, ...(altEs || altEn ? [altEs, altEn] : [])])
  refs[id] = vs.map((v, i) => (i ? v - vs[i - 1] : v))
}
places.sort((a, z) => z[7] - a[7] || (a[0] < z[0] ? -1 : 1))
save('places.json', places); save('refs.json', refs)

/* ---------- Costas, lagos y ríos ---------- */
const T = 256, WORLD = { z: 6, x: [33, 41], y: [23, 27] }, HOLY = { z: 8, x: [152, 154], y: [102, 106] }
const box = ({ z, x, y }) => [x[0] / 2 ** z, y[0] / 2 ** z, (x[1] + 1) / 2 ** z, (y[1] + 1) / 2 ** z]
const merc = ([lon, lat]) => { const s = Math.sin(lat * Math.PI / 180); return [lon / 360 + .5, .5 - Math.log((1 + s) / (1 - s)) / 4 / Math.PI] }
const [X0, Y0, X1, Y1] = box(WORLD), PAD = .001, hb = box(HOLY)
/** Recorta un anillo al recuadro del mapa. */
function clip(ring) {
  for (const [i, lim, sign] of [[0, X0 - PAD, 1], [0, X1 + PAD, -1], [1, Y0 - PAD, 1], [1, Y1 + PAD, -1]]) {
    const out = [], ok = (p) => (p[i] - lim) * sign >= 0
    ring.forEach((p, k) => {
      const q = ring[(k + ring.length - 1) % ring.length]
      if (ok(p) !== ok(q)) { const f = (lim - q[i]) / (p[i] - q[i]); out.push([q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f]) }
      if (ok(p)) out.push(p)
    })
    ring = out
  }
  return ring
}
const near = ([x, y]) => x > hb[0] && x < hb[2] && y > hb[1] && y < hb[3]
/** Douglas-Peucker: más detalle en Tierra Santa que en el resto. */
function thin(pts, far = 2.4e-5, close = 3e-6) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1
  const todo = [[0, pts.length - 1]]
  while (todo.length) {
    const [a, z] = todo.pop(), [ax, ay] = pts[a], dx = pts[z][0] - ax, dy = pts[z][1] - ay, len = Math.hypot(dx, dy)
    let far_ = 0, at = 0
    for (let i = a + 1; i < z; i++) {
      const [x, y] = pts[i], d = (len ? Math.abs((x - ax) * dy - (y - ay) * dx) / len : Math.hypot(x - ax, y - ay)) / (near(pts[i]) ? close : far)
      if (d > far_) { far_ = d; at = i }
    }
    if (far_ > 1) { keep[at] = 1; todo.push([a, at], [at, z]) }
  }
  return pts.filter((_, i) => keep[i])
}
const Q = 2 ** 20
const code = (pts) => { let px = 0, py = 0; const out = []; for (const p of pts) { const x = Math.round(p[0] * Q), y = Math.round(p[1] * Q); if (out.length && x === px && y === py) continue; out.push(x - px, y - py); px = x; py = y } return out }
const rings = (g) => (!g ? [] : g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : [])
const size = (r) => { const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); return Math.max(...xs.length ? [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] : [0]) }
const feats = (f) => JSON.parse(read(f)).features
const area = (fs, min) => fs.flatMap((f) => rings(f.geometry)).map((r) => clip(r.map(merc))).filter((r) => r.length > 3 && size(r) > min).map((r) => { const h = r.length >> 1; return [...thin(r.slice(0, h + 1)), ...thin(r.slice(h)).slice(1)] })
const land = area([...feats('ne_10m_land.geojson'), ...feats('ne_10m_minor_islands.geojson')], 6e-5)
// Los embalses y el lago Razazah son modernos: en tiempos bíblicos no existían
const lakes = area(feats('ne_10m_lakes.geojson').filter((f) => f.properties.featurecla !== 'Reservoir' && !/Razazah/.test(f.properties.name ?? '')), 8e-5)
const RIVERS = { Nile: 3, 'Rosetta Branch': 2, 'Damietta Branch': 2, Tigris: 2, Dicle: 2, Euphrates: 3, Firat: 3, 'Al Furat': 3, 'Shatt al Arab': 3, 'Shatt al Hillah': 1, Murat: 1, Jordan: 2, Karkheh: 1, Aras: 1, Danube: 2, Tevere: 1, Strymnas: 1, Evros: 1, 'Byk Menderes': 1, Haliacmon: 1, Ceyhan: 1, Sakarya: 1 }
const rivers = []
for (const f of feats('ne_10m_rivers_lake_centerlines.geojson')) {
  const w = RIVERS[(f.properties.name ?? '').normalize('NFD').replace(/[^\w ]/g, '')]
  if (!w || !f.geometry) continue
  for (const l of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    let run = []
    const end = () => { if (run.length > 1) rivers.push([w, ...code(thin(run, 1.6e-5))]); run = [] }
    for (const p of l.map(merc)) if (p[0] > X0 - PAD && p[0] < X1 + PAD && p[1] > Y0 - PAD && p[1] < Y1 + PAD) run.push(p); else end()
    end()
  }
}
save('map.json', { q: Q, world: box(WORLD), holy: hb, land: land.map(code), lakes: lakes.map(code), rivers })

/* ---------- Relieve en grises: 128 es lo llano, más claro lo que mira al sol, más oscuro la sombra ----------
   La web lo vuelve transparente (src/study/relief.ts) para ponerlo sobre cualquier color. */
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage()
for (const [name, set, exag, fade] of [['world', WORLD, 7, 0], ['holy', HOLY, 3.2, 90]]) {
  const tiles = []
  for (let y = set.y[0]; y <= set.y[1]; y++) for (let x = set.x[0]; x <= set.x[1]; x++) tiles.push([x - set.x[0], y - set.y[0], readFileSync(join(RAW, `relief/${set.z}-${x}-${y}.png`)).toString('base64')])
  const b64 = await page.evaluate(async ({ tiles, set, exag, fade, bounds, land, lakes, T }) => {
    const W = (set.x[1] - set.x[0] + 1) * T, H = (set.y[1] - set.y[0] + 1) * T, el = new Float32Array(W * H)
    const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' })
    for (const [x, y, b] of tiles) {
      const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
      g.drawImage(img, x * T, y * T)
    }
    const d = g.getImageData(0, 0, W, H).data
    for (let i = 0; i < W * H; i++) el[i] = Math.max(-430, d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768)
    // Rayas sueltas de una fila en los datos de origen: se tapan con lo de arriba y lo de abajo
    for (let y = 2; y < H - 2; y++) for (let x = 0; x < W; x++) { const i = y * W + x, a = el[i - 2 * W], b = el[i + 2 * W]; if (Math.abs(a - b) < 60 && Math.abs(el[i] - (a + b) / 2) > 120) el[i] = (a + b) / 2 }
    // Dónde hay tierra
    const [x0, y0, x1, y1] = bounds, m = new OffscreenCanvas(W, H), k = m.getContext('2d')
    const draw = (rs, op) => { k.globalCompositeOperation = op; k.beginPath(); for (const r of rs) { r.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo']((x - x0) / (x1 - x0) * W, (y - y0) / (y1 - y0) * H)); k.closePath() } k.fill('nonzero') }
    draw(land, 'source-over'); draw(lakes, 'destination-out')
    const mask = k.getImageData(0, 0, W, H).data, out = new ImageData(W, H), o = out.data
    const at = (x, y) => el[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))]
    for (let y = 0; y < H; y++) {
      const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y0 + (y + .5) / H * (y1 - y0))))), cell = 40075016 * Math.cos(lat) / 2 ** set.z / T
      for (let x = 0; x < W; x++) {
        const gx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)) / 8 / cell * exag
        const gy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) / 8 / cell * exag
        // Sol al noroeste, a 45 grados: lo llano queda igual, lo que mira al sol aclara y lo demás oscurece
        const s = (Math.SQRT1_2 + (gx + gy) / 2) / Math.hypot(1, gx, gy) - Math.SQRT1_2
        const edge = fade ? Math.min(1, x / fade, y / fade, (W - 1 - x) / fade, (H - 1 - y) / fade) : 1
        const i = (y * W + x) * 4, a = Math.min(1, Math.abs(s) * (s > 0 ? 1.7 : 1.15)) * edge * mask[i + 3] / 255
        o[i] = o[i + 1] = o[i + 2] = 128 + Math.sign(s) * a * 127; o[i + 3] = 255
      }
    }
    g.clearRect(0, 0, W, H); g.putImageData(out, 0, 0)
    const buf = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: .5 })).arrayBuffer())
    let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192))
    return btoa(s)
  }, { tiles, set, exag, fade, bounds: box(set), land, lakes, T })
  save(name + '.webp', Buffer.from(b64, 'base64'))
}
await browser.close()
console.log(`${places.length} lugares, ${land.length} costas, ${lakes.length} lagos, ${rivers.length} ríos`)
