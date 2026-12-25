// Convierte un capítulo en bloques (párrafos, versos, títulos) y los bloques en HTML.
// Toda la altura se mide en líneas de una misma rejilla, como en una Biblia impresa:
// así repartir el texto en páginas es sumar líneas, sin cortar ninguna.
import { bookName, findRefs, slug, span } from '../../shared/refs'
import { refPath } from '../lib/router'
import type { Highlight } from '../lib/marks'
import { prefs, uiLang, version, type Ver } from '../lib/prefs'
import type { BookData } from './data'

// Marcas de formato: deben coincidir con scripts/usfm.mjs
const PARA = '\uE000', Q1 = '\uE001', Q2 = '\uE002', ADD = '\uE003', ADD_END = '\uE004', WJ = '\uE005', WJ_END = '\uE006', NOTE = '\uE007', GAP = '\uE008'
const BREAK = /([\uE000-\uE002\uE008])/
const INLINE = /([\uE003-\uE007])/
export const plain = (s: string) => s.replace(/[\uE000-\uE008]/g, '')

type Kind = 'title' | 'chap' | 's' | 'r' | 'd' | 'p' | 'pi' | 'q1' | 'q2' | 'gap'
interface Run { s: number; t: string; add: boolean; wj: boolean; note?: number }
interface Part { v: number; n: string; first: boolean; s: number; runs: Run[] }
export interface Block { c: number; kind: Kind; text?: string; parts: Part[]; lines: number }

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export function chapterBlocks(d: BookData, ver: Ver, b: number, c: number, withTitle: boolean): Block[] {
  const perVerse = prefs.lines === 'verse' || (prefs.lines === 'auto' && !!version(ver).lines)
  const out: Block[] = []
  const block = (kind: Kind, text?: string): Block => { const x = { c, kind, text, parts: [], lines: 0 }; out.push(x); return x }
  if (withTitle && c === 1) block('title', bookName(b, uiLang(ver)))
  if (d.c.length > 1) block('chap', String(c))
  const heads = d.h[c - 1] ?? [], joined = d.j?.[c - 1] || {}
  let cur: Block | null = null, hi = 0
  d.c[c - 1]!.forEach((raw, i) => {
    const v = i + 1
    while (hi < heads.length && heads[hi]![0] <= v) {
      const [, k, text] = heads[hi++]!
      block(k === 'd' ? 'd' : k === 'r' ? 'r' : 's', text)
      cur = null
    }
    if (!plain(raw)) return // versículo ausente en esta versión
    let last = v
    while (joined[last + 1] === v) last++
    const n = last > v ? `${v}–${last}` : String(v)
    let first = true, at = 0, note = 0, add = false, wj = false
    if (perVerse) cur = null
    for (const piece of raw.split(BREAK)) {
      if (!piece) continue
      if (piece === GAP) { if (!perVerse && cur && cur.kind[0] === 'q') { block('gap'); cur = null } continue }
      if (piece === PARA || piece === Q1 || piece === Q2) {
        if (perVerse) { if (!first && piece !== PARA) cur = block(piece === Q1 ? 'q1' : 'q2'); continue }
        const prev = out.at(-1)
        if (piece === PARA) { if (prev?.kind === 'gap') out.pop(); cur = block(out.at(-1)?.kind === 'p' || out.at(-1)?.kind === 'pi' ? 'pi' : 'p') }
        else cur = block(piece === Q1 ? 'q1' : 'q2')
        continue
      }
      cur ??= block('p')
      const part: Part = { v, n, first, s: at, runs: [] }
      for (const x of piece.split(INLINE)) {
        if (!x) continue
        if (x === ADD) add = true; else if (x === ADD_END) add = false
        else if (x === WJ) wj = true; else if (x === WJ_END) wj = false
        else if (x === NOTE) part.runs.push({ s: at, t: '', add, wj, note: note++ })
        else { part.runs.push({ s: at, t: x, add, wj }); at += x.length }
      }
      cur.parts.push(part)
      first = false
    }
  })
  // un hueco sin verso detrás no aporta nada
  return out.filter((x, i) => x.kind !== 'gap' || (out[i + 1]?.kind[0] === 'q')).filter((x) => x.text !== undefined || x.parts.length || x.kind === 'gap')
}

export interface Decor {
  hl: Map<number, Highlight[]>
  notes: Set<number>
  links: Set<number>
  talk: Map<number, number> // versículo -> aportes de la comunidad
  sel?: { v1: number; v2: number; s?: number; e?: number }
  speak?: number
}
/** Texto con sus citas convertidas en enlaces con vista previa. */
function citedHtml(text: string) {
  let html = '', at = 0
  for (const f of findRefs(text)) {
    html += esc(text.slice(at, f.start)) + `<a class="ref" href="${refPath(f.ref)}" data-ref="${span(f.ref).join('-')}">${esc(text.slice(f.start, f.end))}</a>`
    at = f.end
  }
  return html + esc(text.slice(at))
}
const VERSE = { es: 'versículo', en: 'verse' }

function runHtml(r: Run, v: number, ver: Ver, d: Decor): string {
  if (r.note !== undefined) return `<a class="fn" role="button" tabindex="0" data-fn="${v}.${r.note}" aria-label="${prefs.lang === 'es' ? 'Nota al pie' : 'Footnote'}"></a>`
  const end = r.s + r.t.length
  const hs = (d.hl.get(v) ?? []).filter((h) => h.s === undefined || (h.ver === ver && h.s < end && h.e! > r.s))
  let html = ''
  if (!hs.length) html = esc(r.t)
  else {
    const cuts = new Set([r.s, end])
    for (const h of hs) if (h.s !== undefined) { cuts.add(Math.max(h.s, r.s)); cuts.add(Math.min(h.e!, end)) }
    const xs = [...cuts].sort((a, z) => a - z)
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i]!, z = xs[i + 1]!
      const h = hs.find((x) => x.s !== undefined && x.s <= a && x.e! >= z) ?? hs.find((x) => x.s === undefined)
      const t = esc(r.t.slice(a - r.s, z - r.s))
      html += h ? `<mark class="c${h.c}">${t}</mark>` : t
    }
  }
  if (r.add) html = `<i>${html}</i>`
  if (r.wj) html = `<span class="wj">${html}</span>`
  return html
}

export function blockHtml(x: Block, b: number, ver: Ver, d: Decor): string {
  if (x.kind === 'gap') return '<div class="b gap"></div>'
  if (x.kind === 'title') return `<h2 class="b title">${esc(x.text!)}</h2>`
  if (x.kind === 'chap') {
    const w = uiLang(ver) === 'es' ? (b === 19 ? 'Salmo' : 'Capítulo') : b === 19 ? 'Psalm' : 'Chapter'
    return `<h3 class="b chap" data-c="${x.c}">${w} ${x.text}</h3>`
  }
  if (x.kind === 'r') return `<p class="b r">${citedHtml(x.text!)}</p>`
  if (x.text !== undefined) return `<p class="b ${x.kind}">${esc(x.text)}</p>`
  let html = `<p class="b ${x.kind}">`
  const base = `/biblia/${slug(b, prefs.lang)}/${x.c}/`
  for (const p of x.parts) {
    const sel = d.sel && p.v >= d.sel.v1 && p.v <= d.sel.v2 && d.sel.s === undefined
    if (p !== x.parts[0]) html += ' ' // fuera del versículo, para no alterar las posiciones del texto
    html += `<span class="v${sel ? ' sel' : ''}${d.speak === p.v ? ' speak' : ''}" data-v="${p.v}" data-c="${x.c}" data-s="${p.s}">`
    if (p.first) {
      const n = d.talk.get(p.v)
      html += `<a class="n${n ? ' talk' : ''}${d.notes.has(p.v) ? ' noted' : ''}${d.links.has(p.v) ? ' linked' : ''}" href="${base}${p.v}" data-n="${p.n}" aria-label="${VERSE[prefs.lang]} ${p.n}"></a>`
    }
    for (const r of p.runs) html += runHtml(r, p.v, ver, d)
    html += '</span>'
  }
  return html + '</p>'
}
export const noDecor: Decor = { hl: new Map(), notes: new Set(), links: new Set(), talk: new Map() }
