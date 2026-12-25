// Ficha de una palabra del original: cómo suena, de dónde viene, cómo se tradujo y qué enseña la comunidad.
import { createResource, createSignal, For, Show } from 'solid-js'
import { fromSpan, label } from '../../shared/refs'
import type { Post } from '../../shared/types'
import { PostCard } from '../community/Post'
import { t, tn } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { Cited, RefLink } from '../lib/rich'
import { go } from '../lib/router'
import { api } from '../lib/session'
import { Failed, Icon, Loading } from '../lib/ui'
import { etym, strong } from './data'
import { talkRev } from './state'

/** El origen trae las raíces como {G25|agapaō|amar}: se tocan para seguir el rastro de la palabra. */
function Origin(p: { text: string; onPick: (k: string) => void }) {
  return <For each={p.text.split(/(\{[^}]+\})/)}>{(x) => {
    if (x[0] !== '{') return x
    const [k, tr, g] = x.slice(1, -1).split('|')
    return <><button class="link" onClick={() => p.onPick(k!)}><i lang="x-roman">{tr}</i></button><Show when={g}> {prefs.lang === 'es' ? `(«${g}»)` : `(“${g}”)`}</Show></>
  }}</For>
}

export function WordCard(p: { k: string; at?: [number, number]; onPick: (k: string) => void }) {
  const [info, { refetch }] = createResource(() => p.k, strong)
  const [note] = createResource(() => [prefs.lang, p.k] as const, ([l, k]) => etym(l, k).catch(() => undefined))
  const [posts] = createResource(() => [p.k, talkRev()] as const, ([k]) => api<{ items: Post[] }>(`/posts?strong=${k}`).then((r) => r.items).catch(() => []))
  const [n, setN] = createSignal(40)
  const L = () => (prefs.lang === 'es' ? 0 : 1)
  const ot = () => p.k[0] === 'H'
  const teach = (tr: string) => go(`/comunidad/nuevo?type=word&strong=${p.k}&word=${encodeURIComponent(tr)}${p.at ? `&a=${p.at[0]}&z=${p.at[1]}` : ''}`)
  return (
    <Show when={!info.error} fallback={<Failed retry={() => void refetch()} />}><Show when={!info.loading} fallback={<Loading />}>
      <Show when={info()} fallback={<p class="dim pad">{t('words_none')}</p>}>{(i) => {
        const own = () => i()[prefs.lang], as = () => (own().length ? own() : i()[prefs.lang === 'es' ? 'en' : 'es']).slice(0, 6)
        const origin = () => i().d[L()], other = () => (L() ? null : i().d[1])
        return <>
          <header class="word">
            <h3 lang={ot() ? 'he' : 'el'} dir="auto">{i().l}</h3>
            <p><b lang="x-roman">{i().t}</b> <Show when={i().g[L()]}><span>{i().g[L()]}</span></Show></p>
            <small>{t(ot() ? 'hebrew' : 'greek')} · Strong {p.k} · {tn(i().n, 'word_n1', 'word_n')}</small>
          </header>
          <section class="origin">
            <h4>{t('word_origin')}</h4>
            <Show when={note()}>{(x) => <p><Cited text={x()} /></p>}</Show>
            <Show when={origin()} fallback={<Show when={other()}>{(x) => <p class="dim">{t('word_en_only')} <span lang="en"><Origin text={x()} onPick={p.onPick} /></span></p>}</Show>}>{(x) => <p class={note() ? 'dim' : ''}><b>Strong:</b> <Origin text={x()} onPick={p.onPick} /></p>}</Show>
            <Show when={i().f?.length}><div class="kin"><h5>{t('word_family')}</h5><For each={i().f}>{(f) => <button onClick={() => p.onPick(f[0])}><i lang="x-roman">{f[1]}</i> {f[2 + L()]}</button>}</For></div></Show>
            <small class="dim">{t('word_care')}</small>
          </section>
          <Show when={as().length}>
            <h4 class="sub">{t('word_as')} <small class="dim">{own().length === 0 || prefs.lang === 'en' ? 'KJV' : 'RV1909'}</small></h4>
            <ul class="tr"><For each={as()}>{([w, k]) => <li style={{ '--w': k / as()[0]![1] }}><span>{w}</span><b>{k}</b></li>}</For></ul>
          </Show>
          <details class="def"><summary>{t('word_def')}</summary><p lang="en">{i().k}</p></details>
          <h4 class="sub">{t('word_community')}</h4>
          <For each={posts()} fallback={<Show when={!posts.loading}><p class="dim">{t('word_empty')}</p></Show>}>{(x) => <PostCard post={x} compact />}</For>
          <button class="btn wide" onClick={() => teach(i().t)}><Icon n="cap" size={19} />{t('word_teach')}</button>
          <h4 class="sub">{t('word_where')}</h4>
          <p class="where"><For each={i().r.slice(0, n())}>{(r) => <><RefLink r={fromSpan(r, r)}>{label(fromSpan(r, r), prefs.lang)}</RefLink> </>}</For></p>
          <Show when={i().r.length > n()}><button class="btn soft sm" onClick={() => setN(n() + 80)}>{t('more')}</button></Show>
          <Show when={n() >= i().r.length && i().r.length === 200}><p class="dim">{t('first_n', { n: i().r.length })}</p></Show>
        </>
      }}</Show>
    </Show></Show>
  )
}
