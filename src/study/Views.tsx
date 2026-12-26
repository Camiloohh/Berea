// Comparador de posturas sobre el fin de los tiempos. Berea no toma partido: orden alfabético y el mismo espacio para todas.
import { createEffect, For, Show } from 'solid-js'
import { findRefs, label } from '../../shared/refs'
import { DEBATES, PASSAGES, SCHOOLS, SOURCES, type Passage, type School, type Source, type SourceId } from '../../shared/views'
import { Fold } from '../bible/Forms'
import { VerseText } from '../bible/Tip'
import { head } from '../lib/head'
import { t } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { Cited, RefLink } from '../lib/rich'
import { path } from '../lib/router'
import { Icon } from '../lib/ui'
import { Cite, refLabel, SaveBtn, Version } from './bits'

const pick = (s: string) => { const x = s.split('|'); return prefs.lang === 'es' ? x[0]! : (x[1] ?? x[0]!) }
function Work(p: { id: SourceId; at?: string }) {
  const s: Source = SOURCES[p.id], title = () => <i>{s.t[prefs.lang]}</i>
  // Los comentarios que ya están en Berea se abren en su versículo
  const ref = () => (s.com && p.at ? findRefs(p.at)[0]?.ref : undefined)
  return (
    <li>{pick(s.by)}, <Show when={s.url} fallback={title()}><a href={s.url} target="_blank" rel="noopener">{title()}</a></Show> ({pick(s.y)}){p.at ? ', ' : ''}
      <Show when={ref()} fallback={p.at}>{(r) => <><RefLink r={r()}>{label(r(), prefs.lang)}</RefLink> ({t('vw_in_berea')})</>}</Show></li>
  )
}
const Order = (p: { s: School }) => <ol class="vw-o"><For each={p.s.order}>{(x) => <li>{x[prefs.lang]}</li>}</For></ol>
function Index() {
  createEffect(() => head(`${t('vw')} | Berea`, '/posturas'))
  return (
    <main class="page">
      <header><h1>{t('vw')}</h1><p class="dim">{t('vw_sub')}</p></header>
      <div class="vw-g"><For each={SCHOOLS}>{(s) => <section class="card"><h2>{s.name[prefs.lang]}</h2><p>{s.says[prefs.lang]}</p><Order s={s} /><p class="dim">{s.note[prefs.lang]}</p></section>}</For></div>
      <section class="gsp-s"><h2>{t('vw_pick')}</h2><For each={PASSAGES}>{(x) => <a href={`/posturas/${x.id}`}><b>{x.q[prefs.lang]}</b><small>{refLabel(x.a, x.z)}</small></a>}</For></section>
      <footer class="sources"><p>{t('vw_how')}</p><p>{t('vw_debates')}</p><ul><For each={DEBATES}>{(id) => <Work id={id} />}</For></ul></footer>
    </main>
  )
}
function One(p: { x: Passage }) {
  const i = PASSAGES.indexOf(p.x), q = () => p.x.q[prefs.lang], at = () => refLabel(p.x.a, p.x.z)
  createEffect(() => head(`${q()} ${at()} · ${t('vw')} | Berea`, `/posturas/${p.x.id}`))
  const near = (n: number) => PASSAGES[i + n]
  return (
    <main class="page wide">
      <a class="btn soft sm" href="/posturas"><Icon n="left" size={18} />{t('vw')}</a>
      <header class="top"><h1><small><Cite a={p.x.a} z={p.x.z} /></small>{q()}</h1><div class="row"><Version /><SaveBtn pieces={() => [{ k: 'v', a: p.x.a, z: p.x.z, n: q() }]} /></div></header>
      <section class="card folds"><Fold title={t('vw_read', { x: at() })}><p class="vw-t"><VerseText a={p.x.a} z={p.x.z} max={99} /></p></Fold></section>
      <p class="vw-s"><b>{t('vw_same')}</b> <Cited text={p.x.same[prefs.lang]} /></p>
      <div class="vw-c" tabindex="0" role="group" aria-label={t('vw')}><For each={SCHOOLS}>{(s) => { const v = p.x.v[s.id]; return (
        <article class="card">
          <h2>{s.name[prefs.lang]}</h2>
          <p><Cited text={v.say[prefs.lang]} /></p>
          <h3>{t('vw_why')}</h3>
          <ul><For each={v.why}>{(w) => <li><Cited text={w[prefs.lang]} /></li>}</For></ul>
          <h3>{t('vw_ask')}</h3>
          <p><Cited text={v.ask[prefs.lang]} /></p>
          <footer class="sources"><b>{t('vw_src')}</b><ul><For each={v.src}>{([id, where]) => <Work id={id} at={where} />}</For></ul></footer>
        </article>
      ) }}</For></div>
      <p class="dim gsp-n">{t('vw_how')} {t('vw_lang')}</p>
      <nav class="gsp-g" aria-label={t('vw')}>
        <Show when={near(-1)} fallback={<span />}>{(x) => <a class="btn" href={`/posturas/${x().id}`}><Icon n="left" size={18} /><span>{x().q[prefs.lang]}</span></a>}</Show>
        <Show when={near(1)}>{(x) => <a class="btn" href={`/posturas/${x().id}`}><span>{x().q[prefs.lang]}</span><Icon n="right" size={18} /></a>}</Show>
      </nav>
    </main>
  )
}
export default function Views() {
  const x = () => PASSAGES.find((p) => p.id === path().split('/')[2])
  return <Show when={x()} keyed fallback={<Index />}>{(p) => <One x={p} />}</Show>
}
