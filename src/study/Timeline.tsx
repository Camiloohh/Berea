// Línea de tiempo: carriles que se desplazan de lado, una época cada vez. Todo son botones normales colocados con CSS: sin lienzo ni librerías.
import { createEffect, createMemo, createSignal, For, on, Show } from 'solid-js'
import { FACTS, inPeriod, LANES, PERIODS, pos, PROPHECIES, rows, type Fact, type Kind, type Lane, type Period } from '../../shared/timeline'
import { passageAt } from '../../shared/places'
import { norm } from '../../shared/refs'
import { VerseText } from '../bible/Tip'
import { head } from '../lib/head'
import { t, type Key } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { Cited } from '../lib/rich'
import { go, url } from '../lib/router'
import { Dialog, Icon, Segmented } from '../lib/ui'
import { centered, Cite, Near, Quote, room } from './bits'
import { dates, factKey } from './when'

const periodOf = (f: Fact) => PERIODS.find((p) => pos(f.from.y) >= pos(p.from) && pos(f.from.y) <= pos(p.to)) ?? PERIODS.find((p) => inPeriod(f, p))!
const year = (y: number) => (y < 0 ? t('bc', { n: -y }) : t('ad', { n: y }))
const WIDE = 7.7 // ancho aproximado de una letra del nombre

function Chart(p: { at: Period; open: (f: Fact) => void }) {
  const x = (y: number) => (pos(y) - pos(p.at.from)) * p.at.px, W = () => x(p.at.to)
  const box = (f: Fact): [number, number] => { const a = Math.max(0, x(f.from.y)), z = Math.min(W(), x(f.to.y)); return [a, z - a] }
  const text = (f: Fact) => f[prefs.lang] + (f.from.disputed || f.to.disputed ? ' ?' : '')
  const take = (f: Fact): [number, number] => { const [a, w] = box(f); return [a, a + Math.max(w, 44, text(f).length * WIDE + (w < 12 ? 30 : 22)) + 6] }
  const lanes = createMemo(() => (Object.keys(LANES) as Lane[]).map((k) => ({ k, rows: rows(FACTS.filter((f) => f.lane === k && inPeriod(f, p.at)), take) })).filter((l) => l.rows.length))
  const full = createMemo(() => Math.max(W(), ...lanes().flatMap((l) => l.rows.map((r) => take(r.at(-1)!)[1]))) + 16)
  const ticks = createMemo(() => { const step = [5, 10, 20, 50, 100, 200, 500].find((s) => s * p.at.px >= 92)!, out: number[] = []; for (let y = Math.ceil(p.at.from / step) * step; y <= p.at.to; y += step) out.push(y || 1); return out })
  let el!: HTMLDivElement
  createEffect(on(() => p.at, () => { el.scrollLeft = 0 }, { defer: true }))
  return (
    <div class="tl card" ref={el} tabindex="0" role="group" aria-label={p.at[prefs.lang]}>
      <div class="tl-in" style={{ width: `${full()}px` }}>
        <div class="tl-x" aria-hidden="true"><For each={ticks()}>{(y) => <span style={{ left: `${x(y)}px` }}>{year(y)}</span>}</For></div>
        <For each={ticks()}>{(y) => <i class="tl-g" style={{ left: `${x(y)}px` }} />}</For>
        <For each={lanes()}>{(l) => (
          <section class={`tl-l ${l.k}`} aria-label={LANES[l.k][prefs.lang]}><h3><span>{LANES[l.k][prefs.lang]}</span></h3>
            <For each={l.rows}>{(r) => <div class="tl-r"><For each={r}>{(f) => { const [a, w] = box(f), n = take(f); return (
              <button class="tl-b" classList={{ dot: w < 12, q: f.from.disputed || f.to.disputed, soft: f.from.about || f.to.about }} style={{ left: `${a}px`, width: `${n[1] - n[0] - 6}px`, '--w': `${w}px` }} aria-label={`${f[prefs.lang]}, ${dates(f)}`} onClick={() => p.open(f)}><span>{text(f)}</span></button>
            ) }}</For></div>}</For>
          </section>
        )}</For>
      </div>
    </div>
  )
}
function Detail(p: { f: Fact; open: (f: Fact) => void; onClose: () => void }) {
  const hits = (a: Fact, b: Fact) => pos(a.from.y) <= pos(b.to.y) && pos(a.to.y) >= pos(b.from.y)
  // De lo muy largo (un imperio, los jueces) no sirve listar a todos los que caben dentro
  const same = () => (pos(p.f.to.y) - pos(p.f.from.y) > 90 ? [] : FACTS.filter((f) => f !== p.f && (f.lane !== p.f.lane || f.lane === 'p') && 'fujip'.includes(f.lane) && hits(f, p.f)))
  return (
    <Dialog title={p.f[prefs.lang]} onClose={p.onClose}>
      <p class="tl-d"><b>{dates(p.f)}</b><small class="dim">{LANES[p.f.lane][prefs.lang]}</small></p>
      <Show when={p.f.note}><p><Cited text={p.f.note![prefs.lang]} /></p></Show>
      <For each={p.f.refs}>{([a, z]) => <div class="gsp-t"><Cite a={a} z={z} /><p><VerseText a={a} z={z} max={3} /></p></div>}</For>
      <Show when={same().length}><h3 class="sub">{t('tl_same')}</h3><div class="chips"><For each={same()}>{(f) => <button onClick={() => p.open(f)}>{f[prefs.lang]}</button>}</For></div></Show>
    </Dialog>
  )
}
const KINDS: Record<Kind, Key> = { b: 'pr_b', n: 'pr_n', h: 'pr_h', d: 'pr_d', v: 'pr_v' }
function Prophecies() {
  const [k, setK] = createSignal<Kind | ''>('')
  return (
    <>
      <div class="chips scroll" role="group" aria-label={t('tl_prophecies')}><button aria-pressed={!k()} onClick={() => setK('')}>{t('all')}</button><For each={Object.keys(KINDS) as Kind[]}>{(x) => <button aria-pressed={k() === x} onClick={() => setK(x)}>{t(KINDS[x])}</button>}</For></div>
      <ul class="plain rows"><For each={PROPHECIES.filter((x) => !k() || x.kind === k())}>{(x) => (
        <li class="card pr"><h2>{x[prefs.lang]}</h2>
          <Near h={room([[x.said], x.done ? [x.done] : []], 2)}><div class="pr-c" classList={{ two: !!x.done }}>
            <Quote a={x.said[0]} z={x.said[1]} max={2} />
            <Show when={x.done}>{(d) => <Quote a={d()[0]} z={d()[1]} max={2} />}</Show>
          </div></Near>
          <Show when={x.note}><p class="xr-n"><Cited text={x.note![prefs.lang]} /></p></Show>
          <Show when={x.kind === 'v'} fallback={<small class="dim">{t(KINDS[x.kind])}</small>}><a class="btn sm" href={`/posturas/${passageAt(x.said[0])[0]!.id}`}><Icon n="compare" size={18} />{t('vw_go')}</a></Show>
        </li>
      )}</For></ul>
    </>
  )
}
export default function Timeline() {
  createEffect(() => head(`${t('tl')} | Berea`, '/linea-de-tiempo'))
  const q = (k: string) => url().searchParams.get(k)
  const tab = () => (q('t') === 'profecias' ? 'pr' : 'tl')
  // La ficha abierta va en la dirección: así se puede compartir, y sigue abierta al volver de la Biblia
  const fact = createMemo(() => FACTS.find((x) => factKey(x) === q('ver')) ?? null)
  const [find, setFind] = createSignal('')
  const [at, setAt] = createSignal(PERIODS.find((p) => p.id === q('epoca')) ?? PERIODS[2]!)
  const setFact = (f: Fact | null) => go(f ? `/linea-de-tiempo?ver=${factKey(f)}` : `/linea-de-tiempo?epoca=${at().id}`, true)
  createEffect(() => { const f = fact(); if (f) setAt(periodOf(f)) })
  const found = createMemo(() => { const s = norm(find()).trim(); return s.length < 2 ? [] : FACTS.filter((f) => norm(f[prefs.lang]).includes(s)) })
  const period = (p: Period) => { setAt(p); go(`/linea-de-tiempo?epoca=${p.id}`, true) }
  return (
    <main class="page wide">
      <header class="top"><div><h1>{t('tl')}</h1><p class="dim">{t('tl_sub')}</p></div>
        <Segmented label={t('tl')} value={tab()} onChange={(v) => go(v === 'pr' ? '/linea-de-tiempo?t=profecias' : '/linea-de-tiempo', true)} options={[['tl', t('tl_line')], ['pr', t('tl_prophecies')]]} /></header>
      <Show when={tab() === 'tl'} fallback={<Prophecies />}>
        <div class="find slim"><Icon n="search" /><input type="search" value={find()} placeholder={t('tl_ph')} aria-label={t('tl_ph')} onInput={(e) => setFind(e.currentTarget.value)} autocomplete="off" /></div>
        <Show when={find().trim().length > 1} fallback={<>
          <div class="chips scroll" role="group" aria-label={t('tl_period')} ref={(el) => centered(el, at)}><For each={PERIODS}>{(p) => <button aria-pressed={at() === p} onClick={() => period(p)}>{p[prefs.lang]}</button>}</For></div>
          <Chart at={at()} open={setFact} />
          <p class="dim gsp-n">{t('tl_legend')}</p>
        </>}>
          <section class="gsp-s"><For each={found()} fallback={<p class="dim">{t('no_results')}</p>}>{(f) => <a href={`/linea-de-tiempo?ver=${factKey(f)}`} onClick={(e) => { e.preventDefault(); setFact(f) }}><b>{f[prefs.lang]}</b><small>{dates(f)} · {LANES[f.lane][prefs.lang]}</small></a>}</For></section>
        </Show>
        <footer class="sources"><p>{t('tl_src')}</p></footer>
      </Show>
      <Show when={fact()} keyed>{(f) => <Detail f={f} open={setFact} onClose={() => setFact(null)} />}</Show>
    </main>
  )
}
