import { textDir, textLang, type Ver } from '../lib/prefs'
import type { BookData } from './data'
import { blockHtml, chapterBlocks, noDecor, type Block } from './blocks'

export interface Layout { colW: number; lines: number; cols: number; L: number; key: string }
/** Una columna de texto: bloques [from, to), saltando `skip` líneas del primero. */
export interface Col { from: number; to: number; skip: number; lines: number }

/** Reparte un libro en columnas, por tandas, para no bloquear nunca la pantalla. */
export class Paginator {
  blocks: Block[] = []
  cols: Col[] = []
  done = false
  /** Milisegundos por versículo que tarda este equipo en maquetar: mide su velocidad real. */
  static cost = 0
  private ch = 0
  private chStart: number[] = [] // capítulo -> primer bloque
  private vline = new Map<number, number>() // capítulo*1000+versículo -> línea dentro de su bloque
  private vblock = new Map<number, number>()
  private open: Col | null = null

  constructor(public b: number, public ver: Ver, private data: BookData, public lay: Layout, private ruler: HTMLElement) {}

  private measureChapter() {
    const c = ++this.ch, L = this.lay.L, t0 = performance.now()
    const fresh = chapterBlocks(this.data, this.ver, this.b, c, true)
    const base = this.blocks.length
    this.chStart[c] = base
    this.ruler.lang = textLang(this.ver, this.b); this.ruler.dir = textDir(this.ver, this.b)
    this.ruler.innerHTML = fresh.map((x) => blockHtml(x, this.b, this.ver, noDecor)).join('')
    const kids = this.ruler.children
    fresh.forEach((x, i) => {
      const el = kids[i] as HTMLElement
      x.lines = Math.max(1, Math.round(el.offsetHeight / L))
      const many = x.parts.length > 1
      let top = 0, unit = L, nums: NodeListOf<Element> | null = null, k = 0
      // el libro puede estar escalado junto al panel: se mide en la escala real de pantalla
      if (many) { const r = el.getBoundingClientRect(); top = r.top; unit = r.height / x.lines; nums = el.querySelectorAll('.n') }
      for (const p of x.parts) if (p.first) {
        const id = c * 1000 + p.v
        this.vblock.set(id, base + i)
        // el número se alinea arriba de su línea: su centro cae dentro de ella
        const r = nums ? nums[k++]!.getBoundingClientRect() : null
        this.vline.set(id, r ? Math.min(x.lines - 1, Math.max(0, Math.floor((r.top + r.height / 2 - top) / unit))) : 0)
      }
    })
    this.blocks.push(...fresh)
    const n = this.data.c[c - 1]!.length
    if (n > 15) { const ms = (performance.now() - t0) / n; Paginator.cost = Paginator.cost ? Math.min(ms, Paginator.cost * 0.7 + ms * 0.3) : ms }
    this.flow(base)
    if (c === this.data.c.length) { this.done = true; this.ruler.textContent = '' }
  }

  private flow(i: number) {
    const max = this.lay.lines, B = this.blocks
    const isHead = (x?: Block) => !!x && (x.kind === 'title' || x.kind === 'chap' || x.kind === 's' || x.kind === 'r' || x.kind === 'd')
    const newCol = (from: number, skip: number) => { this.open = { from, to: from, skip, lines: 0 }; this.cols.push(this.open) }
    if (!this.open) newCol(i, 0)
    while (i < B.length) {
      const x = B[i]!
      let col = this.open!
      if (isHead(x) && !isHead(B[i - 1]) && col.lines) {
        // Los títulos viajan juntos y con al menos dos líneas de texto debajo
        let need = 0, j = i
        while (isHead(B[j])) need += B[j++]!.lines
        need += Math.min(2, B[j]?.lines ?? 0)
        if (col.lines + need > max) { newCol(i, 0); col = this.open! }
      }
      let left = x.lines
      if (!col.lines && (x.kind === 'gap')) { i++; col.from = i; col.to = i; continue }
      if (!col.lines && (x.kind === 's' || x.kind === 'chap') && this.cols.length > 1) { col.from = i; col.skip = 1; left-- } // sin aire sobrante arriba
      while (left > 0) {
        const room = max - col.lines
        if (!room) { newCol(i, x.lines - left); col = this.open!; continue }
        const n = Math.min(room, left)
        col.lines += n; left -= n; col.to = i + 1
      }
      i++
    }
  }

  /** Avanza hasta `ms` milisegundos. */
  step(ms: number) {
    const end = performance.now() + ms
    do this.measureChapter(); while (!this.done && performance.now() < end)
  }
  has(c: number) { return this.done || this.ch > c }

  colOf(c: number, v: number): number {
    // Un versículo que falta en esta versión lleva al anterior
    let id = c * 1000 + v
    while (v > 0 && !this.vblock.has(id)) { v--; id-- }
    const blk = v > 0 ? this.vblock.get(id)! : this.chStart[c] ?? 0
    const line = v > 0 ? this.vline.get(id)! : 1
    let lo = 0, hi = this.cols.length - 1
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1, k = this.cols[m]!
      if (k.from < blk || (k.from === blk && k.skip <= line)) lo = m; else hi = m - 1
    }
    return lo
  }
  pageOf(c: number, v: number) { return Math.floor(this.colOf(c, v) / this.lay.cols) }
  get pages() { return Math.ceil(this.cols.length / this.lay.cols) }

  /** Primer y último versículo visibles de una página. */
  range(page: number): { c1: number; v1: number; c2: number; v2: number } | null {
    const a = this.cols[page * this.lay.cols], z = this.cols[Math.min(this.cols.length, (page + 1) * this.lay.cols) - 1]
    if (!a || !z) return null
    let first: { c: number; v: number } | null = null, last: { c: number; v: number } | null = null
    // Última línea visible del bloque final, que puede seguir en la página siguiente
    let used = 0
    for (let i = z.from; i < z.to - 1; i++) used += this.blocks[i]!.lines - (i === z.from ? z.skip : 0)
    const cut = (z.to - 1 === z.from ? z.skip : 0) + z.lines - used
    for (let i = a.from; i < z.to; i++) {
      const x = this.blocks[i]!
      for (const p of x.parts) {
        if (!p.first) { if (i !== z.to - 1) last = { c: x.c, v: p.v }; continue }
        const line = this.vline.get(x.c * 1000 + p.v)!
        if (i === a.from && line < a.skip) continue // empezó en la página anterior
        if (i === z.to - 1 && line >= cut) break
        first ??= { c: x.c, v: p.v }
        last = { c: x.c, v: p.v }
      }
    }
    if (!last) { const x = this.blocks[a.from]!; const v = x.parts.at(-1)?.v ?? 1; return { c1: x.c, v1: v, c2: x.c, v2: v } }
    first ??= last
    return { c1: first.c, v1: first.v, c2: last.c, v2: last.v }
  }
}
