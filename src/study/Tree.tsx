// Árbol de la Vida: el árbol genealógico de la Biblia, de Adán a Jesús. El lienzo está en canopy.ts y su forma, en crown.ts.
import { createEffect, createMemo, createResource, createSignal, For, on, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { line, type Kin, type Person } from '../../shared/kin'
import { ABOUT, HOUSES, KIN, PROMISES, TWO } from '../../shared/people'
import { norm } from '../../shared/refs'
import { head, headOf } from '../lib/head'
import { t, type Key } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { Cited } from '../lib/rich'
import { go, url } from '../lib/router'
import { Icon, Loading, Segmented } from '../lib/ui'
import { Cite, VerseList } from './bits'
import { also, called, kin, verseLists } from './kin'
import { tree, type Tree as Canvas } from './canopy'

type Way = 'mt' | 'lc'
const href = (p: Person) => `/arbol?persona=${p.id}`
const still = () => prefs.motion === 'none' || (prefs.motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches)
const Who = (p: { p: Person }) => <a href={href(p.p)}>{called(p.p)}</a>
const Chips = (p: { of: Person[] }) => <div class="chips"><For each={p.of}>{(x) => <a href={href(x)}>{called(x)}</a>}</For></div>
/** De quién viene, en una línea: distingue a quienes se llaman igual. */
const origin = (p: Person) => (p.up ? t(p.loose ? 'tr_from' : p.female ? 'tr_dau' : 'tr_son', { x: called(p.up) }) : p.mates[0] && p.female ? t('tr_wife', { x: called(p.mates[0]) }) : '')
/** El árbol crece solo la primera vez; al volver ya está crecido. */
let seen = false
/** Las familias cerradas y la lista elegida se conservan mientras se va y se vuelve. */
const kept: { closed: ReadonlySet<Person>; way: Way } = { closed: new Set(), way: 'mt' }

function TwoLists() { return <details class="tr-d"><summary>{t('tr_two')}<Icon n="down" size={20} /></summary><ul><For each={TWO}>{(x) => <li><Cited text={x[prefs.lang]} /></li>}</For></ul></details> }

function Card(p: { p: Person; k: Kin; closed: boolean; toggle: () => void }) {
  const [all] = createResource(verseLists)
  const inMt = () => p.k.matthew.includes(p.p), inLc = () => p.k.luke.includes(p.p)
  const split = () => (inMt() || inLc() || !p.p.up ? null : line(p.p).find((x) => p.k.matthew.includes(x))!)
  const kids = () => p.p.kids.filter((x) => !x.loose), mothers = () => [...new Set(kids().map((x) => x.ma))]
  // Con varias madres, los hijos van con la suya
  const groups = (): [Person | null, Person[]][] => (mothers().length > 1 ? mothers().map((m) => [m, kids().filter((x) => x.ma === m)]) : [[null, p.p.female ? p.p.mates.flatMap((m) => m.kids.filter((x) => x.ma === p.p)).concat(kids()) : kids()]])
  const own = () => p.p.all - p.p.kids.filter((x) => p.k.matthew.includes(x) || p.k.luke.includes(x)).reduce((n, x) => n + 1 + x.all, 0)
  return (
    <section class="mp-i tr-i">
      <header class="mp-h"><a class="icon" href="/arbol" aria-label={t('tr_all')} title={t('tr_all')}><Icon n="left" /></a><h2 aria-live="polite">{called(p.p)}</h2></header>
      <Show when={also(p.p)}><p>{t('mp_also', { x: also(p.p) })}</p></Show>
      <Show when={ABOUT[p.p.id]}>{(x) => <p class="tr-a"><Cited text={x()[prefs.lang]} /></p>}</Show>
      <Show when={p.p.up}>{(up) => <p class="tr-f">{t(p.p.loose ? 'tr_from' : p.p.female ? 'tr_dau' : 'tr_son', { x: '' })}<Who p={up()} /><Show when={p.p.ma}>{(ma) => <> {t('tr_and')} <Who p={ma()} /></>}</Show></p>}</Show>
      <Show when={p.p !== p.k.jesus && (inMt() || inLc())}><p class="tr-l"><Icon n="tree" size={19} />{t(inMt() && inLc() ? 'tr_in' : inMt() ? 'tr_in_mt' : 'tr_in_lc')}</p></Show>
      <Show when={split()}>{(x) => <p class="dim">{t('tr_split')} <Who p={x()} />.</p>}</Show>
      <Show when={p.p.loose && p.p.up !== p.k.jesus.up}><p class="dim">{t('tr_loose')}</p></Show>
      <Show when={p.p.up === p.k.jesus.up && p.p !== p.k.jesus}><p><Cited text={KIN[prefs.lang]} /></p></Show>
      <Show when={p.p === p.k.jesus}>
        <h3 class="sub">{t('tr_prom')}</h3>
        <ol class="plain tr-p"><For each={PROMISES}>{(x) => <li><a href={href(p.k.by.get(x.id)!)}>{x.t[prefs.lang]}</a><Cite a={x.a} z={x.z} /></li>}</For></ol>
        <TwoLists />
        <h3 class="sub">{t('tr_bro')}</h3><Chips of={p.k.jesus.up!.kids.filter((x) => x !== p.p)} />
      </Show>
      <Show when={p.p.mates.length}><h3 class="sub">{t(p.p.mates.length > 1 ? 'tr_mates' : 'tr_mate')}</h3><Chips of={p.p.mates} /></Show>
      <For each={groups()}>{([m, kids]) => <Show when={kids.length}><h3 class="sub">{m ? t('tr_kids_with', { x: called(m) }) : t('tr_kids')}</h3><Chips of={kids} /></Show>}</For>
      <Show when={p.p.kids.some((x) => x.loose)}><h3 class="sub">{t('tr_more')}</h3><Chips of={p.p.kids.filter((x) => x.loose)} /></Show>
      <Show when={own() > 0}><button class="btn" onClick={() => p.toggle()}><Icon n={p.closed ? 'plus' : 'minus'} size={19} />{t(p.closed ? 'tr_open1' : 'tr_shut1')}</button></Show>
      <h3 class="sub">{t(p.p.n === 1 ? 'mp_verse' : 'mp_verses', { n: p.p.n })}</h3>
      <Show when={all()} fallback={<Show when={all.loading} fallback={<p class="dim">{t('offline')}</p>}><Loading /></Show>}><VerseList vs={all()![p.p.i]!} /></Show>
    </section>
  )
}

function Board(p: { k: Kin }) {
  const k = p.k, inTrunk = (x: Person) => k.matthew.includes(x) || k.luke.includes(x)
  const [find, setFind] = createSignal(''), [full, setFull] = createSignal(false), [way, setWay] = createSignal<Way>(kept.way)
  const [closed, setClosed] = createSignal<ReadonlySet<Person>>(kept.closed), [live, setLive] = createSignal<Person | null>(null)
  const sel = createMemo(() => k.by.get(url().searchParams.get('persona') ?? '') ?? null)
  const path = createMemo(() => { const s = sel(); return s && inTrunk(s) && !k.matthew.includes(s) ? k.luke : s && !k.luke.includes(s) && inTrunk(s) ? k.matthew : way() === 'lc' ? k.luke : k.matthew })
  // Al cerrar las familias queda el tronco con cada rama recogida en su primer nombre
  const big = k.list.filter((x) => x.up && !inTrunk(x) && x.kids.length)
  let cv!: HTMLCanvasElement, light!: HTMLDivElement, map!: Canvas, arrived = false
  createEffect(() => { kept.closed = closed(); kept.way = way() })
  const fold = (next: Set<Person>, keep: Person | null) => { setClosed(next); map.set(next, keep) }
  const toggle = (x: Person) => { const n = new Set(closed()); if (!n.delete(x)) n.add(x); fold(n, x) }
  const pick = (x: Person | null) => { setFind(''); if (x) go(href(x), !!sel()); else if (sel()) go('/arbol', true) }
  function walk() {
    const from = sel() && inTrunk(sel()!) && sel() !== k.jesus ? path().indexOf(sel()!) : 0, steps = path().slice(from)
    map.lightUp(); setLive(steps[0]!)
    map.travel(steps, setLive, (ok) => { const at = live(); setLive(null); arrived = true; if (at) go(href(ok ? k.jesus : at), true); arrived = false })
  }
  onMount(() => {
    map = tree(cv, { kin: k, light, closed: new Set(closed()), name: called, and: () => t('tr_and'), pick, open: toggle, still })
    onCleanup(() => { map.halt(); map.destroy() })
    if (sel() || seen) map.lightUp(); else map.grow()
    seen = true
    createEffect(on(sel, (s, was) => {
      // Si está dentro de una familia cerrada, se abre
      if (s) { const up = line(s.up ? s.up : (s.mates[0]?.up ?? null)).filter((x) => closed().has(x)); if (up.length) { const n = new Set(closed()); up.forEach((x) => n.delete(x)); fold(n, null) } }
      map.select(s)
      if (s && !arrived) map.show(s); else if (!s && was) map.whole()
    }))
    createEffect(on(() => prefs.lang, () => map.redraw(), { defer: true }))
  })
  const found = createMemo(() => {
    const s = norm(find()).trim(); if (s.length < 2) return []
    const score = (x: Person) => { const names = [x.es, x.en, ...x.aes.split(', '), ...x.aen.split(', ')].filter(Boolean).map(norm); return names.includes(s) ? 3 : names.some((n) => n.startsWith(s)) ? 2 : names.some((n) => n.includes(s)) ? 1 : 0 }
    return k.list.map((x) => [x, score(x)] as const).filter(([, n]) => n).sort((a, z) => z[1] - a[1] || z[0].n - a[0].n).slice(0, 40).map(([x]) => x)
  })
  createEffect(() => sel() ? head(`${called(sel()!)} · ${t('tr')} | Berea`, '/arbol') : headOf('/arbol', t('tr')))
  const step = (d: 1 | -1) => { const s = sel(); return s && inTrunk(s) ? path()[path().indexOf(s) + d] : undefined }
  const Tool = (x: { k: Key; icon: string; on: () => void; off?: boolean }) => <button class="icon" aria-label={t(x.k)} title={t(x.k)} disabled={x.off} onClick={() => x.on()}><Icon n={x.icon} /></button>
  // Desde David el número depende de la lista que se siga
  const gen = (x: Person) => { const i = path().indexOf(x); return t('tr_gen', { n: i + 1 }) + (i > k.matthew.indexOf(k.david) ? ` · ${t(path() === k.luke ? 'tr_lc' : 'tr_mt')}` : '') }
  /** En el celular la ficha queda debajo del árbol: tocar el nombre lleva a ella. */
  const info = () => { setFull(false); if (matchMedia('(max-width: 820px)').matches) document.querySelector('.tr-i')?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }) }
  const Bar = (): JSX.Element => (
    <Show when={live()} fallback={
      <Show when={sel()} fallback={<button class="btn main tr-go" onClick={walk}><Icon n="go" size={20} />{t('tr_walk')}</button>}>{(s) => (
        <Show when={inTrunk(s())} fallback={<button class="mp-n one tr-n" onClick={info}><b>{called(s())}</b><Icon n={full() ? 'right' : 'down'} /></button>}>
          <div class="mp-n"><Tool k="tr_down" icon="down" off={!step(-1)} on={() => pick(step(-1)!)} /><button class="tr-t" onClick={info}><b>{called(s())}</b><small>{gen(s())}</small></button><Show when={s() !== k.jesus} fallback={<Tool k="tr_walk" icon="go" on={walk} />}><Tool k="tr_up" icon="up" on={() => pick(step(1)!)} /></Show></div>
        </Show>
      )}</Show>
    }>{(x) => (
      <div class="tr-c" role="status"><Tool k="tr_pause" icon="pause" on={() => map.halt()} /><p><b>{called(x())}</b><small>{ABOUT[x().id]?.[prefs.lang].split(/(?<=\.) |(?= \()/)[0] ?? gen(x())}</small></p></div>
    )}</Show>
  )
  return (
    <div class="mp tr" classList={{ full: full(), calm: still() }}>
      <div class="mp-p">
        <div class="find slim"><Icon n="search" /><input type="search" value={find()} placeholder={t('tr_ph')} aria-label={t('tr_ph')} onInput={(e) => setFind(e.currentTarget.value)} autocomplete="off" /></div>
        <Show when={find().trim().length > 1} fallback={
          <Show when={sel()} keyed fallback={
            <section class="mp-i">
              <p>{t('tr_leaf', { n: k.list.length })}</p>
              <h3 class="sub">{t('tr_houses')}</h3><Chips of={HOUSES.map((x) => k.by.get(x)!)} />
              <button class="btn" onClick={() => fold(closed().size ? new Set() : new Set(big), null)}><Icon n={closed().size ? 'plus' : 'minus'} size={19} />{t(closed().size ? 'tr_open' : 'tr_close')}</button>
              <TwoLists />
              <div class="tr-w"><span>{t('tr_way')}</span><Segmented label={t('tr_way')} value={way()} onChange={setWay} options={[['mt', t('tr_mt')], ['lc', t('tr_lc')]]} /></div>
            </section>
          }>{(s) => <Card p={s} k={k} closed={closed().has(s)} toggle={() => toggle(s)} />}</Show>
        }>
          <nav class="mp-l mp-f" aria-label={t('search')}><For each={found()} fallback={<p class="dim">{t('no_results')}</p>}>{(x) => <a href={href(x)} onClick={() => setFind('')}><span>{called(x)}<Show when={also(x)}><small> {also(x)}</small></Show><small class="tr-o">{origin(x)}</small></span><small>{x.n}</small></a>}</For></nav>
        </Show>
      </div>
      <div class="mp-m tr-m">
        <div class="tr-s" ref={light} aria-hidden="true"><i /><b /></div>
        <canvas ref={cv} tabindex="0" role="img" aria-label={t('tr_canvas')} />
        <Bar />
        <div class="mp-z"><Tool k="mp_in" icon="plus" on={() => map.zoom(2)} /><Tool k="mp_out" icon="minus" on={() => map.zoom(.5)} /><button class="icon" aria-label={t(full() ? 'tr_small' : 'tr_full')} title={t(full() ? 'tr_small' : 'tr_full')} aria-pressed={full()} onClick={() => setFull(!full())}><Icon n={full() ? 'x' : 'expand'} /></button></div>
      </div>
    </div>
  )
}
export default function Tree() {
  const [data, { refetch }] = createResource(kin)
  return (
    <main class="page wide mps">
      <header class="top"><div><h1>{t('tr')}</h1><p class="dim">{t('tr_sub')}</p></div></header>
      <Show when={!data.error} fallback={<div class="empty"><p>{t('offline')}</p><button class="btn" onClick={() => void refetch()}>{t('retry')}</button></div>}>
        <Show when={data()} fallback={<div class="mp-w tr-m"><Loading /></div>}>{(d) => <Board k={d()} />}</Show>
      </Show>
      <footer class="sources"><p>{t('tr_src')}</p></footer>
    </main>
  )
}
