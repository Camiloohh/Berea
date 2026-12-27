import { createResource, createSignal, For, Show, untrack } from 'solid-js'
import { BOOKS } from '../../shared/books'
import { fromSpan, label } from '../../shared/refs'
import type { Post, Pulse } from '../../shared/types'
import { shareSel } from '../bible/clip'
import { dailyVerse } from '../bible/data'
import { talkRev } from '../bible/state'
import { VerseText } from '../bible/Tip'
import { Endless } from '../community/Feed'
import { Quick, type Kind, type QuickApi } from '../community/Quick'
import { t, tn, type Key } from '../lib/i18n'
import { get, list, type Ribbon } from '../lib/marks'
import { prefs } from '../lib/prefs'
import { RefLink } from '../lib/rich'
import { go, refPath } from '../lib/router'
import { api, ready, setAskLogin, user } from '../lib/session'
import { Avatar, Icon, Segmented } from '../lib/ui'
import Today from '../study/Day'

const ABBR = {
  es: 'Gn Ex Lv Nm Dt Jos Jue Rt 1S 2S 1R 2R 1Cr 2Cr Esd Neh Est Job Sal Pr Ec Cnt Is Jr Lm Ez Dn Os Jl Am Abd Jon Mi Nah Hab Sof Hag Zac Mal Mt Mr Lc Jn Hch Ro 1Co 2Co Gá Ef Fil Col 1Ts 2Ts 1Ti 2Ti Tit Flm Heb Stg 1P 2P 1Jn 2Jn 3Jn Jud Ap'.split(' '),
  en: 'Gn Ex Lv Nm Dt Jos Jdg Ru 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Ps Pr Ec Sng Is Jer Lam Ezk Dn Hos Jl Am Ob Jon Mic Nah Hab Zep Hag Zec Mal Mt Mk Lk Jn Ac Ro 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev'.split(' '),
}

/** El versículo del día no es un adorno: es la conversación del día. */
function Daily(p: { onWrite: (at: [number, number]) => void; onReady: () => void }) {
  const day = dailyVerse(), r = fromSpan(day, day)
  const [said] = createResource(() => [talkRev(), user()?.id], () => api<{ posts: Post[] }>(`/passage?a=${day}&z=${day}`).then((x) => x.posts).catch(() => []))
  const [on, setOn] = createSignal(false)
  const faces = () => [...new Map((said.latest ?? []).map((x) => [x.user_id, x])).values()]
  return (
    <section class="day" aria-labelledby="day">
      <h2 id="day">{t('daily')}</h2>
      <blockquote><VerseText a={day} z={day} onReady={() => { setOn(true); p.onReady() }} /></blockquote>
      <Show when={on()}><div class="day-r"><RefLink r={r}>{label(r, prefs.lang)}</RefLink>
        <Show when={faces().length}><a class="faces" href={refPath(r)} aria-label={tn(faces().length, 'daily_n1', 'daily_n')}><span><For each={faces().slice(0, 4)}>{(x) => <Avatar id={x.user_id} name={x.author} size={30} />}</For></span><em>{tn(faces().length, 'daily_n1', 'daily_n')}</em></a></Show>
      </div>
      <div class="day-b">
        <button class="btn" onClick={() => p.onWrite([day, day])}><Icon n="pen" size={19} />{t('daily_share')}</button>
        <button class="icon" aria-label={t('share')} title={t('share')} onClick={() => void shareSel({ b: r.b, c: r.c, v1: r.v1, v2: r.v2 })}><Icon n="share" /></button>
      </div></Show>
    </section>
  )
}

/** Biblia cerrada en 3D, dibujada solo con CSS. */
const ClosedBook = (p: { opening: boolean }) => (
  <div class="cb" classList={{ opening: p.opening }}>
    <div class="cb-back" /><div class="cb-pages" /><div class="cb-first" /><div class="cb-ribbon" />
    <div class="cb-front"><div class="cv"><div class="cv-in"><span class="cv-t">{t('holy_bible')}</span></div></div></div>
  </div>
)
/** Mi Biblia: lo personal, siempre a un toque. */
function MyBible() {
  const [opening, setOpening] = createSignal(false)
  const last = () => get<Ribbon>('pos:last')?.v
  const open = () => {
    if (opening()) return
    const to = '/biblia' // sigue donde se dejó
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || prefs.motion === 'none') { go(to, false, 'fresh'); return }
    setOpening(true)
    setTimeout(() => go(to, false, 'fresh'), 640)
  }
  const stats = () => ([['nb', 'pg_nb1', 'pg_nb'], ['hl', 'pg_hl1', 'pg_hl'], ['note', 'pg_note1', 'pg_note'], ['link', 'pg_link1', 'pg_link']] as [string, Key, Key][]).map(([k, one, many]) => [list(k).length, one, many] as const).filter(([n]) => n)
  return (
    <aside class="mine" aria-label={t('my_bible')}>
      <button class="mine-b" aria-label={t('open_bible')} onClick={open}><ClosedBook opening={opening()} /></button>
      <div class="mine-t">
        <Show when={!last()}><p>{t('hero_sub')}</p></Show>
        <button class="btn main" onClick={open}><Icon n="book" size={20} />{last() ? t('continue_at', { x: label({ ...fromSpan(last()!, last()!), v1: 0, v2: 0 }, prefs.lang) }) : t('open_bible')}</button>
        <Show when={stats().length}><a class="stats" href={list('nb').length ? '/mi-estudio' : `/mi-estudio?t=${list('hl').length ? 'hl' : list('note').length ? 'notes' : 'links'}`}><For each={stats()}>{([n, one, many]) => <span>{tn(n, one, many)}</span>}</For></a></Show>
      </div>
    </aside>
  )
}

/** Los 66 libros como una tabla que se enciende donde la comunidad está hablando. */
function LiveBible(p: { data?: Pulse }) {
  const n = () => new Map(p.data?.books ?? []), max = () => Math.max(1, ...n().values())
  const Part = (q: { from: number; to: number; name: Key }) => (
    <><h3>{t(q.name)}</h3><div class="tab66"><For each={BOOKS.slice(q.from, q.to)}>{(b) => {
      const k = () => n().get(b.n) ?? 0, name = () => `${b[prefs.lang]}: ${tn(k(), 'n_posts1', 'n_posts')}`
      return <a href={`/comunidad?book=${b.n}`} classList={{ lit: k() > 0, hot: k() / max() > 0.45 }} style={{ '--v': k() ? 0.18 + 0.82 * (k() / max()) : 0 }} aria-label={name()} title={name()}>{ABBR[prefs.lang][b.n - 1]}</a>
    }}</For></div></>
  )
  return <details class="card live" open={matchMedia('(min-width: 821px)').matches}><summary><h2>{t('live')}</h2><small>{t('live_sub')}</small></summary><Part from={0} to={39} name="ot" /><Part from={39} to={66} name="nt" /></details>
}

export default function Home() {
  const [sort, setSort] = createSignal<'new' | 'top' | 'ask'>('new')
  const [rev, setRev] = createSignal(0)
  const [pulse] = createResource(rev, (r) => api<Pulse>(`/pulse${r ? '?r=' + r : ''}`).catch(() => undefined))
  // Primero el versículo; lo demás se monta debajo cuando ya tiene su tamaño, sin saltos y en varias tareas cortas
  const [side, setSide] = createSignal(0)
  const reveal = () => { if (!untrack(side)) { setSide(1); setTimeout(() => setSide(2), 30); setTimeout(() => setSide(3), 60) } }
  let quick: QuickApi | undefined
  const query = () => `sort=${sort() === 'top' ? 'top' : 'new'}${sort() === 'ask' ? '&type=question' : ''}${rev() ? '&r=' + rev() : ''}`
  const starters: [Kind, Key][] = [['testimony', 'start_testimony'], ['question', 'start_question'], ['idea', 'start_idea']]
  return (
    <div class="soc">
      <h1 class="sr">Berea · {t('tagline')}</h1>
      <Show when={side()}><MyBible /></Show>
      <main class="soc-m">
        <Daily onReady={reveal} onWrite={(at) => quick?.start('idea', at)} />
        <Show when={side()}><Today /><Quick ref={(x) => (quick = x)} onDone={() => { setSort('new'); setRev(Date.now()) }} /></Show>
        <Show when={side() > 1}><section class="soc-f" aria-label={t('recent')}>
          <Segmented label={t('recent')} value={sort()} onChange={setSort} options={[['new', t('sort_new')], ['top', t('sort_top')], ['ask', t('sort_ask')]]} />
          <Endless query={query()} empty={
            <div class="starts"><p>{t('start_title')}</p><For each={starters}>{([k, text]) => <button class="card" onClick={() => quick?.start(k)}>{t(text)}</button>}</For></div>
          } />
        </section></Show>
      </main>
      <aside class="soc-r"><Show when={side() > 1}>
        <Show when={ready() && !user()}><section class="card join-us"><p>{t('join_us')}</p><button class="btn main sm" onClick={() => setAskLogin(true)}>{t('login')}</button></section></Show>
        <Show when={pulse.latest?.hot.length}><section class="card hots"><h2>{t('hot')}</h2><ul class="plain"><For each={pulse.latest!.hot}>{([a, z, n]) => <li><RefLink r={fromSpan(a, z)}>{label(fromSpan(a, z), prefs.lang)}</RefLink><small>{tn(n, 'n_posts1', 'n_posts')}</small></li>}</For></ul></section></Show>
        <Show when={side() > 2 && !pulse.loading || pulse.latest}><LiveBible data={pulse.latest} /></Show>
        <Show when={pulse.latest?.ask.length}><section class="card asks"><h2>{t('asks')}</h2><ul class="plain"><For each={pulse.latest!.ask}>{(q) => <li><a href={`/aporte/${q.id}`}>{q.title || q.body}</a><small>{q.author}</small></li>}</For></ul></section></Show>
        <Show when={side() > 2 && !pulse.loading || pulse.latest}><footer class="foot"><a href="/acerca">{t('about')}</a></footer></Show>
      </Show></aside>
    </div>
  )
}
