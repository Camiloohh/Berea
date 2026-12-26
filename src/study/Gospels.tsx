// Evangelios en paralelo: el mismo relato en Mateo, Marcos, Lucas y Juan, uno al lado del otro.
import { createEffect, createMemo, createSignal, For, Show } from 'solid-js'
import { EVENTS, eventAt, PARTS, SHORT, type Event, type Seg } from '../../shared/gospels'
import { bookName, fromSpan, label, norm, parseQuery, span, unvid } from '../../shared/refs'
import { setDialog } from '../bible/state'
import { VerseText } from '../bible/Tip'
import { head } from '../lib/head'
import { t } from '../lib/i18n'
import { setSaving } from '../lib/notebooks'
import { prefs, verShort, version } from '../lib/prefs'
import { RefLink } from '../lib/rich'
import { path } from '../lib/router'
import { Icon, Segmented } from '../lib/ui'

const own = (e: Event) => e.at.map((g) => g.filter((s) => !s.other))
const shortRef = (g: number, segs: Seg[]) => `${SHORT[prefs.lang][g]} ${segs.map((s) => label(fromSpan(s.a, s.z), prefs.lang).match(/\d+:.*$/)![0]).join('; ')}`
const places = (e: Event) => own(e).map((g, i) => (g.length ? shortRef(i, g) : '')).filter(Boolean)
const title = (e: Event) => e[prefs.lang]
const Version = () => <button class="btn sm" aria-label={`${t('version')}: ${verShort(version(prefs.ver), prefs.lang)}`} onClick={() => setDialog('ver')}><Icon n="book" size={20} />{verShort(version(prefs.ver), prefs.lang)}</button>

function Index() {
  const [q, setQ] = createSignal('')
  const [only, setOnly] = createSignal<'all' | 'many'>('many')
  createEffect(() => head(`${t('gsp')} | Berea`, '/evangelios'))
  const shown = createMemo(() => {
    const r = parseQuery(q()), s = norm(q()).trim()
    const at = r?.c && r.v1 ? eventAt(span(r)[0]) : undefined
    return EVENTS.filter((e) => (at ? e === at : s ? norm(title(e)).includes(s) : only() === 'all' || places(e).length > 1))
  })
  return (
    <main class="page narrow">
      <header><h1>{t('gsp')}</h1><p class="dim">{t('gsp_sub')}</p></header>
      <div class="find slim"><Icon n="search" /><input type="search" value={q()} placeholder={t('gsp_ph')} aria-label={t('gsp_ph')} onInput={(e) => setQ(e.currentTarget.value)} autocomplete="off" /></div>
      <Segmented label={t('gsp')} value={only()} onChange={setOnly} options={[['many', t('gsp_many')], ['all', t('gsp_all')]]} />
      <For each={PARTS}>{(part, i) => { const rows = () => shown().filter((e) => e.part === i()); return (
        <Show when={rows().length}><section class="gsp-s"><h2>{part[prefs.lang === 'es' ? 0 : 1]}</h2>
          <For each={rows()}>{(e) => <a href={`/evangelios/${e.id}`}><b>{title(e)}</b><small>{places(e).join(' · ')}</small></a>}</For>
        </section></Show>
      ) }}</For>
      <Show when={!shown().length}><p class="dim">{t('no_results')}</p></Show>
      <p class="dim gsp-n">{t('gsp_order')}</p>
    </main>
  )
}
const Text = (p: { s: Seg }) => <div class="gsp-t"><RefLink r={fromSpan(p.s.a, p.s.z)}>{label(fromSpan(p.s.a, p.s.z), prefs.lang)}</RefLink><p><VerseText a={p.s.a} z={p.s.z} max={99} /></p></div>
function One(p: { e: Event }) {
  createEffect(() => head(`${title(p.e)} · ${t('gsp')} | Berea`, `/evangelios/${p.e.id}`))
  const cols = () => p.e.at.map((segs, i) => ({ i, own: segs.filter((s) => !s.other), other: segs.filter((s) => s.other) })).filter((c) => c.own.length + c.other.length)
  const near = (by: number) => EVENTS[p.e.id - 1 + by]
  return (
    <main class="page gsp">
      <a class="btn soft sm" href="/evangelios"><Icon n="left" size={18} />{t('gsp')}</a>
      <header class="top"><h1>{title(p.e)}</h1><div class="row"><Version /><button class="btn sm" aria-label={t('nb_save')} onClick={() => setSaving(own(p.e).flat().map((s) => ({ k: 'v', a: s.a, z: s.z })))}><Icon n="notebook" size={20} />{t('nb_one')}</button></div></header>
      <div class="gsp-c" classList={{ solo: cols().length === 1 }} tabindex="0" role="group" aria-label={title(p.e)}><For each={cols()}>{(c) => (
        <section class="card">
          <h2>{bookName(40 + c.i, prefs.lang)}</h2>
          <For each={c.own}>{(s) => <Text s={s} />}</For>
          <Show when={c.other.length}><div class="gsp-o"><h3>{t(c.own.length ? 'gsp_also' : 'gsp_other')}</h3><For each={c.other}>{(s) => <Text s={s} />}</For></div></Show>
        </section>
      )}</For></div>
      <nav class="gsp-g" aria-label={t('gsp')}>
        <Show when={near(-1)} fallback={<span />}>{(e) => <a class="btn" href={`/evangelios/${e().id}`}><Icon n="left" size={18} /><span>{title(e())}</span></a>}</Show>
        <Show when={near(1)}>{(e) => <a class="btn" href={`/evangelios/${e().id}`}><span>{title(e())}</span><Icon n="right" size={18} /></a>}</Show>
      </nav>
    </main>
  )
}
export default function Gospels() {
  const e = () => EVENTS[+(path().split('/')[2] ?? 0) - 1]
  return <Show when={e()} keyed fallback={<Index />}>{(x) => <One e={x} />}</Show>
}

/** En el panel de estudio: el relato del versículo en los otros evangelios. */
export function Parallel(p: { id: number }) {
  const e = () => eventAt(p.id), rest = () => e()?.at.flatMap((g, i) => (i === unvid(p.id).b - 40 ? [] : g)) ?? []
  return (
    <Show when={rest().length}>
      <section class="gsp-p"><h3 class="sub">{t('gsp_here')}</h3>
        <p class="refs-in"><For each={rest()}>{(s) => <RefLink r={fromSpan(s.a, s.z)}>{label(fromSpan(s.a, s.z), prefs.lang)}</RefLink>}</For></p>
        <a class="btn wide" href={`/evangelios/${e()!.id}`}><Icon n="compare" size={19} />{t('gsp_read')}</a>
      </section>
    </Show>
  )
}
