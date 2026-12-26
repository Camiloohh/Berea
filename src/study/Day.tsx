// Las lecturas de un día de plan, con su casilla. Se usan en el inicio, en la página del plan y en el grupo.
import { For, Show } from 'solid-js'
import { readingLabel } from '../../shared/plans'
import { fromSpan, unvid } from '../../shared/refs'
import { t, tn } from '../lib/i18n'
import { full, mask, mine, setMask, toggle, type Active } from '../lib/plans'
import { prefs } from '../lib/prefs'
import { refPath } from '../lib/router'
import { Icon } from '../lib/ui'

/** Un rango de capítulos se abre por el primero. */
const open = (a: number, z: number) => { const s = unvid(a); return refPath(s.v ? fromSpan(a, z) : { b: s.b, c: s.c, v1: 0, v2: 0 }) }
export const Readings = (p: { plan: Active; day: number }) => (
  <ul class="plain pl-r"><For each={p.plan.days[p.day]}>{(r, k) => {
    const on = () => !!(mask(p.plan.id, p.day) & (1 << k())), name = () => readingLabel(r, prefs.lang)
    return <li classList={{ on: on() }}><button role="checkbox" aria-checked={on()} aria-label={t('pl_read_x', { x: name() })} onClick={() => toggle(p.plan.id, p.day, k())}><Icon n="check" size={18} /></button><a href={open(...r)}>{name()}</a></li>
  }}</For></ul>
)
export const Bar = (p: { n: number; of: number; label: string }) => <div class="pl-bar" role="progressbar" aria-valuemin="0" aria-valuemax={p.of} aria-valuenow={p.n} aria-label={p.label}><i style={{ width: `${(p.n / p.of) * 100}%` }} /></div>
export const state = (a: Active) => (a.next >= a.days.length ? t('pl_finished') : a.late > 0 ? tn(a.late, 'pl_late1', 'pl_late') : a.late < 0 && a.done === 0 ? tn(-a.late, 'pl_soon1', 'pl_soon') : t('pl_ok'))

/** En el inicio, la lectura que sigue de cada plan en marcha. */
export default function Today() {
  const going = () => mine().filter((a) => a.next < a.days.length)
  return <For each={going().map((a) => a.id)}>{(id) => {
    const a = () => going().find((x) => x.id === id)
    return <Show when={a()}>{(x) => <section class="card pl-t" aria-label={x().name}>
      <header><h2><a href={`/planes/${id}`}>{x().name}</a></h2><small class="dim">{t('pl_day_of', { n: x().next + 1, x: x().days.length })}</small></header>
      <Readings plan={x()} day={x().next} />
    </section>}</Show>
  }}</For>
}
/** Marca el día entero, o lo desmarca. */
export const toggleDay = (a: Active, i: number) => setMask(a.id, i, mask(a.id, i) === full(a.days[i]!) ? 0 : full(a.days[i]!))
