// Ficha de una palabra del original, de lo más sencillo a lo más hondo: qué es y de dónde viene; luego, a un toque,
// su forma, los manuscritos, el diccionario y la concordancia; después la comunidad y, al final, las fuentes.
import { createResource, For, Show, type JSX } from 'solid-js'
import { fromSpan, label, unvid } from '../../shared/refs'
import type { Post } from '../../shared/types'
import { PostCard } from '../community/Post'
import { t, tn } from '../lib/i18n'
import { setSaving } from '../lib/notebooks'
import { prefs } from '../lib/prefs'
import { Cited } from '../lib/rich'
import { go } from '../lib/router'
import { api } from '../lib/session'
import { Failed, Icon, Loading } from '../lib/ui'
import { etym, strong } from './data'
import { Concordance, Dictionary, Fold, FormHere, Manuscripts, varies, type Touched } from './Forms'
import { talkRev } from './state'

/** El origen trae las raíces como {G25|agapaō|amar}: se tocan para seguir el rastro de la palabra. */
function Origin(p: { text: string; onPick: (k: string) => void }) {
  return <For each={p.text.split(/(\{[^}]+\})/)}>{(x, i) => {
    if (x[0] !== '{') return i() ? x : x.replace(/^\p{Ll}/u, (c) => c.toUpperCase())
    const [k, tr, g] = x.slice(1, -1).split('|')
    return <><button class="link" onClick={() => p.onPick(k!)}><i lang="x-roman">{tr}</i></button><Show when={g}> {prefs.lang === 'es' ? `(«${g}»)` : `(“${g}”)`}</Show></>
  }}</For>
}
/** Las mismas letras, sin acentos, puntos vocálicos ni signos: así se sabe si la palabra cambia de forma en el versículo. */
const bare = (s: string) => s.normalize('NFD').replace(/[^\p{L}]/gu, '').toLowerCase()

export function WordCard(p: { k: string; touched?: Touched; at?: [number, number]; onPick: (k: string) => void }) {
  const [info, { refetch }] = createResource(() => p.k, strong)
  const [note] = createResource(() => [prefs.lang, p.k] as const, ([l, k]) => (k ? etym(l, k).catch(() => undefined) : undefined))
  const [posts] = createResource(() => [p.k, talkRev()] as const, ([k]) => (k ? api<{ items: Post[] }>(`/posts?strong=${k}`).then((r) => r.items).catch(() => []) : []))
  const L = () => (prefs.lang === 'es' ? 0 : 1)
  const ot = () => (p.k ? p.k[0] === 'H' : unvid(p.touched!.id).b < 40)
  const place = () => label(fromSpan(p.touched!.id, p.touched!.id), prefs.lang)
  const teach = (tr: string) => go(`/comunidad/nuevo?type=word&strong=${p.k}&word=${encodeURIComponent(tr)}${p.at ? `&a=${p.at[0]}&z=${p.at[1]}` : ''}`)
  const Head = (h: { o: string; r: string; g: string; children?: JSX.Element }) => (
    <header class="word">
      <h3 lang={ot() ? 'he' : 'el'} dir="auto">{h.o}</h3>
      <p><b lang="x-roman">{h.r}</b> <Show when={h.g}><span>{h.g}</span></Show></p>
      {h.children}
    </header>
  )
  const Here = () => <Show when={p.touched}>{(x) => <>
    <Show when={x().code}><Fold title={t('gr_title', { x: place() })}><FormHere at={x()} /></Fold></Show>
    <Show when={varies(x())}><Fold title={t('ms_word')}><Manuscripts at={x()} /></Fold></Show>
  </>}</Show>
  return (
    <Show when={p.k} fallback={<><Head o={p.touched!.w.o} r={p.touched!.w.r} g={p.touched!.w.g[L()]} /><div class="folds"><Here /></div></>}>
      <Show when={!info.error} fallback={<Failed retry={() => void refetch()} />}><Show when={!info.loading} fallback={<Loading />}>
        <Show when={info()} fallback={<p class="dim pad">{t('words_none')}</p>}>{(i) => {
          const origin = () => i().d[L()], other = () => (L() ? null : i().d[1])
          // Con una explicación propia, la nota breve sobra: sus raíces pasan a la familia
          const family = () => { const f = i().f ?? [], roots = note() ? [...(origin() ?? other() ?? '').matchAll(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g)].map((m): [string, string, string] => [m[1]!, m[2]!, m[3]!]).filter((r) => !f.some((x) => x[0] === r[0])) : []; return [...roots, ...f.map((x): [string, string, string] => [x[0], x[1], x[2 + L()]!])].filter((x) => x[2]) }
          return <>
            <Head o={i().l} r={i().t} g={i().g[L()]}>
              <Show when={p.touched && bare(p.touched.w.o) !== bare(i().l) && p.touched.w}>{(w) => <p class="as">{t('here_as', { x: place() })} <b lang={ot() ? 'he' : 'el'}>{w().o.replace(/[.,;·׃־]+$/, '')}</b> <i lang="x-roman">{w().r.replace(/[.,;?-]+$/, '')}</i><Show when={w().g[L()]}> {prefs.lang === 'es' ? `«${w().g[0]}»` : `“${w().g[1]}”`}</Show></p>}</Show>
              <small>{t(ot() ? 'hebrew' : 'greek')} · {tn(i().n, 'word_n1', 'word_n')}</small>
            </Head>
            <Show when={note() || origin() || other() || family().length}>
              <section class="origin">
                <h4>{t('word_origin')}</h4>
                <Show when={note()} fallback={<Show when={origin()} fallback={<Show when={other()}>{(x) => <p>{t('word_en_only')} <span lang="en"><Origin text={x()} onPick={p.onPick} /></span></p>}</Show>}>{(x) => <p><Origin text={x()} onPick={p.onPick} /></p>}</Show>}>{(x) => <p><Cited text={x()} /></p>}</Show>
                <Show when={family().length}><div class="kin"><h5>{t('word_family')}</h5><For each={family()}>{(f) => <button onClick={() => p.onPick(f[0])}><i lang="x-roman">{f[1]}</i> {f[2]}</button>}</For></div></Show>
                <small class="dim">{t('word_care')}</small>
              </section>
            </Show>
            <div class="folds">
              <Here />
              <Fold title={t('dict')}><Dictionary k={p.k} brief={i().k} /></Fold>
              <Fold title={<>{t('conc')} <span class="n">{i().n}</span></>}><Concordance k={p.k} n={i().n} /></Fold>
            </div>
            <h4 class="sub">{t('word_community')}</h4>
            <For each={posts()} fallback={<Show when={!posts.loading}><p class="dim">{t('word_empty')}</p></Show>}>{(x) => <PostCard post={x} compact />}</For>
            <button class="btn wide" onClick={() => teach(i().t)}><Icon n="cap" size={19} />{t('word_teach')}</button>
            <button class="btn wide" onClick={() => setSaving([{ k: 'w', s: p.k, ...(p.at ? { a: p.at[0] } : {}) }])}><Icon n="notebook" size={19} />{t('nb_save')}</button>
            <footer class="sources"><p>{t('word_code', { x: p.k })}</p><p>{t(ot() ? 'word_src_he' : 'word_src_el')} <a href="/acerca">{t('word_src_more')}</a></p></footer>
          </>
        }}</Show>
      </Show></Show>
    </Show>
  )
}
