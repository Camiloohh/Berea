// El Antiguo Testamento en Apocalipsis: cada alusión junto al pasaje de donde viene.
import { createEffect, createMemo, For, Show } from 'solid-js'
import { ALLUSIONS, CHAPTERS, REV, type Allusion } from '../../shared/revelation'
import { bookName, unvid } from '../../shared/refs'
import { head } from '../lib/head'
import { t, tn, type Key } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { go, path, url } from '../lib/router'
import { Icon } from '../lib/ui'
import { centered, Near, Quote, refLabel, room, SaveBtn, Version } from './bits'

const i18n = () => (prefs.lang === 'es' ? 0 : 1)
const DEGREE: Record<number, Key> = { 0: 'rev_echo', 2: 'rev_same' }
const books = (() => { const n = new Map<number, Set<number>>(); for (const x of ALLUSIONS) for (const o of x.ot) { const b = unvid(o.a).b; n.set(b, (n.get(b) ?? new Set()).add(x.id)) } return [...n].map(([b, s]) => [b, s.size] as const).sort((a, z) => z[1] - a[1] || a[0] - z[0]) })()

function Index() {
  createEffect(() => head(`${t('rev')} | Berea`, '/apocalipsis'))
  const only = () => +(url().searchParams.get('libro') ?? 0)
  const pick = (b: number) => go(b ? `/apocalipsis?libro=${b}` : '/apocalipsis', true)
  const rows = createMemo(() => ALLUSIONS.filter((x) => x.ot.some((o) => unvid(o.a).b === only())))
  return (
    <main class="page narrow">
      <header><h1>{t('rev')}</h1><p class="dim">{t('rev_sub')}</p></header>
      <div class="chips scroll" role="group" aria-label={t('rev_by_book')} ref={(el) => centered(el, only)}>
        <button aria-pressed={!only()} onClick={() => pick(0)}>{t('rev_by_ch')}</button>
        <For each={books}>{([b, n]) => <button aria-pressed={only() === b} onClick={() => pick(b)}>{bookName(b, prefs.lang)} <small>{n}</small></button>}</For>
      </div>
      <Show when={only()} fallback={
        <section class="gsp-s"><For each={CHAPTERS}>{(c, i) => <a href={`/apocalipsis/${i() + 1}`}><b>{i() + 1}. {c[i18n()]}</b><small>{tn(ALLUSIONS.filter((x) => x.c === i() + 1).length, 'rev_n1', 'rev_n')}</small></a>}</For></section>
      }>
        <section class="gsp-s"><For each={rows()}>{(x) => <a href={`/apocalipsis/${x.c}?ver=${x.id}`}><b>{x[prefs.lang]}</b><small>{refLabel(x.a, x.z)} ← {x.ot.filter((o) => unvid(o.a).b === only()).map((o) => refLabel(o.a, o.z)).join('; ')}</small></a>}</For></section>
      </Show>
      <p class="dim gsp-n">{t('rev_note')}</p>
    </main>
  )
}
const Row = (p: { x: Allusion }) => (
  <section class="card rev" id={`a${p.x.id}`} aria-labelledby={`h${p.x.id}`}>
    <h2 id={`h${p.x.id}`}>{p.x[prefs.lang]}</h2>
    <Near h={room([[[p.x.a, p.x.z]], p.x.ot.map((o) => [o.a, o.z])], 8)}><div class="rev-c">
      <Quote a={p.x.a} z={p.x.z} />
      <div class="rev-o"><For each={p.x.ot}>{(o) => <Quote a={o.a} z={o.z} max={8}><Show when={DEGREE[o.d]}>{(k) => <small class="tagx">{t(k())}</small>}</Show></Quote>}</For></div>
    </div></Near>
  </section>
)
function Chapter(p: { c: number }) {
  const title = () => CHAPTERS[p.c - 1]![i18n()], rows = ALLUSIONS.filter((x) => x.c === p.c)
  createEffect(() => head(`${bookName(REV, prefs.lang)} ${p.c}: ${title()} · ${t('rev')} | Berea`, `/apocalipsis/${p.c}`))
  // Al llegar desde un pasaje concreto, directo a su alusión
  createEffect(() => { const id = url().searchParams.get('ver'); if (id && /^\d+$/.test(id)) setTimeout(() => document.getElementById(`a${id}`)?.scrollIntoView({ block: 'start' }), 60) })
  return (
    <main class="page wide">
      <a class="btn soft sm" href="/apocalipsis"><Icon n="left" size={18} />{t('rev')}</a>
      <header class="top"><h1><small>{bookName(REV, prefs.lang)} {p.c}</small>{title()}</h1><div class="row"><Version /><SaveBtn pieces={() => rows.flatMap((x) => x.ot.filter((o) => o.d === 2).map((o) => ({ k: 'l' as const, a1: x.a, z1: x.z, a2: o.a, z2: o.z, n: x[prefs.lang] })))} /></div></header>
      <For each={rows}>{(x) => <Row x={x} />}</For>
      <nav class="gsp-g" aria-label={t('rev')}>
        <Show when={p.c > 1} fallback={<span />}><a class="btn" href={`/apocalipsis/${p.c - 1}`}><Icon n="left" size={18} /><span>{CHAPTERS[p.c - 2]![i18n()]}</span></a></Show>
        <Show when={p.c < 22}><a class="btn" href={`/apocalipsis/${p.c + 1}`}><span>{CHAPTERS[p.c]![i18n()]}</span><Icon n="right" size={18} /></a></Show>
      </nav>
    </main>
  )
}
export default function Revelation() {
  const c = () => { const n = +(path().split('/')[2] ?? 0); return n >= 1 && n <= 22 ? n : 0 }
  return <Show when={c()} keyed fallback={<Index />}>{(n) => <Chapter c={n} />}</Show>
}
