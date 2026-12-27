// El lienzo del Árbol de la Vida: madera, hojas y nombres. Se arrastra, se acerca, crece al abrirse y se recorre de Adán a Jesús.
import type { Kin, Person } from '../../shared/kin'
import { crown, type Crown, type Node } from './crown'

interface Opts { kin: Kin; light: HTMLElement; closed: Set<Person>; name: (p: Person) => string; and: () => string; pick: (p: Person | null) => void; open: (p: Person) => void; still: () => boolean }
type Pt = [number, number]
const clamp = (x: number, a: number, z: number) => Math.min(z, Math.max(a, x)), ease = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)
/** Desde qué cercanía se leen todos los nombres; más lejos, solo los más conocidos. */
const READ = .6, MAX = 2
const thick = (all: number) => 2.2 + 1.05 * all ** .56
const least = (k: number) => (k < .07 ? 170 : k < .12 ? 90 : k < .2 ? 45 : k < .32 ? 18 : k < .45 ? 7 : 3)

export function tree(cv: HTMLCanvasElement, o: Opts) {
  const g = cv.getContext('2d')!, trunk = new Set([...o.kin.matthew, ...o.kin.luke]), jesus = o.kin.jesus, couple = jesus.up!
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, k = .1, foot = 0
  let c: Crown = crown(o.kin, o.closed), was = new Map<Person, Pt>(), now = new Map<Person, Pt>()
  let sel: Person | null = null, family = new Set<Person>(), roots: Person[] = [], raf = 0, anim = 0, morph = 0, dead = false
  // Hasta dónde ha crecido el árbol y hasta dónde ha subido la luz (en altura)
  let grown = Infinity, lit = -Infinity
  let ink: Record<string, string> = {}
  let wood = new Path2D(), twigs = new Path2D(), loose = new Path2D(), leaves: Path2D[] = [], leafAt = 0
  let ways: Pt[][] = []
  // De cerca solo se dibujan los trozos que se ven: cada uno con su caja
  interface Piece { kind: 'wood' | 'twigs' | 'loose'; path: Path2D; box: [number, number, number, number] }
  let pieces: Piece[] = [], plots = new Map<string, Path2D[]>()
  const PLOT = 400

  /* ---------- Las formas ---------- */
  const pos = (n: Node): Pt => now.get(n.p) ?? [n.x, -n.y]
  /** Curva que pasa por todos los puntos, con cuántos tramos por cada uno. */
  function through(p: Pt[], n = 8): Pt[] {
    const out: Pt[] = []
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] ?? p[i]!, b = p[i]!, d = p[i + 1]!, e = p[i + 2] ?? d
      for (let j = 0; j < n; j++) { const t = j / n, f = (q: 0 | 1) => .5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t ** 3); out.push([f(0), f(1)]) }
    }
    out.push(p.at(-1)!)
    return out
  }
  function bend([ax, ay]: Pt, [bx, by]: Pt, n = Math.min(72, 9 + Math.round((Math.abs(bx - ax) + Math.abs(by - ay)) / 45))): Pt[] {
    const dx = bx - ax, dy = by - ay, x1 = ax + dx * .5, y1 = ay + dy * .22, y2 = ay + dy * .45, out: Pt[] = []
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u ** 3 * ax + 3 * u * u * t * x1 + 3 * u * t * t * bx + t ** 3 * bx, u ** 3 * ay + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * by]) }
    return out
  }
  /** Una rama con cuerpo: gruesa donde nace y fina donde acaba. */
  function body(into: Path2D, p: Pt[], w: (t: number) => number) {
    const side: Pt[] = []
    p.forEach(([x, y], i) => {
      const a = p[i - 1] ?? p[i]!, b = p[i + 1] ?? p[i]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = w(i / (p.length - 1)) / 2
      const X = x - dy / l * h, Y = y + dx / l * h; if (i) into.lineTo(X, Y); else into.moveTo(X, Y)
      side.push([x + dy / l * h, y - dx / l * h])
    })
    for (let i = side.length - 1; i >= 0; i--) into.lineTo(...side[i]!)
    into.closePath()
  }
  const trace = (into: Path2D | CanvasRenderingContext2D, p: Pt[]) => p.forEach(([x, y], i) => (i ? into.lineTo(x, y) : into.moveTo(x, y)))
  const stemTop = (s: Crown['stems'][number]): [Pt, Pt] => {
    // Mientras las hojas se mueven, su tallo va con ellas
    const f = s.leaves[0]!, [x, y] = pos(f), dx = x - f.x, dy = y + f.y
    return [[s.x + dx, -s.y0 + dy], [s.x + dx, -s.y1 + dy]]
  }
  function build() {
    wood = new Path2D(); twigs = new Path2D(); loose = new Path2D(); pieces = []
    const add = (kind: Piece['kind'], pts: Pt[], m: number, f: (into: Path2D) => void) => {
      const path = new Path2D(), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); f(path)
      pieces.push({ kind, path, box: [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m] }); (kind === 'wood' ? wood : kind === 'twigs' ? twigs : loose).addPath(path)
    }
    ways = [o.kin.matthew, [...o.kin.luke.slice(0, -1), couple, jesus]].map((w) => through(w.map((p) => pos(c.at.get(p)!))))
    ways.forEach((w, i) => {
      const who = i ? o.kin.luke : o.kin.matthew, from = i ? o.kin.luke.indexOf(o.kin.david) * 8 : 0
      const size = (t: number) => { const u = t * (w.length - 1 - from) / 8 + from / 8, a = who[Math.floor(u)], b = who[Math.ceil(u)] ?? a; return i && u > who.length - 2 ? 5 : thick((a?.all ?? 0) + ((b?.all ?? 0) - (a?.all ?? 0)) * (u % 1)) + 3 }
      add('wood', w.slice(from), 60, (into) => body(into, w.slice(from), i ? (t) => Math.min(size(t), 15) : (t) => (t > .55 ? Math.max(6, Math.min(size(t), 15)) : size(t))))
    })
    // Las raíces
    const [ax, ay] = ways[0]![0]!
    for (const [x, y, w] of [[-190, 74, 17], [-96, 112, 14], [8, 130, 15], [104, 104, 14], [200, 66, 16]] as const) { const p = bend([ax + x, ay + y], [ax + x * .05, ay - 24]).map(([px, py]) => [px, Math.min(py, ay + y)] as Pt); add('wood', p, 30, (into) => body(into, p, (t) => 1 + w * t)) }
    for (const l of c.limbs) {
      if (trunk.has(l.to.p)) continue
      const p = bend(pos(l.from), pos(l.to))
      if (l.loose) { add('loose', p, 6, (into) => trace(into, p)); continue }
      const b = thick(l.w), a = Math.min(thick(l.from.p.all), b * 1.7)
      if (b < 4) add('twigs', p, 6, (into) => trace(into, p)); else add('wood', p, a, (into) => body(into, p, (t) => a + (b - a) * t))
    }
    for (const s of c.stems) {
      const [a, z] = stemTop(s), p = bend(pos(s.from), a)
      add(s.loose ? 'loose' : 'twigs', [...p, z], 20, (into) => { trace(into, p); into.lineTo(...z); for (const n of s.leaves) { const [x, y] = pos(n); into.moveTo(z[0], y + 6); into.lineTo(x, y) } })
    }
    leafAt = 0
  }
  /** Una hoja por persona. De lejos se dibujan más grandes, para que juntas formen la copa. */
  function foliage() {
    const s = Math.max(1, 1.25 ** Math.round(Math.log((W < 560 ? 4 : 5.4) / (13 * k)) / Math.log(1.25)))
    if (s === leafAt) return
    const three = () => [new Path2D(), new Path2D(), new Path2D()]
    leafAt = s; leaves = three(); plots = new Map()
    const leaf = (x: number, y: number, a: number, tone: number) => {
      const l = 14 * s, h = 5.4 * s, cs = Math.cos(a), sn = Math.sin(a), q = (u: number, v: number): Pt => [x + u * cs - v * sn, y + u * sn + v * cs], where = `${Math.floor(x / PLOT)},${Math.floor(y / PLOT)}`
      if (s === 1 && !plots.has(where)) plots.set(where, three())
      const p = (s === 1 ? plots.get(where)! : leaves)[tone % 3]!
      p.moveTo(x, y); p.quadraticCurveTo(...q(l * .45, -h), ...q(l, 0)); p.quadraticCurveTo(...q(l * .45, h), x, y)
    }
    for (const n of c.nodes) {
      if (n.kind === 'trunk') continue
      const [x, y] = pos(n), i = n.p.i
      if (n.kind === 'leaf') leaf(x, y, n.side > 0 ? -.35 : Math.PI + .35, i)
      else if (s > 1) { leaf(x, y, -Math.PI / 2 + (i % 2 ? .9 : -.9), i); if (!n.p.kids.length || n.hidden) { leaf(x, y, -Math.PI / 2, i + 1); leaf(x, y, -Math.PI / 2 + (i % 2 ? -.9 : .9), i + 2) } }
    }
  }

  /* ---------- El dibujo ---------- */
  const sx = (x: number) => (x - cx) * k + W / 2, sy = (y: number) => (y - cy) * k + (H - foot) / 2
  const colors = () => { const s = getComputedStyle(cv); ink = Object.fromEntries(['wood', 'leaf1', 'leaf2', 'leaf3', 'text', 'dim', 'accent', 'on-accent', 'card', 'halo'].map((n) => [n, s.getPropertyValue('--' + n).trim()])); ink.font = s.fontFamily; draw() }
  const draw = () => { if (!raf && !dead) raf = requestAnimationFrame(paint) }
  const widths = new Map<string, number>()
  /** Ancho de un texto. Se mide una sola vez y se escala: al acercarse, el tamaño cambia en cada cuadro. */
  const wide = (font: string, s: string) => { const [, weight, size] = /^(\d+) ([\d.e-]+)px/.exec(font)!, key = weight + s; let w = widths.get(key); if (w === undefined) { g.font = `${weight} 20px ${ink.font}`; w = g.measureText(s).width / 20; widths.set(key, w) } return w * +size! }
  const label = (p: Person) => (p === couple ? `${o.name(couple)} ${o.and()} ${o.name(o.kin.mary)}` : p === o.kin.root ? `${o.name(p)} ${o.and()} ${o.name(p.mates[0]!)}` : o.name(p))
  const round = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h) }
  /** El nombre en su píldora, a escala `s`. Devuelve lo que ocupa. */
  function pill(n: Node, x: number, y: number, s: number, strong: boolean, faint: boolean) {
    const main = trunk.has(n.p), top = n.p === jesus, on = n.p === sel, size = (top ? 21 : main ? 15 : 14) * s, font = `${top || on ? 750 : main ? 650 : 600} ${size}px ${ink.font}`
    const text = label(n.p), w = wide(font, text) + (top ? 34 : 22) * s, h = (top ? 40 : 28) * s, l = x - w / 2, more = n.hidden ? `+${n.hidden}` : ''
    round(l, y - h / 2, w, h, h / 2)
    const full = on || top || (main && strong && -c.at.get(n.p)!.y >= -lit)
    g.fillStyle = full ? ink.accent! : ink.card!; g.fill()
    if (!full) { g.lineWidth = (main ? 1.8 : family.has(n.p) ? 1.8 : 1) * Math.max(.7, s); g.strokeStyle = main || family.has(n.p) ? ink.accent! : ink.halo!; g.stroke() }
    if (on) { g.lineWidth = 3; g.strokeStyle = ink.accent!; g.globalAlpha = .35; round(l - 4, y - h / 2 - 4, w + 8, h + 8, h / 2 + 4); g.stroke(); g.globalAlpha = 1 }
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = faint ? .55 : 1; g.fillStyle = full ? ink['on-accent']! : ink.text!; g.fillText(text, x, y + .5 * s)
    let r = l + w
    if (more) { const f = `650 ${12 * s}px ${ink.font}`, m = wide(f, more) + 13 * s; round(r + 4 * s, y - 11 * s, m, 22 * s, 11 * s); g.fillStyle = ink.accent!; g.globalAlpha *= .92; g.fill(); g.font = f; g.fillStyle = ink['on-accent']!; g.fillText(more, r + 4 * s + m / 2, y + .5 * s); tags.push({ p: n.p, box: [r, y - 16, r + m + 10, y + 16] }); r += m + 4 * s }
    g.globalAlpha = 1
    return [l, y - h / 2, r, y + h / 2] as const
  }
  let hits: { p: Person; box: readonly [number, number, number, number] }[] = [], tags: typeof hits = []
  function paint() {
    raf = 0
    if (!W) return
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
    const [jx, jy] = pos(c.at.get(jesus)!), on = lit >= -jy - 1
    o.light.classList.toggle('on', on)
    const halo = clamp(1500 * k, 170, 620), lx = sx(jx), ly = sy(jy)
    o.light.style.visibility = lx > -halo / 2 && lx < W + halo / 2 && ly > -halo / 2 && ly < H + halo / 2 ? '' : 'hidden'; o.light.style.transform = `translate(${sx(jx) - halo / 2}px, ${sy(jy) - halo / 2}px) scale(${halo / 400})`
    foliage()
    const world = (f: () => void) => { g.save(); g.translate(W / 2 - cx * k, (H - foot) / 2 - cy * k); g.scale(k, k); f(); g.restore() }
    const growing = grown < Infinity
    world(() => {
      if (growing) { g.beginPath(); g.rect(-1e5, -grown, 2e5, 2e5); g.clip() }
      g.lineJoin = g.lineCap = 'round'
      g.fillStyle = g.strokeStyle = ink.wood!
      const close = k >= READ && !growing, x0 = cx - W / 2 / k, x1 = cx + W / 2 / k, y0 = cy - H / k, y1 = cy + H / k, near = close ? pieces.filter(({ box: b }) => b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0) : []
      const each = (kind: Piece['kind'], all: Path2D, f: (p: Path2D) => void) => { if (close) { for (const p of near) if (p.kind === kind) f(p.path) } else f(all) }
      each('wood', wood, (p) => g.fill(p))
      if (k < .4) { g.lineWidth = (.4 - k) * 3.2 / k; g.stroke(wood) }
      g.lineWidth = Math.max(2.2, 1.1 / k); each('twigs', twigs, (p) => g.stroke(p))
      g.setLineDash([3, 8].map((x) => x * Math.max(1, .35 / k))); each('loose', loose, (p) => g.stroke(p)); g.setLineDash([])
      const fill3 = (three: Path2D[]) => three.forEach((p, i) => { g.fillStyle = ink['leaf' + (i + 1)]!; g.fill(p) })
      if (leafAt > 1) fill3(leaves); else for (const [at, three] of plots) { const [i, j] = at.split(',').map(Number) as [number, number]; if (i * PLOT < x1 + 20 && (i + 1) * PLOT > x0 - 20 && j * PLOT < y1 + 20 && (j + 1) * PLOT > y0 - 20) fill3(three) }
      // La línea de la promesa: tenue por dentro del tronco, y encendida hasta donde ha llegado la luz
      const sap = (from: number, to: number, w: number, a: number) => { g.save(); g.beginPath(); g.rect(-1e5, -to, 2e5, to - from); g.clip(); g.globalAlpha = a; g.strokeStyle = ink.accent!; g.lineWidth = w; g.beginPath(); for (const x of ways) trace(g, x); g.stroke(); g.restore() }
      const w = Math.max(3.4, 1.7 / k)
      sap(-1e3, 1e5, w * .7, .3)
      if (lit > -1e3) { sap(-1e3, lit, w * 3.2, .2); sap(-1e3, lit, w, 1) }
      // De la persona elegida hasta el tronco
      if (roots.length) { g.strokeStyle = ink.accent!; g.lineWidth = Math.max(3.4, 2 / k); g.beginPath(); for (let i = 0; i + 1 < roots.length; i++) { const a = c.at.get(roots[i + 1]!), b = c.at.get(roots[i]!); if (a && b) trace(g, b.kind === 'leaf' ? leafLine(b) : bend(pos(a), pos(b))) } g.stroke() }
    })
    names(growing)
  }
  function leafLine(n: Node): Pt[] { const s = c.stems.find((x) => x.leaves.includes(n))!, [a] = stemTop(s), [x, y] = pos(n); return [...bend(pos(s.from), a), [a[0], y + 6], [x, y]] }
  function names(growing: boolean) {
    hits = []; tags = []
    const see = (x: number, y: number, m: number) => x > -m && x < W + m && y > -30 && y < H + 30, late = (y: number) => growing && -y > grown - 40
    if (k >= READ) {
      const font = `600 ${13.5 * k}px ${ink.font}`, bold = `750 ${13.5 * k}px ${ink.font}`
      for (const n of c.nodes) {
        const [wx, wy] = pos(n), x = sx(wx), y = sy(wy)
        if (!see(x, y, 170 * k) || late(wy)) continue
        const faint = !!sel && !family.has(n.p) && !trunk.has(n.p) && n.p !== sel
        if (n.kind !== 'leaf') { hits.push({ p: n.p, box: pill(n, x, y, k, true, faint) }); continue }
        const own = n.p === sel || family.has(n.p), f = own ? bold : font, s = label(n.p), w = wide(f, s), tx = x + n.side * 18 * k
        if (n.p === sel) { round(n.side > 0 ? tx - 7 * k : tx - w - 7 * k, y - 12.5 * k, w + 14 * k, 25 * k, 12.5 * k); g.fillStyle = ink.accent!; g.fill() }
        g.globalAlpha = faint ? .5 : 1; g.font = f; g.textAlign = n.side > 0 ? 'left' : 'right'; g.textBaseline = 'middle'; g.fillStyle = n.p === sel ? ink['on-accent']! : own ? ink.accent! : ink.text!; g.fillText(s, tx, y + .5); g.globalAlpha = 1
        hits.push({ p: n.p, box: n.side > 0 ? [x, y - 13 * k, tx + w, y + 13 * k] : [tx - w, y - 13 * k, x, y + 13 * k] })
      }
      return
    }
    // De lejos: los más nombrados, a tamaño fijo y sin taparse
    const min = least(k), s = clamp(.62 + k * .55, .7, .95), taken: (readonly [number, number, number, number])[] = []
    const rank = (n: Node) => (n.p === jesus ? 1e6 : n.p === sel ? 1e5 : n.p === o.kin.root ? 9e4 : family.has(n.p) ? 5e4 : 0) + n.p.n + (trunk.has(n.p) ? 130 : 0)
    for (const n of c.nodes.map((n) => [n, rank(n)] as const).filter(([, r]) => r >= min).sort((a, z) => z[1] - a[1])) {
      const [wx, wy] = pos(n[0]), x = sx(wx), y = sy(wy); if (!see(x, y, 70) || late(wy)) continue
      const w = wide(`650 ${15 * s}px ${ink.font}`, label(n[0].p)) / 2 + 14 * s, h = 17 * s, more = n[0].hidden ? wide(`650 ${12 * s}px ${ink.font}`, `+${n[0].hidden}`) + 17 * s : 0
      if (taken.some((t) => x - w < t[2] && x + w + more > t[0] && y - h < t[3] && y + h > t[1])) continue
      const box = pill(n[0], x, y, s, true, false); taken.push(box); hits.push({ p: n[0].p, box })
    }
  }

  /* ---------- Movimiento ---------- */
  const stop = () => { cancelAnimationFrame(anim); anim = 0; if (grown < Infinity) { grown = Infinity; lit = 1e5 } if (halt) { const f = halt; halt = null; f() } }
  let halt: (() => void) | null = null
  // Aire arriba para la luz y abajo para el nombre de Adán
  const AIR = 78, LAND = 22, fitK = () => { const [a, b, d, e] = c.box; return Math.min((W - 24) / (d - a), (H - foot - AIR - LAND) / (e - b)) }
  function fix() { const [a, b, d, e] = c.box; k = clamp(k, fitK() * .85, MAX); cx = clamp(cx, a, d); cy = clamp(cy, -e - 60 / k, -b) }
  function run(ms: number, step: (t: number) => void, end?: () => void) {
    if (o.still() || !W) { step(1); draw(); end?.(); return }
    const t0 = performance.now(), f = (n: number) => { const t = clamp((n - t0) / ms, 0, 1); step(t); draw(); if (t < 1) anim = requestAnimationFrame(f); else { anim = 0; end?.() } }
    anim = requestAnimationFrame(f)
  }
  function glide(tx: number, ty: number, tk: number, end?: () => void) {
    stop()
    const s = [cx, cy, k] as const; cx = tx; cy = ty; k = tk; fix(); tx = cx; ty = cy; tk = k; [cx, cy, k] = s
    // Si va lejos, se aleja a mitad de camino: se entiende de dónde a dónde se va
    const l0 = Math.log2(k), l1 = Math.log2(tk), far = Math.hypot(tx - cx, ty - cy) * Math.min(k, tk) / Math.max(W, H), dip = far > 1 ? Math.min(3, Math.log2(far) * .95) : 0
    run(clamp(420 + far * 170, 420, 1500), (t) => { const e = ease(t); cx = s[0] + (tx - s[0]) * e; cy = s[1] + (ty - s[1]) * e; k = t === 1 ? tk : 2 ** (l0 + (l1 - l0) * e - Math.sin(Math.PI * e) * dip) }, end)
  }
  const zoomAt = (f: number, x = W / 2, y = (H - foot) / 2) => { const nk = clamp(k * f, fitK() * .85, MAX), mx = cx + (x - W / 2) / k, my = cy + (y - (H - foot) / 2) / k; return [mx - (x - W / 2) / nk, my - (y - (H - foot) / 2) / nk, nk] as const }
  const jump = ([x, y, z]: readonly [number, number, number]) => { cx = x; cy = y; k = z; fix(); draw() }
  const mid = () => { const [a, b, d, e] = c.box, z = fitK(); return [(a + d) / 2, -(b + e) / 2 - (AIR - LAND) / 2 / z, z] as const }
  const near = () => (W < 560 ? .92 : 1.06)

  const fingers = new Map<number, Pt>()
  let moved = 0, pinch = 0, vx = 0, vy = 0, last = 0, tapped = 0
  const at = (e: PointerEvent | WheelEvent): Pt => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const down = (e: PointerEvent) => { if (e.button) return; stop(); fingers.set(e.pointerId, at(e)); try { cv.setPointerCapture(e.pointerId) } catch { /* el puntero ya se fue */ } if (fingers.size === 1) { moved = 0; vx = vy = 0 } pinch = 0 }
  const move = (e: PointerEvent) => {
    const p = fingers.get(e.pointerId); if (!p) return
    const n = at(e)
    if (fingers.size === 2) {
      const q = [...fingers].find(([id]) => id !== e.pointerId)![1], d = Math.hypot(n[0] - q[0], n[1] - q[1]), w = Math.hypot(p[0] - q[0], p[1] - q[1])
      cx -= (n[0] - p[0]) / 2 / k; cy -= (n[1] - p[1]) / 2 / k; if (w > 0) jump(zoomAt(d / w, (n[0] + q[0]) / 2, (n[1] + q[1]) / 2)); pinch = 1; moved = 99
    } else {
      const dx = n[0] - p[0], dy = n[1] - p[1], t = performance.now(), dt = Math.max(1, t - last)
      moved += Math.abs(dx) + Math.abs(dy); if (moved > 6 || e.pointerType === 'mouse') { cx -= dx / k; cy -= dy / k; vx = .7 * dx / dt + .3 * vx; vy = .7 * dy / dt + .3 * vy; fix(); draw() } last = t
    }
    fingers.set(e.pointerId, n)
  }
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId) || e.type === 'pointercancel' || fingers.size || pinch) return
    if (moved <= 6) {
      const [x, y] = at(e), t = performance.now()
      if (t - tapped < 320) { tapped = 0; glide(...zoomAt(2, x, y)); return }
      tapped = t; tap(x, y); return
    }
    if (performance.now() - last > 60 || o.still()) return
    let t = performance.now()
    const slide = (n: number) => { const dt = Math.min(40, n - t), f = Math.exp(-dt / 280); t = n; cx -= vx * dt / k; cy -= vy * dt / k; vx *= f; vy *= f; fix(); draw(); anim = Math.hypot(vx, vy) > .02 ? requestAnimationFrame(slide) : 0 }
    anim = requestAnimationFrame(slide)
  }
  function tap(x: number, y: number) {
    const inside = (b: readonly [number, number, number, number], m: number) => x >= b[0] - m && x <= b[2] + m && y >= b[1] - m && y <= b[3] + m
    const tag = tags.find((t) => inside(t.box, 4)); if (tag) return o.open(tag.p)
    let best: Person | null = null, top = 22
    for (const h of hits) { const b = h.box, dx = Math.max(b[0] - x, 0, x - b[2]), dy = Math.max(b[1] - y, 0, y - b[3]), d = Math.hypot(dx, dy); if (d < top) { top = d; best = h.p } }
    // De lejos también se puede tocar una hoja sin nombre: se elige la más cercana
    if (!best && k < READ) for (const n of c.nodes) { const [wx, wy] = pos(n), d = Math.hypot(sx(wx) - x, sy(wy) - y); if (d < top) { top = d; best = n.p } }
    o.pick(best)
  }
  const wheel = (e: WheelEvent) => { e.preventDefault(); stop(); jump(zoomAt(2 ** (-clamp(e.deltaMode ? e.deltaY * 30 : e.deltaY, -240, 240) / (e.ctrlKey ? 90 : 300)), ...at(e))) }
  // Con el teclado se va de persona en persona: arriba los hijos, abajo el padre y a los lados los hermanos
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const d = 90 / k, next = (x?: Person | null) => { if (x) o.pick(x) }, kin = sel?.up?.kids ?? [], i = sel ? kin.indexOf(sel) : -1
    const m: Record<string, () => void> = {
      ArrowUp: () => (sel ? next(sel.kids.find((x) => trunk.has(x)) ?? sel.kids[0]) : glide(cx, cy - d, k)), ArrowDown: () => (sel ? next(sel.up) : glide(cx, cy + d, k)),
      ArrowLeft: () => (sel ? next(kin[i - 1]) : glide(cx - d, cy, k)), ArrowRight: () => (sel ? next(kin[i + 1]) : glide(cx + d, cy, k)),
      '+': () => glide(...zoomAt(1.8)), '=': () => glide(...zoomAt(1.8)), '-': () => glide(...zoomAt(1 / 1.8)), Escape: () => o.pick(null),
    }
    if (m[e.key]) { e.preventDefault(); m[e.key]!() }
  }
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
  cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('keydown', keys)
  let later: (() => void) | null = null
  const ro = new ResizeObserver(() => {
    const r = cv.getBoundingClientRect(); if (!r.width) return
    const first = !W; W = r.width; H = r.height; foot = W < 560 ? 62 : 0; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    if (first) jump(mid()); else fix()
    if (later) { const f = later; later = null; f() } if (raf) cancelAnimationFrame(raf); paint()
  })
  build(); colors(); ro.observe(cv)
  const theme = new MutationObserver(colors), dark = matchMedia('(prefers-color-scheme: dark)')
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); dark.addEventListener('change', colors)
  const ready = (f: () => void) => (W ? f() : (later = f)), top = () => c.box[3]

  return {
    zoom: (f: number) => glide(...zoomAt(f)),
    whole: () => ready(() => glide(...mid())),
    /** Enciende la línea entera sin animación (al abrir ya en una persona). */
    lightUp() { lit = 1e5; draw() },
    /** El árbol crece desde Adán y, al llegar arriba, la luz sube hasta Jesús. */
    grow: () => ready(() => {
      stop(); const [tx, ty, tk] = mid(), [ax, ay] = pos(c.at.get(o.kin.root)!), k0 = Math.min(.55, tk * 5)
      if (o.still()) { lit = 1e5; return jump(mid()) }
      grown = -200; lit = -1e4
      run(3000, (t) => {
        const e = ease(clamp(t * 1.04, 0, 1)); grown = t === 1 ? Infinity : -200 + (top() + 200) * e
        const z = ease(clamp(t * 1.25, 0, 1)); k = 2 ** (Math.log2(k0) + (Math.log2(tk) - Math.log2(k0)) * z)
        // Mientras se aleja, Adán queda abajo y la copa va entrando por arriba
        const h = (H - foot) * .36 / k; cx = ax + (tx - ax) * z; cy = (ay - h) * (1 - z) + ty * z
      }, () => { const a = -ay - 200; run(1700, (t) => { lit = t === 1 ? 1e5 : a + (top() - a) * t }) })
    }),
    select(p: Person | null) {
      sel = p; roots = []; family = new Set()
      if (p) {
        for (const x of [...p.kids, ...p.mates]) family.add(x)
        if (p.ma) family.add(p.ma)
        for (let x: Person | null = p; x; x = x.up) { roots.push(x); if (x !== p) family.add(x); if (trunk.has(x)) break }
      }
      draw()
    },
    /** Lleva la vista a una persona; si ya se lee bien, no cambia de tamaño. */
    show: (p: Person) => ready(() => { const n = c.at.get(p) ?? c.at.get(p.mates[0]!); if (n) glide(n.x + (n.kind === 'leaf' ? n.side * 50 : 0), -n.y - (p === jesus ? -40 : 20), k >= READ ? k : near()) }),
    /** Abre o cierra familias: las ramas salen de su padre o vuelven a él. `keep` no se mueve de su sitio en la pantalla. */
    set(closed: Set<Person>, keep: Person | null) {
      cancelAnimationFrame(morph)
      const old = c, from = new Map(old.nodes.map((n) => [n.p, pos(n)])); c = crown(o.kin, closed); was = new Map()
      for (const n of c.nodes) { let a: Person | null = n.p; while (a && !from.has(a)) a = a.up; was.set(n.p, from.get(a!) ?? [n.x, -n.y]) }
      const a = keep && from.get(keep), b = keep && c.at.get(keep), dx = a && b ? b.x - a[0] : 0, dy = a && b ? -b.y - a[1] : 0, x0 = cx, y0 = cy
      const put = (t: number) => { const e = 1 - (1 - t) ** 3; now = new Map(); if (t < 1) for (const n of c.nodes) { const w = was.get(n.p)!; now.set(n.p, [w[0] + (n.x - w[0]) * e, w[1] + (-n.y - w[1]) * e]) } if (keep && !anim) { cx = x0 + dx * e; cy = y0 + dy * e } build(); draw() }
      if (o.still() || !W) return put(1)
      const t0 = performance.now(), f = (n: number) => { const t = clamp((n - t0) / 520, 0, 1); put(t); if (t < 1) morph = requestAnimationFrame(f) }
      put(0); morph = requestAnimationFrame(f)
    },
    /** Sube por el linaje desde una persona hasta Jesús. Avisa en cada generación; `end` dice si llegó. */
    travel(path: Person[], step: (p: Person) => void, end: (arrived: boolean) => void) {
      const pts = path.map((p) => pos(c.at.get(p)!)), curve = through(pts, 16), first = curve[0]!
      glide(first[0], first[1] - 30, near(), () => {
        let at = -1, t = performance.now(), u = 0; const n = path.length - 1
        halt = () => { cancelAnimationFrame(anim); anim = 0; end(false) }
        const f = (m: number) => {
          const dt = Math.min(50, m - t) / 1000; t = m
          // Sale y llega despacio
          u = Math.min(n, u + dt * Math.min(2.1, .5 + u * 1.2, .45 + (n - u) * .9))
          const i = Math.min(curve.length - 2, Math.floor(u * 16)), r = u * 16 - i, a = curve[i]!, b = curve[i + 1]!
          cx = a[0] + (b[0] - a[0]) * r; cy = a[1] + (b[1] - a[1]) * r - 30; lit = -(cy + 30); draw()
          const j = Math.round(u); if (j !== at) { at = j; sel = path[j]!; step(sel) }
          if (u < n - .001) { anim = requestAnimationFrame(f); return }
          anim = 0; halt = null; lit = 1e5; draw(); end(true)
        }
        lit = -first[1]; anim = requestAnimationFrame(f)
      })
    },
    halt: () => stop(),
    redraw() { widths.clear(); draw() },
    /** Para las pruebas: dónde se ve cada persona. */
    where: (p: Person): Pt | null => { const n = c.at.get(p); if (!n) return null; const [x, y] = pos(n); return [sx(x), sy(y)] },
    destroy() { dead = true; cancelAnimationFrame(anim); cancelAnimationFrame(morph); cancelAnimationFrame(raf); ro.disconnect(); theme.disconnect(); dark.removeEventListener('change', colors) },
  }
}
export type Tree = ReturnType<typeof tree>
