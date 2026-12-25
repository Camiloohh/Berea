// Libro interactivo. Cada hoja es HTML real (se puede seleccionar, copiar y leer con
// lector de pantalla) y gira con transformaciones 3D que resuelve la tarjeta gráfica.
// En calidad completa la hoja se divide en tiras encadenadas que la curvan como papel;
// en equipos modestos es una sola pieza, y con animaciones desactivadas cambia al instante.
import { book } from '../../shared/books'
import { bookName, unvid, vid } from '../../shared/refs'
import { prefs, setPrefs, SIZES, textDir, textLang, uiLang, type Ver } from '../lib/prefs'
import { loadBook } from './data'
import { blockHtml, type Decor } from './blocks'
import { Paginator, type Layout } from './paginate'

/** Lo que se ve ahora. `id` es el versículo de referencia: el que se pidió, si sigue a la vista. */
export interface Spot { id: number; b: number; c1: number; v1: number; c2: number; v2: number; page: number; pages: number; done: boolean }
interface Hooks {
  decor: (b: number, c: number) => Decor
  moved: (s: Spot) => void
  busy: (on: boolean) => void
  failed: () => void
  pen: () => boolean // con el rotulador activo, arrastrar sobre el texto subraya en vez de pasar la hoja
}
interface At { b: number; page: number } // page = página izquierda, siempre par
const STRIPS = 6
const SLOW = 0.17 // ms por versículo al maquetar; por encima, la hoja curva daría tirones
const cache = new Map<string, Paginator>()
const idle: (f: () => void) => void = 'requestIdleCallback' in window ? (f) => requestIdleCallback(f, { timeout: 800 }) : (f) => setTimeout(f, 60)

export class Engine {
  lay!: Layout
  pw = 0; ph = 0
  ver: Ver
  at: At = { b: 1, page: 0 }
  anchor = vid(1, 1, 1) // versículo que se conserva al cambiar tamaño, versión o letra
  private ruler = document.createElement('div')
  private left: HTMLElement; private right: HTMLElement
  private leaf: HTMLElement; private shadeL: HTMLElement; private shadeR: HTMLElement
  private strips: { el: HTMLElement; front: HTMLElement; back: HTMLElement; shade: HTMLElement[] }[] = []
  private flip: { from: At; to: At; dir: 1 | -1; p: number; raf: number; finish: () => void } | null = null
  private ticket = 0
  private slow = 0
  private dead = false

  constructor(private root: HTMLElement, private hooks: Hooks) {
    this.ver = prefs.ver
    const q = (s: string) => root.querySelector<HTMLElement>(s)!
    this.left = q('.pg.l'); this.right = q('.pg.r'); this.leaf = q('.leaf'); this.shadeL = q('.under.l'); this.shadeR = q('.under.r')
    this.ruler.className = 'ruler txt'
    this.ruler.setAttribute('aria-hidden', 'true')
    root.append(this.ruler)
    this.dragging()
  }
  destroy() { this.dead = true; this.ticket++; if (this.flip) cancelAnimationFrame(this.flip.raf) }

  /** Calcula el tamaño de página para el espacio disponible. Devuelve false si nada cambió. */
  resize(w: number, h: number): boolean {
    const font = SIZES[prefs.size]!, L = Math.round(font * 1.56)
    let ph = Math.min(h, 940)
    // El ancho es múltiplo del número de tiras para que casen al píxel
    const pw = Math.floor(Math.min(w / 2, ph * 0.86, 680) / STRIPS) * STRIPS
    ph = Math.min(ph, Math.round(pw * 1.5))
    const padX = Math.round(pw * 0.085), head = 52, foot = 44
    const auto = pw - padX * 2 >= font * 25 ? 2 : 1
    const cols = prefs.cols || auto
    const gap = cols === 2 ? Math.round(font * 1.5) : 0
    const colW = Math.floor((pw - padX * 2 - gap) / cols)
    const lines = Math.max(4, Math.floor((ph - head - foot) / L))
    const key = [colW, lines, cols, font, prefs.lines].join()
    this.pw = pw; this.ph = head + foot + lines * L
    const s = this.root.style
    const set = { '--pw': pw, '--ph': this.ph, '--sw': pw / STRIPS, '--L': L, '--fs': font, '--cw': colW, '--gap': gap, '--px': padX }
    for (const [k, v] of Object.entries(set)) s.setProperty(k, v + 'px')
    if (this.lay?.key === key) return false
    this.lay = { colW, lines, cols, L, key }
    cache.clear()
    return true
  }

  // ---------- Paginado ----------
  private async pager(b: number): Promise<Paginator> {
    const k = this.key(b)
    let p = cache.get(k)
    if (!p) {
      const { ver, lay } = this
      const data = await loadBook(ver, b)
      p = cache.get(k)
      if (!p) {
        p = new Paginator(b, ver, data, lay, this.ruler)
        if (lay === this.lay) {
          cache.set(k, p)
          if (cache.size > 6) cache.delete(cache.keys().next().value!)
        }
      }
    }
    return p
  }
  /** Pagina lo necesario para llegar a un capítulo (o todo el libro) cediendo el paso a la interfaz. */
  private async until(p: Paginator, c: number) {
    const mine = this.ticket
    // Se pagina un capítulo de más para conocer también la página contigua
    while (!(p.done || (c < 900 && p.has(Math.min(c + 1, book(p.b).ch))))) {
      p.step(24)
      if (p.done) break
      await new Promise((r) => setTimeout(r))
      if (mine !== this.ticket || this.dead) return false
    }
    return true
  }
  private background() {
    const p = this.peek(this.at.b)
    if (!p || this.dead) return
    if (this.flip) { idle(() => this.background()); return }
    if (!p.done) {
      p.step(10)
      if (p.done) this.report()
      idle(() => this.background())
    } else {
      this.warm()
      // Dejamos listo el libro vecino cuando se está cerca del borde
      const next = this.at.page + 6 >= p.pages && this.at.b < 66 ? this.at.b + 1 : this.at.page < 4 && this.at.b > 1 ? this.at.b - 1 : 0
      if (next) void this.pager(next).then((q) => { const go = () => { if (!q.done && !this.dead && !this.flip) { q.step(10); idle(go) } }; go() }).catch(() => {})
    }
  }
  private key(b: number) { return `${this.ver}/${b}/${uiLang(this.ver)}/${this.lay.key}` }
  private peek(b: number) { return cache.get(this.key(b)) }

  // ---------- Pintado ----------
  private html(at: At | null, side: 0 | 1): string {
    const p = at && this.peek(at.b), n = at ? at.page + side : 0
    if (!p || n < 0 || n >= p.pages) return p && n === p.pages && p.done ? `<div class="endmark" aria-hidden="true"></div>` : ''
    const { cols, L } = this.lay
    const r = p.range(n)!
    const name = bookName(p.b, uiLang(p.ver))
    const head = r.c1 === r.c2 ? (r.v1 === r.v2 ? `${r.c1}:${r.v1}` : `${r.c1}:${r.v1}–${r.v2}`) : `${r.c1}:${r.v1} – ${r.c2}:${r.v2}`
    let html = `<header class="ph" aria-hidden="true"><b>${name}</b><span>${head}</span></header><div class="cols" lang="${textLang(p.ver, p.b)}" dir="${textDir(p.ver, p.b)}">`
    const memo = new Map<number, Decor>()
    const dec = (c: number) => { let d = memo.get(c); if (!d) memo.set(c, (d = this.hooks.decor(p.b, c))); return d }
    for (let i = n * cols; i < (n + 1) * cols; i++) {
      const col = p.cols[i]
      html += '<div class="col txt">'
      if (col) {
        html += `<div class="clip" style="height:${col.lines * L}px"><div style="margin-top:${-col.skip * L}px">`
        for (let j = col.from; j < col.to; j++) { const x = p.blocks[j]!; html += blockHtml(x, p.b, p.ver, dec(x.c)) }
        html += '</div></div>'
      }
      html += '</div>'
    }
    return html + `</div><footer class="pf" aria-hidden="true">${n + 1}</footer>`
  }
  private paint() {
    this.left.innerHTML = this.html(this.at, 0)
    this.right.innerHTML = this.html(this.at, 1)
  }
  /** Vuelve a pintar las páginas visibles (al subrayar, seleccionar...). */
  refresh() { if (!this.flip && this.peek(this.at.b)) this.paint() }

  spot(): Spot | null {
    const p = this.peek(this.at.b)
    const a = p?.range(this.at.page), z = p?.range(this.at.page + 1) ?? a
    if (!a || !z) return null
    const b = this.at.b, lo = vid(b, a.c1, a.v1), hi = vid(b, z.c2, z.v2)
    return { id: this.anchor >= lo && this.anchor <= hi ? this.anchor : lo, b, c1: a.c1, v1: a.v1, c2: z.c2, v2: z.v2, page: this.at.page, pages: p!.pages, done: p!.done }
  }
  private report() { const s = this.spot(); if (s) this.hooks.moved(s) }
  private settle(at: At, keepAnchor = false) {
    this.at = at
    this.paint()
    const s = this.spot()
    if (s && !keepAnchor) this.anchor = vid(s.b, s.c1, s.v1)
    this.report()
    idle(() => this.background())
  }

  // ---------- Navegación ----------
  async open(id: number, animate = true) {
    const { b, c, v } = unvid(id)
    this.finish()
    const mine = ++this.ticket
    this.anchor = id
    const wait = setTimeout(() => this.hooks.busy(true), 120)
    try {
      const p = await this.pager(b)
      if (mine !== this.ticket || this.dead) return
      if (!(await this.until(p, c || 1))) return
      const page = p.pageOf(c || 1, v || 1) & ~1
      const to = { b, page }
      const same = to.b === this.at.b && to.page === this.at.page && this.left.childElementCount > 0
      if (same || !animate || !this.left.childElementCount || !this.motion()) this.settle(to, true)
      else { await this.turn(to, b * 1e4 + page > this.at.b * 1e4 + this.at.page ? 1 : -1); this.anchor = id }
    } catch (e) {
      if (mine === this.ticket) { console.error(e); this.hooks.failed() }
    } finally { clearTimeout(wait); if (mine === this.ticket) this.hooks.busy(false) }
  }
  private async neighbor(dir: 1 | -1): Promise<At | null> {
    const { b, page } = this.at
    const p = await this.pager(b)
    if (dir === 1) {
      while (!p.done && p.pages <= page + 3) p.step(12)
      if (page + 2 < p.pages) return { b, page: page + 2 }
      if (b === 66) return null
      const q = await this.pager(b + 1)
      while (!q.done && q.pages < 3) q.step(12)
      return { b: b + 1, page: 0 }
    }
    if (page >= 2) return { b, page: page - 2 }
    if (b === 1) return null
    const q = await this.pager(b - 1)
    if (!(await this.until(q, 999))) return null
    return { b: b - 1, page: (q.pages - 1) & ~1 }
  }
  async step(dir: 1 | -1) {
    this.finish()
    const mine = ++this.ticket
    try {
      const to = await this.neighbor(dir)
      if (!to || mine !== this.ticket || this.dead) return
      if (this.motion()) await this.turn(to, dir)
      else this.settle(to)
    } catch { this.hooks.failed() }
  }
  /** Página del libro abierto donde cae un versículo; -1 si aún no se ha paginado hasta ahí. */
  pageAt(id: number): number { const { b, c, v } = unvid(id), p = b === this.at.b ? this.peek(b) : null; return p?.has(c || 1) ? p.pageOf(c || 1, v || 1) : -1 }
  rangeOf(page: number) { return this.peek(this.at.b)?.range(page) ?? null }
  /** Salta a una página del libro actual (barra de avance). */
  async toPage(n: number) {
    const p = this.peek(this.at.b); if (!p) return
    this.finish(); this.ticket++
    const to = { b: this.at.b, page: Math.min(n, p.pages - 1) & ~1 }
    if (to.page === this.at.page) return
    if (this.motion()) await this.turn(to, to.page > this.at.page ? 1 : -1)
    else this.settle(to)
  }

  // ---------- Giro de la hoja ----------
  motion(): 0 | 1 | typeof STRIPS {
    if (prefs.motion === 'none') return 0
    if (prefs.motion === 'full') return STRIPS
    if (prefs.motion === 'simple') return 1
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0
    const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8
    return prefs.tier === 'simple' || navigator.hardwareConcurrency <= 4 || mem <= 4 || Paginator.cost > SLOW ? 1 : STRIPS
  }
  private build(n: number) {
    if (this.strips.length === n) return
    this.leaf.textContent = ''
    this.leaf.style.setProperty('--n', String(n))
    this.strips = []
    let parent = this.leaf
    for (let i = 0; i < n; i++) {
      const el = document.createElement('div')
      el.className = 'strip'
      el.innerHTML = '<div class="face f"><div class="pg r"></div><i></i><i></i></div><div class="face k"><div class="pg l"></div><i></i><i></i></div>'
      const [f, k] = el.children as unknown as [HTMLElement, HTMLElement]
      const w = this.pw / n
      ;(f.firstElementChild as HTMLElement).style.transform = `translateX(${-i * w}px)`
      ;(k.firstElementChild as HTMLElement).style.transform = `translateX(${-(this.pw - (i + 1) * w)}px)`
      parent.append(el)
      parent = el
      this.strips.push({ el, front: f.firstElementChild as HTMLElement, back: k.firstElementChild as HTMLElement, shade: [f.children[1], f.children[2], k.children[2], k.children[1]] as HTMLElement[] })
    }
  }
  /** Prepara la hoja que gira y lo que queda debajo. */
  private lift(to: At, dir: 1 | -1, n: number) {
    this.strips.length = this.leafWidth === this.pw ? this.strips.length : 0
    this.leafWidth = this.pw
    this.build(n)
    const now = [this.left.innerHTML, this.right.innerHTML] as const
    const next = [this.html(to, 0), this.html(to, 1)] as const
    const front = dir === 1 ? now[1] : next[1], back = dir === 1 ? next[0] : now[0]
    const mold = [front, back].map((h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content })
    this.strips.forEach((s, i) => {
      s.front.replaceChildren(mold[0]!.cloneNode(true)); s.back.replaceChildren(mold[1]!.cloneNode(true))
      if (n > 1) { this.trim(s.front, (i / n) * this.pw, ((i + 1) / n) * this.pw); this.trim(s.back, this.pw - ((i + 1) / n) * this.pw, this.pw - (i / n) * this.pw) }
    })
    if (dir === 1) this.right.innerHTML = next[1]
    else this.left.innerHTML = next[0]
    this.root.classList.add('turning')
    const f = { from: this.at, to, dir, p: dir === 1 ? 0 : 1, raf: 0, finish: () => {} }
    this.flip = f
    this.pose(f.p)
    return f
  }
  /** El primer giro obliga al navegador a preparar la gráfica (un tirón visible en equipos lentos).
   *  Se adelanta en reposo con una hoja casi plana, idéntica a la página que tiene debajo. */
  private static warmed = false
  private warm() {
    const n = this.motion()
    if (Engine.warmed || !n || this.flip || document.hidden) return
    Engine.warmed = true
    this.build(n); this.leafWidth = this.pw
    for (const s of this.strips) { s.front.innerHTML = this.right.innerHTML; s.back.innerHTML = this.left.innerHTML }
    this.root.classList.add('warm')
    this.pose(0.004)
    setTimeout(() => this.root.classList.remove('warm'), 120)
  }
  /** Página (0 izquierda, 1 derecha) donde está un versículo. */
  sideOf(id: number): 0 | 1 { const { b, c, v } = unvid(id), p = this.peek(b); return p && p.has(c) ? ((p.pageOf(c, v) & 1) as 0 | 1) : 0 }
  /** Cada tira solo necesita las columnas que asoman por ella: menos texto que dibujar. */
  private trim(page: HTMLElement, x0: number, x1: number) {
    const { cols, colW } = this.lay, pad = Math.round(this.pw * 0.085), gap = cols === 2 ? this.pw - pad * 2 - colW * 2 : 0
    const rtl = cols === 2 && page.querySelector<HTMLElement>('.cols')?.dir === 'rtl'
    page.querySelectorAll('.col').forEach((c, k) => { const i = rtl ? 1 - k : k, a = pad + i * (colW + gap); if (a > x1 || a + colW < x0) c.textContent = '' })
  }
  private leafWidth = 0
  /** Coloca la hoja: p = 0 plana a la derecha, p = 1 plana a la izquierda. */
  private pose(p: number) {
    const n = this.strips.length, lag = n > 1 ? 0.45 : 0
    let prev = 0, dark = 0
    for (let i = 0; i < n; i++) {
      // El borde libre se adelanta y el lomo lo sigue: de ahí sale la curva
      const s = n > 1 ? i / (n - 1) : 1
      const x = Math.min(1, Math.max(0, p * (1 + lag) - lag * (1 - s)))
      const a = 180 * (x * x * (3 - 2 * x) * 0.35 + x * 0.65)
      const g = this.strips[i]!
      g.el.style.transform = `${i ? `translateX(${this.pw / n}px) ` : ''}rotateY(${-(a - prev)}deg)`
      // Sombra continua: cada tira funde la luz de su borde interior con la del exterior
      const lift = Math.sin((a * Math.PI) / 180), inner = i ? dark : lift
      g.shade[0]!.style.opacity = String(inner * 0.3)
      g.shade[1]!.style.opacity = String(lift * 0.3)
      g.shade[2]!.style.opacity = String(inner * 0.22)
      g.shade[3]!.style.opacity = String(lift * 0.22)
      dark = lift
      prev = a
    }
    const arc = Math.sin(p * Math.PI)
    this.shadeR.style.opacity = String(p < 0.5 ? arc * 0.5 : arc * 0.25)
    this.shadeL.style.opacity = String(p > 0.5 ? arc * 0.5 : 0)
    if (this.flip) this.flip.p = p
  }
  private land(done: boolean) {
    const f = this.flip
    if (!f) return
    cancelAnimationFrame(f.raf)
    this.flip = null
    this.root.classList.remove('turning')
    if (done) this.settle(f.to)
    else this.paint()
    f.finish()
  }
  private finish() { this.land(true) }

  private animate(done: boolean, ms: number): Promise<void> {
    const f = this.flip!
    const from = f.p, target = done === (f.dir === 1) ? 1 : 0
    return new Promise((resolve) => {
      f.finish = resolve
      let t0 = 0, last = performance.now(), frames = 0, late = 0, worst = 0
      const tick = (now: number) => {
        if (this.flip !== f) return
        t0 ||= now
        if (last) { frames++; if (now - last > 30) late++; worst = Math.max(worst, now - last) }
        last = now
        const k = Math.min(1, (now - t0) / ms)
        const e = from === 0 || from === 1 ? (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2) : 1 - (1 - k) ** 3
        this.pose(from + (target - from) * e)
        if (k < 1) { f.raf = requestAnimationFrame(tick); return }
        this.judge(frames, late, worst)
        this.land(done)
      }
      f.raf = requestAnimationFrame(tick)
    })
  }
  /** Si aun así el equipo da tirones dos veces, se pasa a la hoja sencilla y se recuerda. */
  private judge(frames: number, late: number, worst: number) {
    if (prefs.motion !== 'auto' || this.strips.length === 1 || document.hidden) return
    if (worst > 180 || late > Math.max(4, frames * 0.3)) { if (++this.slow >= 2) setPrefs('tier', 'simple') } else this.slow = 0
  }
  private async turn(to: At, dir: 1 | -1) {
    this.lift(to, dir, this.motion() || 1)
    await this.animate(true, this.strips.length > 1 ? 720 : 520)
  }

  // ---------- Arrastrar la hoja con el ratón o el dedo ----------
  private dragging() {
    let id = -1, x0 = 0, y0 = 0, on = false, dir: 1 | -1 = 1, moves: [number, number][] = [], waiting = false
    const rel = (e: PointerEvent) => { const r = this.root.getBoundingClientRect(); return (e.clientX - r.left - r.width / 2) / (r.width / 2) }
    const angle = (x: number) => Math.acos(Math.min(1, Math.max(-1, x))) / Math.PI
    this.root.addEventListener('pointerdown', (e) => {
      if (e.button || id >= 0 || (e.target as Element).closest('button')) return
      const x = rel(e), edge = Math.abs(x) > 0.9
      if ((e.pointerType === 'mouse' || this.hooks.pen()) && !edge) return // el centro queda libre para seleccionar texto
      if (!this.motion()) { if (edge && e.pointerType === 'mouse') void this.step(x > 0 ? 1 : -1); return }
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; on = false; waiting = false; dir = x > 0 ? 1 : -1; moves = [[e.clientX, e.timeStamp]]
      if (e.pointerType === 'mouse') { e.preventDefault(); this.root.setPointerCapture(id) }
    })
    this.root.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return
      const dx = e.clientX - x0
      moves.push([e.clientX, e.timeStamp]); if (moves.length > 5) moves.shift()
      if (!on && !waiting) {
        if (Math.abs(dx) < 10) return
        if (e.pointerType !== 'mouse' && (Math.abs(e.clientY - y0) > Math.abs(dx) || !getSelection()?.isCollapsed)) { id = -1; return }
        dir = dx < 0 ? 1 : -1
        waiting = true
        this.finish()
        const mine = ++this.ticket, pid = id
        this.root.setPointerCapture(pid)
        void this.neighbor(dir).then((to) => {
          if (!to || mine !== this.ticket || id !== pid) return
          this.lift(to, dir, this.motion() || 1)
          on = true
        }).catch(() => this.hooks.failed())
        return
      }
      if (on) this.pose(angle(e.pointerType === 'mouse' ? rel(e) : (dir === 1 ? 1 : -1) + (dx / this.pw) * 1.1))
    })
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = -1
      // Solo cuenta el impulso de la última décima de segundo: soltar tras una pausa no lanza la hoja
      moves = [...moves.filter((m) => e.timeStamp - m[1] < 100), [e.clientX, e.timeStamp]]
      const [a, z] = [moves[0]!, moves.at(-1)!]
      const speed = (z[0] - a[0]) / Math.max(16, z[1] - a[1])
      if (on && this.flip) {
        const p = this.flip.p
        const fwd = Math.abs(speed) > 0.35 ? speed < 0 : p > 0.5
        void this.animate(fwd === (dir === 1), 420)
      } else if (e.type === 'pointerup' && Math.abs(e.clientX - x0) < 6 && e.pointerType === 'mouse') void this.step(rel(e) > 0 ? 1 : -1)
      else if (waiting && e.type === 'pointerup') void this.step(dir)
      on = false
    }
    this.root.addEventListener('pointerup', up)
    this.root.addEventListener('pointercancel', up)
  }
}
