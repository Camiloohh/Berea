// Piezas que comparten las páginas de estudio.
import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { bookName, fromSpan, label, unvid } from '../../shared/refs'
import { setDialog } from '../bible/state'
import { VerseText } from '../bible/Tip'
import { t } from '../lib/i18n'
import { setSaving, type Piece } from '../lib/notebooks'
import { prefs, verShort, version } from '../lib/prefs'
import { RefLink } from '../lib/rich'
import { Icon } from '../lib/ui'

export const refLabel = (a: number, z: number) => label(fromSpan(a, z), prefs.lang)
export const Version = () => <button class="btn sm" aria-label={`${t('version')}: ${verShort(version(prefs.ver), prefs.lang)}`} onClick={() => setDialog('ver')}><Icon n="book" size={20} />{verShort(version(prefs.ver), prefs.lang)}</button>
export const SaveBtn = (p: { pieces: () => Piece[] }) => <button class="btn sm" aria-label={t('nb_save')} onClick={() => setSaving(p.pieces())}><Icon n="notebook" size={20} />{t('nb_one')}</button>
export const Cite = (p: { a: number; z: number }) => <RefLink r={fromSpan(p.a, p.z)}>{refLabel(p.a, p.z)}</RefLink>
/** Versículos seguidos, juntos en una sola cita. */
function runs(vs: number[]): [number, number][] { const out: [number, number][] = []; for (const v of vs) { const l = out.at(-1); if (l && v === l[1] + 1) l[1] = v; else out.push([v, v]) } return out }
/** Dónde se nombra algo: si son muchos versículos, por libros. */
export function VerseList(p: { vs: number[] }) {
  const books = createMemo(() => { const m = new Map<number, number[]>(); for (const v of p.vs) { const b = unvid(v).b; m.set(b, [...(m.get(b) ?? []), v]) } return [...m] })
  return (
    <Show when={p.vs.length > 24} fallback={<p class="mp-v"><For each={runs(p.vs)}>{([a, z]) => <Cite a={a} z={z} />}</For></p>}>
      <div class="mp-b"><For each={books()}>{([b, vs]) => { const [open, setOpen] = createSignal(false); return (
        <details onToggle={(e) => setOpen(e.currentTarget.open)}><summary>{bookName(b, prefs.lang)}<small>{vs.length}</small></summary><Show when={open()}><p class="mp-v"><For each={runs(vs)}>{([a, z]) => <Cite a={a} z={z} />}</For></p></Show></details>
      ) }}</For></div>
    </Show>
  )
}
const count = (a: number, z: number, max: number) => Math.min(max, z - a < 200 ? z - a + 1 : 4)
/** Alto aproximado de unas citas por columnas, igual que `.wait`; en el celular van una debajo de otra. */
export function room(cols: [number, number][][], max: number) {
  const small = matchMedia('(max-width: 760px)').matches, hs = cols.map((c) => c.reduce((s, [a, z]) => s + 42 + count(a, z, max) * 17 * (small ? 7.2 : 4.8), 0))
  return small ? hs.reduce((s, h) => s + h, 0) : Math.max(...hs)
}
/** Una cita con su texto. Mientras llega se le guarda sitio según sus versículos, para que lo de abajo no salte. */
export function Quote(p: { a: number; z: number; max?: number; children?: JSX.Element }) {
  const [ready, setReady] = createSignal(false), max = () => p.max ?? 99
  return <div class="gsp-t"><Cite a={p.a} z={p.z} />{p.children}<p classList={{ wait: !ready() }} style={{ '--n': count(p.a, p.z, max()) }}><VerseText a={p.a} z={p.z} max={max()} onReady={() => setReady(true)} /></p></div>
}
/** En una fila de botones que se desplaza, deja a la vista el elegido. */
export function centered(el: HTMLElement, on: () => unknown) {
  createEffect(() => { on(); requestAnimationFrame(() => { const x = el.querySelector<HTMLElement>('[aria-pressed=true]'); if (x) el.scrollLeft = x.offsetLeft - el.offsetLeft - (el.clientWidth - x.offsetWidth) / 2 }) })
}
/** Espera a que falte poco para verse: una página con cien citas no las pide todas de golpe. */
export function Near(p: { h: number; children: JSX.Element }) {
  const [on, setOn] = createSignal(false)
  let el!: HTMLDivElement
  onMount(() => {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setOn(true); io.disconnect() } }, { rootMargin: '500px' })
    io.observe(el); onCleanup(() => io.disconnect())
  })
  return <div ref={el} style={on() ? undefined : { 'min-height': `${p.h}px` }}><Show when={on()}>{p.children}</Show></div>
}
