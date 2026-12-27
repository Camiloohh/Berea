// El mapa: un lienzo que se arrastra y se acerca. Costas y ríos son trazos; el relieve, dos imágenes grises ligeras.
import type { Box, Shape, Spot } from './geo'
import { shade } from './relief'

export interface Mark { x: number; y: number; n: number; spot: Spot }
/** `plain`: varios recorridos a la vez, con puntos en lugar de números. */
export interface Track { marks: Mark[]; legs: [number, number][][]; at: number; plain?: boolean }
interface Opts { shape: Shape; spots: Spot[]; name: (s: Spot) => string; pick: (s: Spot | null, stop?: number) => void; still: () => boolean }

const TAU = Math.PI * 2, clamp = (x: number, a: number, z: number) => Math.min(z, Math.max(a, x))
/** Con cuántas menciones aparece un lugar según lo cerca que se mire. */
const least = (z: number) => (z < 5.2 ? 60 : z < 6 ? 24 : z < 7 ? 12 : z < 8 ? 6 : z < 9 ? 3 : z < 10 ? 2 : 1)

/** Curva suave que pasa por todos los puntos. */
function smooth(p: [number, number][]) {
  if (p.length < 3) return p
  const out: [number, number][] = [p[0]!]
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i]!, b = p[i]!, c = p[i + 1]!, d = p[i + 2] ?? c
    for (let k = 1; k <= 10; k++) {
      const t = k / 10, f = (j: 0 | 1) => { const m1 = (c[j] - a[j]) * .32, m2 = (d[j] - b[j]) * .32, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * m2 }
      out.push([f(0), f(1)])
    }
  }
  return out
}
type Pic = ImageBitmap | HTMLCanvasElement
/** Prepara los relieves en segundo plano; donde el navegador no lo permita, aquí mismo y por franjas. Sin relieve, el mapa sigue sirviendo. */
function reliefs(urls: string[], got: (url: string, pic: Pic) => void): () => void {
  const here = (url: string) => void shade(url, (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), () => new Promise((r) => setTimeout(r))).then((c) => got(url, c), () => {})
  if (typeof OffscreenCanvas === 'undefined') { urls.forEach(here); return () => {} }
  const w = new Worker(new URL('./relief.worker.ts', import.meta.url), { type: 'module' })
  let left = urls.length
  w.onmessage = (e: MessageEvent<{ url: string; bmp?: ImageBitmap }>) => { if (e.data.bmp) got(e.data.url, e.data.bmp); else here(e.data.url); if (!--left) w.terminate() }
  w.onerror = () => { w.terminate(); urls.forEach(here) }
  urls.forEach((u) => w.postMessage(u))
  return () => w.terminate()
}

export function chart(cv: HTMLCanvasElement, o: Opts) {
  const g = cv.getContext('2d')!, [X0, Y0, X1, Y1] = o.shape.world, q = o.shape.q
  let W = 0, H = 0, dpr = 1
  let cx = .5979, cy = .4075, k = 256 * 2 ** 7 // centro y cuántos píxeles mide el mundo entero
  let sel: Spot | null = null, track: Track | null = null, raf = 0, anim = 0, dead = false
  let world: Pic | null = null, holy: Pic | null = null
  let ink: Record<string, string> = {}
  let hits: { box: [number, number, number, number]; x: number; y: number; spot: Spot; stop?: number }[] = []

  const path = (rs: number[][], from = 0, close = true) => {
    const p = new Path2D()
    for (const r of rs) { let x = 0, y = 0; for (let i = from; i < r.length; i += 2) { x += r[i]!; y += r[i + 1]!; if (i === from) p.moveTo(x - X0 * q, y - Y0 * q); else p.lineTo(x - X0 * q, y - Y0 * q) } if (close) p.closePath() }
    return p
  }
  const land = path(o.shape.land), lakes = path(o.shape.lakes), rivers = [1, 2, 3].map((w) => path(o.shape.rivers.filter((r) => r[0] === w), 1, false))
  const sx = (x: number) => (x - cx) * k + W / 2, sy = (y: number) => (y - cy) * k + H / 2
  const colors = () => { const s = getComputedStyle(cv); ink = Object.fromEntries(['sea', 'land', 'shore', 'river', 'text', 'dim', 'accent', 'on-accent', 'watertext'].map((n) => [n, s.getPropertyValue('--' + n).trim()])); ink.relief = s.getPropertyValue('--relief').trim() || '.5'; ink.font = s.fontFamily; draw() }
  const draw = () => { if (!raf && !dead) raf = requestAnimationFrame(paint) }
  const least_k = () => Math.max(W / (X1 - X0), H / (Y1 - Y0))
  function fix() {
    k = clamp(k, least_k(), 256 * 2 ** 14.6)
    cx = clamp(cx, X0 + W / 2 / k, X1 - W / 2 / k); cy = clamp(cy, Y0 + H / 2 / k, Y1 - H / 2 / k)
  }
  const widths = new Map<string, number>()
  const wide = (font: string, s: string) => { const key = font + s; let w = widths.get(key); if (w === undefined) { g.font = font; w = g.measureText(s).width; widths.set(key, w) } return w }

  function paint() {
    raf = 0
    if (!W) return
    const z = Math.log2(k / 256)
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = ink.sea!; g.fillRect(0, 0, W, H)
    const unit = k / q
    const vector = (f: () => void) => { g.save(); g.translate(sx(X0), sy(Y0)); g.scale(unit, unit); f(); g.restore() }
    vector(() => { g.fillStyle = ink.land!; g.fill(land); g.fillStyle = ink.sea!; g.fill(lakes) })
    g.globalAlpha = +ink.relief!
    // El detalle de Tierra Santa entra al acercarse y sustituye al general
    const near = holy ? clamp((z - 6.6) / .8, 0, 1) : 0, [a, b, c, d] = o.shape.holy
    if (world) { g.globalAlpha = +ink.relief! * (1 - .35 * near); g.drawImage(world, sx(X0), sy(Y0), (X1 - X0) * k, (Y1 - Y0) * k) }
    if (holy && near) { g.globalAlpha = +ink.relief! * near; g.drawImage(holy, sx(a), sy(b), (c - a) * k, (d - b) * k) }
    g.globalAlpha = 1
    vector(() => {
      g.lineJoin = g.lineCap = 'round'
      g.strokeStyle = ink.river!; rivers.forEach((r, i) => { g.lineWidth = clamp((i + 1) * .42 * 2 ** ((z - 5) / 3), .5, 4) / unit; g.stroke(r) })
      g.strokeStyle = ink.shore!; g.lineWidth = 1 / unit; g.stroke(land); g.stroke(lakes)
    })
    hits = []
    const taken: [number, number, number, number][] = []
    const free = (r: [number, number, number, number]) => !taken.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])
    if (track) route(track, taken)
    const text = (s: string, x: number, y: number, color: string) => { g.lineWidth = 3.4; g.strokeStyle = ink.land!; g.lineJoin = 'round'; g.globalAlpha = .82; g.strokeText(s, x, y); g.globalAlpha = 1; g.fillStyle = color; g.fillText(s, x, y) }
    const one = (s: Spot, must: boolean, stop?: number) => {
      const x = sx(s.x), y = sy(s.y)
      if (x < -60 || x > W + 60 || y < -20 || y > H + 20) return
      const region = s.kind === 1 || (s.kind === 3 && s.n > 8 && s.id !== 'jordan'), name = o.name(s), on = s === sel
      if (region && z > 10.5 && !must) return
      const font = region ? `${s.kind === 3 ? 'italic ' : ''}600 ${s.n > 60 ? 13 : 12}px ${ink.font}` : `${on ? 700 : 600} ${on ? 15 : s.n > 40 ? 14 : 13}px ${ink.font}`
      const shown = s.kind === 1 && !must ? name.toUpperCase() : name, w = wide(font, shown), h = 17
      g.font = font; g.textBaseline = 'middle'
      if (region && !must) {
        const r: [number, number, number, number] = [x - w / 2 - 3, y - h / 2, x + w / 2 + 3, y + h / 2]
        if (!free(r)) return
        taken.push(r); g.textAlign = 'center'; text(shown, x, y, s.kind === 3 ? ink.watertext! : ink.dim!); hits.push({ box: r, x, y, spot: s, stop }); return
      }
      const gap = stop !== undefined ? 15 : on ? 11 : 8
      // Se prueba a la derecha, a la izquierda, arriba y abajo; si no cabe, no se escribe
      const tries: [number, number, CanvasTextAlign][] = [[x + gap, y, 'left'], [x - gap, y, 'right'], [x, y - gap - 7, 'center'], [x, y + gap + 7, 'center']]
      const boxes = tries.map(([tx, ty, al]) => { const l = al === 'left' ? tx : al === 'right' ? tx - w : tx - w / 2; return [l - 2, ty - h / 2, l + w + 2, ty + h / 2] as [number, number, number, number] })
      const dot: [number, number, number, number] = [x - 4, y - 4, x + 4, y + 4]
      if (stop === undefined && !must && !free(dot)) return
      let i = boxes.findIndex((r) => free(r) && r[0] > 2 && r[2] < W - 2)
      if (i < 0) { if (!on) { if (stop !== undefined) hits.push({ box: dot, x, y, spot: s, stop }); return } i = 0 }
      if (stop === undefined) point(s, x, y, on)
      const [tx, ty, al] = tries[i]!
      g.font = font; g.textAlign = al; text(shown, tx, ty, on ? ink.accent! : s.kind === 3 ? ink.watertext! : ink.text!)
      taken.push(boxes[i]!, dot); hits.push({ box: boxes[i]!, x, y, spot: s, stop })
    }
    const onTrack = new Set(track?.marks.map((m) => m.spot.id))
    if (sel && !onTrack.has(sel.id)) one(sel, true)
    if (track) { const cur = track.marks[track.at]; if (cur) one(cur.spot, true, track.at); track.marks.forEach((m, i) => { if (m.spot !== cur?.spot && track!.marks.findIndex((x) => x.spot === m.spot) === i) one(m.spot, true, i) }) }
    const min = least(z) * (track ? 4 : 1)
    for (const s of o.spots) { if (s.n < min && !(z >= 9.6)) break; if (s !== sel && !onTrack.has(s.id)) one(s, false) }
  }
  function point(s: Spot, x: number, y: number, on: boolean) {
    g.beginPath()
    if (s.kind === 2) { const r = on ? 7 : 4.5; g.moveTo(x, y - r); g.lineTo(x + r, y + r * .75); g.lineTo(x - r, y + r * .75); g.closePath() } else g.arc(x, y, on ? 6 : s.n > 40 ? 4 : 3, 0, TAU)
    g.fillStyle = on ? ink.accent! : s.kind === 3 ? ink.watertext! : ink.text!; g.lineWidth = on ? 3 : 2; g.strokeStyle = ink.land!; g.stroke()
    // Hueco: su ubicación se discute
    if (s.sure === 0 && !on) { g.fillStyle = ink.land!; g.fill(); g.lineWidth = 1.6; g.strokeStyle = ink.text!; g.stroke() } else g.fill()
  }
  function route(t: Track, taken: [number, number, number, number][]) {
    const line = (legs: [number, number][][]) => { g.beginPath(); for (const l of legs) l.forEach(([x, y], i) => (i ? g.lineTo(sx(x), sy(y)) : g.moveTo(sx(x), sy(y)))); g.stroke() }
    g.lineJoin = g.lineCap = 'round'
    g.strokeStyle = ink.land!; g.lineWidth = 6; g.globalAlpha = .75; line(t.legs); g.globalAlpha = 1
    g.strokeStyle = ink.accent!; g.lineWidth = 2.6; g.setLineDash([1, 6]); line(t.legs.slice(t.at)); g.setLineDash([]); line(t.legs.slice(0, t.at))
    // Un lugar que se repite en el recorrido lleva un solo círculo: el de la parada actual o la primera
    const cur = t.marks[t.at], tiny = (x: number, y: number) => { g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fillStyle = ink.accent!; g.fill() }
    const badge = (m: Mark, on: boolean) => {
      const x = sx(m.x), y = sy(m.y), r = on ? 13 : 10
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = on ? ink.accent! : ink.land!; g.fill(); g.lineWidth = 2; g.strokeStyle = on ? ink.land! : ink.accent!; g.stroke()
      g.font = `700 ${on ? 13 : 11}px ${ink.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? ink['on-accent']! : ink.accent!; g.fillText(String(m.n), x, y + .5)
      taken.push([x - r, y - r, x + r, y + r])
    }
    // Donde se amontonan, solo cabe el número de una; las demás quedan como puntos, por debajo
    const kept: Mark[] = cur ? [cur] : []
    t.marks.forEach((m, i) => {
      if (m.spot === cur?.spot || t.marks.findIndex((x) => x.spot === m.spot) !== i) return
      const x = sx(m.x), y = sy(m.y)
      if (t.plain || kept.some((o) => Math.hypot(sx(o.x) - x, sy(o.y) - y) < (o === cur ? 24 : 21))) tiny(x, y); else kept.push(m)
    })
    for (const m of kept) if (m !== cur) badge(m, false)
    if (cur) badge(cur, true)
  }

  /* Movimiento */
  const stop = () => { cancelAnimationFrame(anim); anim = 0 }
  function glide(tx: number, ty: number, tk: number) {
    stop()
    const save = [cx, cy, k] as const; cx = tx; cy = ty; k = tk; fix(); tx = cx; ty = cy; tk = k; [cx, cy, k] = save
    if (o.still() || !W) { cx = tx; cy = ty; k = tk; return draw() }
    // Si va lejos, se aleja un poco a mitad de camino para que se entienda hacia dónde se mueve
    const far = Math.hypot(tx - cx, ty - cy) * Math.min(k, tk) / Math.max(W, H), dip = far > 1.2 ? Math.min(2.4, Math.log2(far) * .9) : 0
    const l0 = Math.log2(save[2]), l1 = Math.log2(tk), ms = clamp(380 + far * 160, 380, 1100), t0 = performance.now()
    let e0 = 0, x = save[0], y = save[1]
    const step = (now: number) => {
      const t = clamp((now - t0) / ms, 0, 1), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
      x = save[0] + (tx - save[0]) * e; y = save[1] + (ty - save[1]) * e; e0 = l0 + (l1 - l0) * e - Math.sin(Math.PI * e) * dip
      cx = x; cy = y; k = 2 ** e0; if (t === 1) k = tk
      fix(); draw(); anim = t < 1 ? requestAnimationFrame(step) : 0
    }
    anim = requestAnimationFrame(step)
  }
  /** Acerca o aleja dejando quieto el punto (x, y) de la pantalla. */
  function zoomAt(f: number, x = W / 2, y = H / 2) {
    const nk = clamp(k * f, least_k(), 256 * 2 ** 14.6), mx = cx + (x - W / 2) / k, my = cy + (y - H / 2) / k
    return [mx - (x - W / 2) / nk, my - (y - H / 2) / nk, nk] as const
  }
  const jump = ([x, y, z]: readonly [number, number, number]) => { cx = x; cy = y; k = z; fix(); draw() }

  const fingers = new Map<number, [number, number]>()
  let moved = 0, pinch = 0, vx = 0, vy = 0, last = 0, tapped = 0
  const at = (e: PointerEvent | WheelEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const down = (e: PointerEvent) => { if (e.button) return; stop(); fingers.set(e.pointerId, at(e)); try { cv.setPointerCapture(e.pointerId) } catch { /* el puntero ya se fue */ } if (fingers.size === 1) { moved = 0; vx = vy = 0 } pinch = 0 }
  const move = (e: PointerEvent) => {
    const p = fingers.get(e.pointerId)
    if (!p) return
    const n = at(e)
    if (fingers.size === 2) {
      const other = [...fingers].find(([id]) => id !== e.pointerId)![1], d = Math.hypot(n[0] - other[0], n[1] - other[1]), was = Math.hypot(p[0] - other[0], p[1] - other[1])
      const mx = (n[0] + other[0]) / 2, my = (n[1] + other[1]) / 2, px = (p[0] + other[0]) / 2, py = (p[1] + other[1]) / 2
      cx -= (mx - px) / k; cy -= (my - py) / k; if (was > 0) jump(zoomAt(d / was, mx, my)); pinch = 1; moved = 99
    } else {
      const dx = n[0] - p[0], dy = n[1] - p[1], now = performance.now(), dt = Math.max(1, now - last)
      moved += Math.abs(dx) + Math.abs(dy); if (moved > 6 || e.pointerType === 'mouse') { cx -= dx / k; cy -= dy / k; vx = .7 * dx / dt + .3 * vx; vy = .7 * dy / dt + .3 * vy; fix(); draw() } last = now
    }
    fingers.set(e.pointerId, n)
  }
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return
    if (e.type === 'pointercancel' || fingers.size || pinch) return
    if (moved <= 6) {
      const [x, y] = at(e), now = performance.now()
      if (now - tapped < 320) { tapped = 0; glide(...zoomAt(2, x, y)); return }
      tapped = now; tap(x, y); return
    }
    if (performance.now() - last > 60 || o.still()) return
    let t = performance.now()
    const slide = (now: number) => { const dt = Math.min(40, now - t), f = Math.exp(-dt / 260); t = now; cx -= vx * dt / k; cy -= vy * dt / k; vx *= f; vy *= f; fix(); draw(); anim = Math.hypot(vx, vy) > .02 ? requestAnimationFrame(slide) : 0 }
    anim = requestAnimationFrame(slide)
  }
  function tap(x: number, y: number) {
    let best: (typeof hits)[number] | undefined, top = 26
    for (const h of hits) { const inside = x >= h.box[0] - 3 && x <= h.box[2] + 3 && y >= h.box[1] - 6 && y <= h.box[3] + 6, d = inside ? 4 : Math.hypot(h.x - x, h.y - y); if (d < top) { top = d; best = h } }
    o.pick(best?.spot ?? null, best?.stop)
  }
  const wheel = (e: WheelEvent) => { e.preventDefault(); stop(); jump(zoomAt(2 ** (-clamp(e.deltaMode ? e.deltaY * 30 : e.deltaY, -240, 240) / (e.ctrlKey ? 90 : 300)), ...at(e))) }
  const keys = (e: KeyboardEvent) => {
    const d = 90 / k, m: Record<string, () => void> = { ArrowLeft: () => glide(cx - d, cy, k), ArrowRight: () => glide(cx + d, cy, k), ArrowUp: () => glide(cx, cy - d, k), ArrowDown: () => glide(cx, cy + d, k), '+': () => glide(...zoomAt(1.8)), '=': () => glide(...zoomAt(1.8)), '-': () => glide(...zoomAt(1 / 1.8)) }
    if (m[e.key] && !e.ctrlKey && !e.metaKey) { e.preventDefault(); m[e.key]!() }
  }
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
  cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('keydown', keys)
  let later: (() => void) | null = null
  const ro = new ResizeObserver(() => {
    const r = cv.getBoundingClientRect()
    if (!r.width) return
    W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
    fix(); if (later) { const f = later; later = null; f() } if (raf) cancelAnimationFrame(raf); paint()
  })
  colors(); ro.observe(cv)
  const theme = new MutationObserver(colors), dark = matchMedia('(prefers-color-scheme: dark)')
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); dark.addEventListener('change', colors)
  const quit = reliefs(['/geo/holy.webp', '/geo/world.webp'], (u, pic) => { if (u.includes('holy')) holy = pic; else world = pic; draw() })

  const ready = (f: () => void) => (W ? f() : (later = f))
  return {
    zoom: (f: number) => glide(...zoomAt(f)),
    select(s: Spot | null) { sel = s; draw() },
    /** Lleva el mapa a un lugar; si ya se ve bien, no se mueve de más. */
    show: (s: { x: number; y: number }, z?: number) => ready(() => glide(s.x, s.y, z ? 256 * 2 ** z : Math.max(k, 256 * 2 ** 7.6))),
    /** Muestra un recuadro entero, dejando sitio abajo para los botones de las paradas. */
    fit: (b: Box) => ready(() => { const pad = 40, foot = 48, z = Math.min((W - pad * 2) / (b[2] - b[0]), (H - pad * 2 - foot) / (b[3] - b[1]), 256 * 2 ** 10); glide((b[0] + b[2]) / 2, (b[1] + b[3]) / 2 + foot / 2 / z, z) }),
    track(t: Track | null) { track = t && { ...t, legs: t.legs.map(smooth) }; draw() },
    step(i: number) { if (track) { track.at = i; draw() } },
    redraw: draw,
    destroy() { dead = true; quit(); stop(); cancelAnimationFrame(raf); ro.disconnect(); theme.disconnect(); dark.removeEventListener('change', colors) },
  }
}
export type Chart = ReturnType<typeof chart>
