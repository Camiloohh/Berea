// Una casilla por página del libro. Se colorean las que tienen algo marcado o escrito.
import { createEffect, createMemo, createSignal, For, on, Show, untrack } from 'solid-js'
import { bookName, unvid } from '../../shared/refs'
import { t, tn, type Key } from '../lib/i18n'
import { list, marksRev, type Highlight, type MyLink, type Note } from '../lib/marks'
import { prefs } from '../lib/prefs'
import type { Engine } from './engine'
import { spot } from './state'
import { talkKey, talkList } from './talk'

interface Cell { colors: Set<number>; hl: number; note: number; link: number; talk: number }
const LINES: ['hl' | 'note' | 'link' | 'talk', Key, Key][] = [['hl', 'pg_hl1', 'pg_hl'], ['note', 'pg_note1', 'pg_note'], ['link', 'pg_link1', 'pg_link'], ['talk', 'tip_n1', 'tip_n']]

export const Pages = (p: { eng: () => Engine }) => <Show when={!!spot()}><Bar eng={p.eng} /></Show>
function Bar(p: { eng: () => Engine }) {
  let row!: HTMLDivElement
  const [over, setOver] = createSignal<number | null>(null)
  const [held, setHeld] = createSignal(false)
  const s = () => spot()!
  // Pasar la página no rehace las casillas: solo cambia cuál es la actual
  const shape = createMemo(() => { const x = spot(); return x ? [x.b, x.pages, x.done, prefs.ver, p.eng().lay?.key].join() : '' })
  const cells = createMemo(on([shape, marksRev, talkKey], () => {
    const out = new Map<number, Cell>(), x = spot()
    if (!x) return out
    const eng = p.eng()
    const at = (id: number) => {
      const n = unvid(id).b === x.b ? eng.pageAt(id) : -1
      if (n < 0) return null
      let c = out.get(n); if (!c) out.set(n, (c = { colors: new Set(), hl: 0, note: 0, link: 0, talk: 0 }))
      return c
    }
    for (const [, h] of list<Highlight>('hl')) if (h.s === undefined || h.ver === prefs.ver) { const c = at(h.v); if (c) { c.hl++; c.colors.add(h.c) } }
    for (const [, n] of list<Note>('note')) { const c = at(n.a); if (c) c.note++ }
    for (const [, l] of list<MyLink>('link')) for (const id of [l.a1, l.a2]) { const c = at(id); if (c) c.link++ }
    for (const [id, n] of talkList(x.b)) { const c = at(id); if (c) c.talk += n }
    return out
  }))
  const fill = (c: Cell) => {
    const xs = [...(c.note + c.link + c.talk ? ['var(--accent)'] : []), ...[...c.colors].slice(0, 3).map((n) => `var(--k${n})`)], w = 100 / xs.length
    return xs.length === 1 ? xs[0]! : `linear-gradient(${xs.map((x, i) => `${x} ${i * w}% ${(i + 1) * w}%`).join(',')})`
  }
  function mark() {
    const now = held() && over() !== null ? over()! & ~1 : spot()?.page ?? 0
    ;[...row.children].forEach((x, i) => { x.classList.toggle('past', i < now); x.classList.toggle('now', i === now || i === now + 1) })
  }
  createEffect(() => {
    const m = cells(), n = Number(shape().split(',')[1] ?? 0)
    let html = ''
    for (let i = 0; i < n; i++) { const c = m.get(i); html += c ? `<i class="has" style="--m:${fill(c)}"></i>` : '<i></i>' }
    row.innerHTML = html
    untrack(mark) // el otro efecto pudo correr antes que este
  })
  createEffect(mark)
  const pageOf = (e: PointerEvent) => { const r = row.getBoundingClientRect(); return Math.min(s().pages - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * s().pages))) }
  const jump = (n: number) => void p.eng().toPage(n)
  const info = createMemo(() => {
    const n = over(); if (n === null || !spot()) return null
    const r = p.eng().rangeOf(n), c = cells().get(n)
    return { n, x: ((n + 0.5) / s().pages) * 100, where: r ? (r.c1 === r.c2 ? `${r.c1}:${r.v1}–${r.v2}` : `${r.c1}:${r.v1} – ${r.c2}:${r.v2}`) : '', lines: c ? LINES.filter(([k]) => c[k]).map(([k, one, many]) => tn(c[k], one, many)) : [] }
  })
  return (
      <div class="scrub">
        <span class="scrub-b">{bookName(s().b, prefs.lang)}</span>
        <div class="cells" style={{ '--n': s().pages }} role="slider" tabindex="0" aria-label={`${t('page')}, ${bookName(s().b, prefs.lang)}`} aria-valuemin={1} aria-valuemax={s().pages} aria-valuenow={s().page + 1} aria-valuetext={`${t('page')} ${s().page + 1} ${t('of')} ${s().pages}`}
          onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); setOver(pageOf(e)) }}
          onPointerMove={(e) => { if (held() || e.pointerType === 'mouse') setOver(pageOf(e)) }}
          onPointerUp={(e) => { if (!held()) return; setHeld(false); jump(pageOf(e)); if (e.pointerType !== 'mouse') setOver(null) }}
          onPointerCancel={() => { setHeld(false); setOver(null) }} onPointerLeave={() => { if (!held()) setOver(null) }}
          onKeyDown={(e) => { if (e.key === 'Home') jump(0); else if (e.key === 'End') jump(s().pages - 1); else return; e.preventDefault() }}>
          <div class="cells-r" ref={row} classList={{ tight: s().pages > 110 }} />
          <Show when={info()}>{(x) => (
            <div class="cell-tip" style={{ left: `${x().x}%` }} aria-hidden="true"><b>{t('page')} {x().n + 1}</b><span>{x().where}</span><For each={x().lines}>{(l) => <small>{l}</small>}</For></div>
          )}</Show>
        </div>
        <span class="num">{s().page + 1}–{Math.min(s().pages, s().page + 2)} {t('of')} {s().done ? s().pages : '…'}</span>
      </div>
  )
}
