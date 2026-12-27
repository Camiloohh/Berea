// Mapas de la Biblia: buscar un lugar, ver dónde se nombra y seguir los recorridos más conocidos.
import { createEffect, createMemo, createResource, createSignal, For, on, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { JOURNEYS, type Journey } from '../../shared/journeys'
import { bookName, norm, unvid } from '../../shared/refs'
import { PAUL, tripAt, tripPath, TRIPS } from '../../shared/trips'
import { branded, head, headOf } from '../lib/head'
import { t, type Key } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { go, path, url } from '../lib/router'
import { Icon, Loading } from '../lib/ui'
import { Cite, VerseList } from './bits'
import { chart, type Chart } from './chart'
import { merc, shape, spotName, spots, verseIndex, type Shape, type Spot } from './geo'

const KIND: Key[] = ['mp_k0', 'mp_k1', 'mp_k2', 'mp_k3', 'mp_k4'], SURE: Key[] = ['mp_s0', 'mp_s1', 'mp_s2']
const placeHref = (s: Spot) => `/mapas?lugar=${s.id}`
const alts = (s: Spot) => (s.alt?.[prefs.lang] ? s.alt[prefs.lang] : '')
const still = () => prefs.motion === 'none' || (prefs.motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches)
const journey = (id: string) => JOURNEYS.find((j) => j.id === id)!
const here = () => tripAt(path().split('/')[2] ?? '')
/** Capítulos que abarca: «Hechos 13-14». */
const chapters = (j: Journey) => { const cs = j.stops.flatMap((s) => s.refs.map(([a]) => unvid(a))), n = cs.map((r) => r.c), [a, z] = [Math.min(...n), Math.max(...n)]; return `${bookName(cs[0]!.b, prefs.lang)} ${a}${z > a ? `-${z}` : ''}` }
const Back = (p: { children: JSX.Element }) => <header class="mp-h"><a class="icon" href="/mapas" aria-label={t('mp_all')} title={t('mp_all')}><Icon n="left" /></a><h1>{p.children}</h1></header>
function Verses(p: { s: Spot }) {
  const [all] = createResource(verseIndex)
  return <Show when={all()} fallback={<Show when={all.loading} fallback={<p class="dim">{t('offline')}</p>}><Loading /></Show>}><VerseList vs={all()!.get(p.s.id) ?? []} /></Show>
}
function Place(p: { s: Spot; all: Spot[] }) {
  // Otros lugares en el mismo sitio: en el mapa se tapan entre sí
  const twins = () => p.all.filter((x) => x !== p.s && Math.abs(x.x - p.s.x) < 1e-6 && Math.abs(x.y - p.s.y) < 1e-6)
  const trips = () => JOURNEYS.filter((j) => j.stops.some((x) => x.place === p.s.id))
  return (
    <section class="mp-i">
      <Back>{spotName(p.s)}</Back>
      <Show when={alts(p.s)}><p>{t('mp_also', { x: alts(p.s) })}</p></Show>
      <p class="dim">{t(KIND[p.s.kind]!)}. {t(p.s.kind === 1 ? 'mp_area' : SURE[p.s.sure]!)}</p>
      <Show when={trips().length}><h3 class="sub">{t('mp_trips')}</h3><div class="chips"><For each={trips()}>{(j) => <a href={`${tripPath(j.id)}?parada=${j.stops.findIndex((x) => x.place === p.s.id) + 1}`}><Icon n="route" size={17} />{j[prefs.lang]}</a>}</For></div></Show>
      <Show when={twins().length}><h3 class="sub">{t('mp_twins')}</h3><div class="chips"><For each={twins()}>{(x) => <a href={placeHref(x)}>{spotName(x)}</a>}</For></div></Show>
      <h3 class="sub">{t(p.s.n === 1 ? 'mp_verse' : 'mp_verses', { n: p.s.n })}</h3>
      <Verses s={p.s} />
    </section>
  )
}
function Trip(p: { j: Journey; at: number; name: (id: string) => string; go: (i: number) => void }) {
  let ol!: HTMLOListElement
  // La parada actual queda a la vista en la lista, sin taparse con el mapa (scroll-margin en styles.css)
  createEffect(on(() => p.at, (i) => ol.children[i]?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }), { defer: true }))
  return (
    <section class="mp-i">
      <Back>{p.j[prefs.lang]}</Back>
      <p>{TRIPS[p.j.id]!.intro[prefs.lang]}</p>
      <Show when={p.j.note}><p class="dim">{p.j.note![prefs.lang]}</p></Show>
      <ol class="plain mp-o" ref={ol}><For each={p.j.stops}>{(s, i) => (
        <li classList={{ on: p.at === i() }}><button aria-current={p.at === i() ? 'step' : undefined} onClick={() => p.go(i())}><i>{i() + 1}</i><span><b>{p.name(s.place)}</b>{s[prefs.lang]}</span></button><p class="mp-v"><For each={s.refs}>{([a, z]) => <Cite a={a} z={z} />}</For></p></li>
      )}</For></ol>
      <Show when={PAUL.of.includes(p.j.id)}><h3 class="sub">{PAUL[prefs.lang]}</h3><div class="chips"><a href={tripPath(PAUL.id)}><Icon n="map" size={17} />{t('mp_all4')}</a><For each={PAUL.of.filter((id) => id !== p.j.id)}>{(id) => <a href={tripPath(id)}><Icon n="route" size={17} />{journey(id)[prefs.lang]}</a>}</For></div></Show>
    </section>
  )
}
const Paul = () => (
  <section class="mp-i">
    <Back>{PAUL[prefs.lang]}</Back>
    <p>{TRIPS[PAUL.id]!.intro[prefs.lang]}</p>
    <nav class="mp-l" aria-label={PAUL[prefs.lang]}><For each={PAUL.of}>{(id) => <a href={tripPath(id)}><Icon n="route" size={20} /><span>{journey(id)[prefs.lang]}<small class="tr-o">{chapters(journey(id))}</small></span></a>}</For></nav>
  </section>
)

function Board(p: { shape: Shape; all: Spot[] }) {
  const by = new Map(p.all.map((s) => [s.id, s])), q = (k: string) => url().searchParams.get(k)
  const [find, setFind] = createSignal('')
  const spot = createMemo(() => by.get(q('lugar') ?? '') ?? null), trip = createMemo(() => (spot() ? null : JOURNEYS.find((j) => j.id === here()) ?? null)), paul = createMemo(() => here() === PAUL.id)
  const at = createMemo(() => Math.min(Math.max(1, Math.floor(Number(q('parada'))) || 1), trip()?.stops.length ?? 1) - 1)
  const point = (x: Journey['stops'][number]) => { const s = by.get(x.place)!; return x.at ? merc(...x.at) : ([s.x, s.y] as [number, number]) }
  const found = createMemo(() => {
    const s = norm(find()).trim(); if (s.length < 2) return []
    const score = (x: Spot) => { const names = [x.es, x.en, x.alt?.es, x.alt?.en].filter(Boolean).map((n) => norm(n!)); return names.some((n) => n.startsWith(s)) ? 2 : names.some((n) => n.includes(s)) ? 1 : 0 }
    return p.all.map((x) => [x, score(x)] as const).filter(([, n]) => n).sort((a, z) => z[1] - a[1] || z[0].n - a[0].n).slice(0, 40).map(([x]) => x)
  })
  const [full, setFull] = createSignal(false)
  let cv!: HTMLCanvasElement, map!: Chart
  const step = (i: number) => go(`${tripPath(trip()!.id)}?parada=${i + 1}`, true)
  onMount(() => {
    map = chart(cv, { shape: p.shape, spots: p.all, name: spotName, still, pick: (s, stop) => {
      if (stop !== undefined && trip()) step(stop)
      else if (s) { setFind(''); go(placeHref(s), !!spot()) }
      else if (spot()) go('/mapas', true)
    } })
    onCleanup(() => map.destroy())
    createEffect(on([trip, paul], ([j, all]) => {
      const js = all ? PAUL.of.map(journey) : j ? [j] : []
      if (!js.length) return map.track(null)
      const legs = js.flatMap(({ stops }) => { const pts = stops.map(point); return stops.slice(1).map((s, i) => [pts[i]!, ...s.via.map((v) => merc(...v)), pts[i + 1]!]) })
      map.track({ marks: js.flatMap(({ stops }) => stops.map((s, i) => { const [x, y] = point(s); return { x, y, n: i + 1, spot: by.get(s.place)! } })), legs, at: all ? Infinity : at(), plain: all })
      const xs = legs.flat().map((v) => v[0]), ys = legs.flat().map((v) => v[1])
      map.fit([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)])
    }))
    createEffect(on([trip, at], ([j, i], was) => { if (!j) return; map.step(i); if (was && was[0] === j && was[1] !== i) { const [x, y] = point(j.stops[i]!); map.show({ x, y }) } }))
    createEffect(on(spot, (s) => { map.select(s); if (s) map.show(s, s.kind === 1 ? 6.4 : undefined) }))
    createEffect(on(() => prefs.lang, () => map.redraw(), { defer: true }))
  })
  createEffect(() => {
    const id = here()
    if (id) head(branded(TRIPS[id]!.title[prefs.lang]), tripPath(id), id === PAUL.id ? PAUL[prefs.lang] : journey(id)[prefs.lang])
    else if (spot()) head(`${spotName(spot()!)} | Berea`, '/mapas')
    else headOf('/mapas', t('mp'))
  })
  const Move = (x: { d: 1 | -1; k: Key; icon: string }) => <button class="icon" aria-label={t(x.k)} title={t(x.k)} disabled={!trip()?.stops[at() + x.d]} onClick={() => step(at() + x.d)}><Icon n={x.icon} /></button>
  const Zoom = (x: { f: number; k: Key; icon: string }) => <button class="icon" aria-label={t(x.k)} title={t(x.k)} onClick={() => map.zoom(x.f)}><Icon n={x.icon} /></button>
  return (
    <div class="mp" classList={{ full: full() }}>
      <div class="mp-p">
        <div class="find slim"><Icon n="search" /><input type="search" value={find()} placeholder={t('mp_ph')} aria-label={t('mp_ph')} onInput={(e) => setFind(e.currentTarget.value)} autocomplete="off" /></div>
        <Show when={find().trim().length > 1} fallback={
          <Show when={spot() ?? trip() ?? paul()} fallback={<nav class="mp-l" aria-label={t('mp_trips')}><For each={JOURNEYS}>{(j) => <><Show when={j.id === PAUL.of[0]}><a href={tripPath(PAUL.id)}><Icon n="map" size={20} />{PAUL[prefs.lang]}</a></Show><a href={tripPath(j.id)}><Icon n="route" size={20} />{j[prefs.lang]}</a></>}</For></nav>}>
            <Show when={spot()} keyed fallback={<Show when={trip()} keyed fallback={<Paul />}>{(j) => <Trip j={j} at={at()} name={(id) => spotName(by.get(id)!)} go={step} />}</Show>}>{(s) => <Place s={s} all={p.all} />}</Show>
          </Show>
        }>
          <nav class="mp-l mp-f" aria-label={t('search')}><For each={found()} fallback={<p class="dim">{t('no_results')}</p>}>{(s) => <a href={placeHref(s)} onClick={() => setFind('')}><span>{spotName(s)}<Show when={alts(s)}><small> {alts(s)}</small></Show></span><small>{s.n}</small></a>}</For></nav>
        </Show>
      </div>
      <div class="mp-m">
        <canvas ref={cv} tabindex="0" role="img" aria-label={t('mp_canvas')} />
        <Show when={!spot() && trip()} fallback={<Show when={full() && spot()}>{(s) => <button class="mp-n one" onClick={() => setFull(false)}><b>{spotName(s())}</b><Icon n="right" /></button>}</Show>}>{(j) => (
          <div class="mp-n"><Move d={-1} k="mp_prev" icon="left" /><p aria-live="polite"><b>{spotName(by.get(j().stops[at()]!.place)!)}</b><small>{t('mp_of', { a: at() + 1, b: j().stops.length })}</small></p><Move d={1} k="mp_next" icon="right" /></div>
        )}</Show>
        <div class="mp-z"><Zoom f={2} k="mp_in" icon="plus" /><Zoom f={.5} k="mp_out" icon="minus" /><button class="icon mp-f" aria-label={t(full() ? 'mp_small' : 'mp_full')} title={t(full() ? 'mp_small' : 'mp_full')} aria-pressed={full()} onClick={() => setFull(!full())}><Icon n={full() ? 'x' : 'expand'} /></button></div>
      </div>
    </div>
  )
}
export default function Maps() {
  // Las direcciones de antes (/mapas?ruta=…) siguen sirviendo; una que no existe lleva a la portada de los mapas
  createEffect(() => {
    const u = url(), old = u.searchParams.get('ruta'), n = u.searchParams.get('parada')
    if (old) go(TRIPS[old] ? tripPath(old) + (n ? `?parada=${encodeURIComponent(n)}` : '') : '/mapas', true)
    else if (u.pathname !== '/mapas' && !here()) go('/mapas', true)
  })
  const open = () => !!here() || !!url().searchParams.get('lugar')
  const [data, { refetch }] = createResource(() => Promise.all([shape(), spots()]))
  return (
    <main class="page wide mps">
      <header class="top"><div><Show when={open()} fallback={<h1>{t('mp_h')}</h1>}><p class="h1">{t('mp_h')}</p></Show><p class="dim">{t('mp_sub')}</p></div></header>
      <Show when={!data.error} fallback={<div class="empty"><p>{t('offline')}</p><button class="btn" onClick={() => void refetch()}>{t('retry')}</button></div>}>
        <Show when={data()} fallback={<div class="mp-w"><Loading /></div>}>{(d) => <Board shape={d()[0]} all={d()[1]} />}</Show>
      </Show>
      <footer class="sources"><p>{t('mp_src')}</p></footer>
    </main>
  )
}
