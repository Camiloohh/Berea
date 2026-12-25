// Rotulador: se arrastra sobre las palabras y quedan marcadas, como en una Biblia de papel.
// Las posiciones se guardan sobre el texto del versículo, así que no dependen de cómo se repartan las páginas.
import { createEffect, createSignal, onCleanup, onMount } from 'solid-js'
import { vid } from '../../shared/refs'
import { list, paint, erase, type Highlight } from '../lib/marks'
import { CJK } from '../../shared/fold'
import { prefs } from '../lib/prefs'
import { plain } from './blocks'
import { loadBook } from './data'
import { setSel } from './state'

export const [pen, setPenRaw] = createSignal<'pen' | 'erase' | null>(null)
export function setPen(x: 'pen' | 'erase' | null) {
  if (x) { getSelection()?.removeAllRanges(); setSel(null) }
  setPenRaw(x)
}

/** Hay un trazo en curso. */
export let drawing = false

export interface Pos { c: number; v: number; o: number } // o = posición dentro del texto del versículo
export interface Piece { c: number; v: number; s: number; e: number; len: number }
const order = (a: Pos, z: Pos) => a.c - z.c || a.v - z.v || a.o - z.o

/** Posición lógica de un punto del documento que cae dentro de un versículo. */
export function posIn(el: HTMLElement, node: Node, offset: number): Pos {
  const r = document.createRange()
  r.selectNodeContents(el)
  r.setEnd(node, offset)
  return { c: +el.dataset.c!, v: +el.dataset.v!, o: +el.dataset.s! + r.toString().length }
}
/** Los trozos de cada versículo entre dos posiciones. */
export async function pieces(b: number, a: Pos, z: Pos): Promise<Piece[]> {
  if (order(a, z) > 0) [a, z] = [z, a]
  const d = await loadBook(prefs.ver, b), out: Piece[] = []
  for (let c = a.c; c <= z.c; c++) {
    const vs = d.c[c - 1] ?? []
    for (let v = c === a.c ? a.v : 1; v <= (c === z.c ? z.v : vs.length); v++) {
      const len = plain(vs[v - 1] ?? '').length
      const s = c === a.c && v === a.v ? a.o : 0, e = c === z.c && v === z.v ? Math.min(z.o, len) : len
      if (e > s) out.push({ c, v, s, e, len })
    }
  }
  return out
}
/** Un versículo cubierto entero se marca como tal y se ve en todas las versiones. */
export const toParts = (b: number, ps: Piece[]) => ps.map((p) => (p.s === 0 && p.e >= p.len ? { v: vid(b, p.c, p.v), len: p.len } : { v: vid(b, p.c, p.v), s: p.s, e: p.e, len: p.len }))

const word = (ch: string | undefined) => !!ch && /[\p{L}\p{N}\p{M}’']/u.test(ch)
/** Dos letras seguidas de la misma palabra. En chino no hay espacios: cada carácter va por su cuenta. */
const joined = (a: string | undefined, z: string | undefined) => word(a) && word(z) && !CJK.test(a!) && !CJK.test(z!)
interface Hit { el: HTMLElement; node: Text; o: number }
function hit(root: HTMLElement, x: number, y: number): Hit | null {
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null }
  let node: Node | undefined, o = 0
  if (d.caretPositionFromPoint) { const p = d.caretPositionFromPoint(x, y); node = p?.offsetNode; o = p?.offset ?? 0 }
  else { const r = d.caretRangeFromPoint?.(x, y); node = r?.startContainer; o = r?.startOffset ?? 0 }
  const el = node instanceof Text ? node.parentElement?.closest<HTMLElement>('.v') : null
  return el && root.contains(el) ? { el, node: node as Text, o } : null
}
/** Ajusta los extremos a palabras completas. Devuelve null si no abarca ninguna. */
function snap(a: Hit, z: Hit): [Hit, Hit] | null {
  // Se compara por texto y no por documento: la página puede haberse repintado a mitad del trazo
  if (order(posIn(a.el, a.node, a.o), posIn(z.el, z.node, z.o)) > 0) [a, z] = [z, a]
  const s = a.node.data, e = z.node.data
  let i = a.o, j = z.o
  if (word(s[i])) while (joined(s[i - 1], s[i])) i--; else while (i < s.length && !word(s[i])) i++
  if (word(e[j - 1])) while (joined(e[j - 1], e[j])) j++; else while (j > 0 && !word(e[j - 1])) j--
  if (a.node === z.node && j <= i) return null
  return [{ ...a, o: i }, { ...z, o: j }]
}
const live = () => (typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight === 'function' ? CSS.highlights : null)
function preview(range: Range | null) {
  const h = live()
  if (!h) { const s = getSelection()!; s.removeAllRanges(); if (range) s.addRange(range); return }
  for (let i = 0; i <= 5; i++) h.delete(`pen${i}`)
  if (range) h.set(`pen${pen() === 'erase' ? 0 : prefs.ink}`, new Highlight(range))
}
const COLOR = ['#e8e2df', '#f2c400', '#6fbf4a', '#4aa3e8', '#ee7fae', '#f59a3c']
const cursor = () => {
  const c = pen() === 'erase' ? COLOR[0]! : COLOR[prefs.ink]!
  const d = pen() === 'erase' ? 'M9 20 4 15l9-9 7 7-7 7z' : 'M3 21v-5L15 4l5 5L8 21z'
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="${d}" fill="${c}" stroke="#1f1a1a" stroke-width="1.6" stroke-linejoin="round"/></svg>`)}") 3 21, text`
}

export function usePen(root: () => HTMLElement, book: boolean) {
  onMount(() => {
    const el = root()
    let id = -1, x0 = 0, y0 = 0, from: Hit | null = null, to: Hit | null = null, num: HTMLElement | null = null
    const b = () => +(el.closest('[data-b]') as HTMLElement).dataset.b!
    const inText = (t: EventTarget | null) => { const x = t as Element; return !!x.closest?.('.txt') && !x.closest('a.fn, a.ref, button') }
    const show = () => {
      if (from && !from.el.isConnected) from = hit(el, x0, y0) ?? from
      const x = from && to && snap(from, to)
      if (!x) { preview(null); return null }
      const r = document.createRange()
      r.setStart(x[0].node, x[0].o); r.setEnd(x[1].node, x[1].o)
      preview(r)
      return x
    }
    const apply = async (x: [Hit, Hit]) => {
      const mode = pen(), a = posIn(x[0].el, x[0].node, x[0].o), z = posIn(x[1].el, x[1].node, x[1].o)
      const ps = await pieces(b(), a, z)
      preview(null)
      paint(toParts(b(), ps), mode === 'erase' ? 0 : prefs.ink, prefs.ver)
    }
    const tap = (h: Hit | null) => {
      if (num) { // tocar el número marca el versículo entero
        const v = num.closest<HTMLElement>('.v')!
        paint([{ v: vid(b(), +v.dataset.c!, +v.dataset.v!) }], pen() === 'erase' ? 0 : prefs.ink, prefs.ver)
        return
      }
      if (!h) return
      if (pen() === 'erase') {
        const p = posIn(h.el, h.node, h.o), v = vid(b(), p.c, p.v)
        erase(list<Highlight>('hl').filter(([, x]) => x.v === v && (x.s === undefined || (x.ver === prefs.ver && x.s <= p.o && x.e! >= p.o))).map(([k]) => k))
        return
      }
      const s = h.node.data; let i = h.o, j = h.o
      if (CJK.test(s[i] ?? '')) {
        const w = 'Segmenter' in Intl ? new Intl.Segmenter('zh', { granularity: 'word' }).segment(s).containing(i) : null
        i = w?.index ?? i; j = i + (w?.segment.length ?? 1)
      } else {
        while (word(s[i - 1])) i--
        while (word(s[j])) j++
      }
      if (j > i) void apply([{ ...h, o: i }, { ...h, o: j }])
    }
    const down = (e: PointerEvent) => {
      if (!pen() || e.button || id >= 0 || !e.isPrimary || !inText(e.target)) return
      if (book) { const r = el.getBoundingClientRect(); if (Math.abs(e.clientX - r.left - r.width / 2) > r.width * 0.45) return } // el borde pasa la página
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; drawing = false
      num = (e.target as Element).closest<HTMLElement>('a.n')
      from = to = hit(el, x0, y0)
      if (e.pointerType === 'mouse') el.setPointerCapture(id)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      if (!drawing) {
        const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0)
        if (Math.max(dx, dy) < (e.pointerType === 'mouse' ? 4 : 8)) return
        if (e.pointerType !== 'mouse' && !book && dy > dx) { id = -1; return } // baja la página, no subraya
        drawing = true
        el.setPointerCapture(id)
      }
      const h = hit(el, e.clientX, e.clientY)
      if (h) { from ??= h; to = h }
      show()
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const was = drawing
      id = -1; drawing = false
      if (e.type === 'pointercancel') { preview(null); return }
      if (!was) { tap(from); return }
      const x = show()
      if (x) void apply(x)
    }
    // Con el rotulador en la mano no se abre la selección ni el menú del navegador
    const block = (e: Event) => { if (pen() && inText(e.target)) e.preventDefault() }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
    el.addEventListener('mousedown', block); el.addEventListener('contextmenu', block); el.addEventListener('dragstart', block)
    // Mientras se traza, el dedo no desplaza la página. Solo se escucha con el rotulador activo, para no frenar la lectura
    const hold = (e: TouchEvent) => { if (drawing && e.cancelable) e.preventDefault() }
    createEffect(() => { el.removeEventListener('touchmove', hold); if (pen()) el.addEventListener('touchmove', hold, { passive: false }) })
    createEffect(() => { el.classList.toggle('penning', !!pen()); if (pen()) el.style.setProperty('--cur', cursor()) })
    onCleanup(() => { preview(null); setPenRaw(null); drawing = false })
  })
}
