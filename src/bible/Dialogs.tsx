import { createEffect, createMemo, createResource, createSignal, For, onCleanup, Show } from 'solid-js'
import { BOOKS, book, type Group } from '../../shared/books'
import { bookName, fromSpan, label, parseQuery, suggestBooks, type Ref } from '../../shared/refs'
import { CJK, foldMap } from '../../shared/fold'
import { MAIN, prefs, setPrefs, SIZES, textDir, textLang, verName, version } from '../lib/prefs'
import { t, tn, type Key } from '../lib/i18n'
import { Dialog, Icon, Loading, Segmented } from '../lib/ui'
import { go, refPath } from '../lib/router'
import { api } from '../lib/session'
import type { Post } from '../../shared/types'
import { PostCard } from '../community/Post'
import { idLabel, jump, setBackTo, setDialog, spot } from './state'

const GROUPS: [Group[], 'ot' | 'nt'][] = [[['law', 'history', 'poetry', 'major', 'minor'], 'ot'], [['gospels', 'acts', 'paul', 'general', 'rev'], 'nt']]
const GROUP_NAME: Record<Group, [string, string]> = {
  law: ['Pentateuco', 'Law'], history: ['Históricos', 'History'], poetry: ['Poéticos', 'Poetry'], major: ['Profetas mayores', 'Major prophets'], minor: ['Profetas menores', 'Minor prophets'],
  gospels: ['Evangelios', 'Gospels'], acts: ['Historia', 'History'], paul: ['Cartas de Pablo', 'Letters of Paul'], general: ['Cartas generales', 'General letters'], rev: ['Profecía', 'Prophecy'],
}
/** Junto a cada grupo de libros, la página de estudio que le corresponde. */
const TOOLS: Partial<Record<Group, [string, Key, string][]>> = { law: [['/arbol', 'tr', 'tree'], ['/mapas', 'mp', 'map']], history: [['/linea-de-tiempo', 'tl', 'time'], ['/mapas', 'mp', 'map']], gospels: [['/evangelios', 'gsp', 'compare'], ['/arbol', 'tr', 'tree']], acts: [['/mapas', 'mp', 'map']], rev: [['/apocalipsis', 'rev', 'link'], ['/posturas', 'vw', 'views']] }

/** Dos toques: libro y capítulo. */
export function Picker(p: { onClose: () => void }) {
  const [b, setB] = createSignal(0)
  const here = () => spot()?.b
  const open = (r: Ref) => { setBackTo(null); p.onClose(); go(refPath(r)) }
  return (
    <Dialog title={b() ? bookName(b(), prefs.lang) : t('choose_book')} onClose={p.onClose} wide>
      <Show when={b()} fallback={
        <div class="pick">
          <For each={GROUPS}>{([gs, k]) => (
            <section>
              <h3 class="pick-t">{t(k)}</h3>
              <For each={gs}>{(g) => (
                <div class="pick-g">
                  <h4>{GROUP_NAME[g][prefs.lang === 'es' ? 0 : 1]}</h4>
                  <div class="pick-b"><For each={BOOKS.filter((x) => x.group === g)}>{(x) => (
                    <button classList={{ on: here() === x.n }} onClick={() => (x.ch === 1 ? open({ b: x.n, c: 1, v1: 0, v2: 0 }) : setB(x.n))}>{x[prefs.lang]}</button>
                  )}</For></div>
                  <For each={TOOLS[g]}>{([href, k, icon]) => <a class="pick-a" href={href} onClick={p.onClose}><Icon n={icon} size={19} />{t(k)}</a>}</For>
                </div>
              )}</For>
            </section>
          )}</For>
        </div>
      }>
        <button class="btn soft sm" onClick={() => setB(0)}><Icon n="left" size={18} />{t('choose_book')}</button>
        <p class="dim">{t('choose_ch')}</p>
        <div class="pick-c"><For each={Array.from({ length: book(b()).ch }, (_, i) => i + 1)}>{(c) => (
          <button classList={{ on: here() === b() && spot()!.c1 <= c && spot()!.c2 >= c }} onClick={() => open({ b: b(), c, v1: 0, v2: 0 })}>{c}</button>
        )}</For></div>
      </Show>
    </Dialog>
  )
}

export function Marked(p: { text: string; terms: string[] }) {
  const parts = () => {
    if (!p.terms.length) return [p.text]
    const { flat, at } = foldMap(p.text)
    const re = new RegExp(p.terms.map((x) => (CJK.test(x) ? '' : '(?<![\\p{L}\\p{N}\\p{M}])') + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gu')
    const out: (string | { m: string })[] = []
    let from = 0
    for (const m of flat.matchAll(re)) { const a = at[m.index]!, z = at[m.index + m[0].length]!; if (a >= from) { out.push(p.text.slice(from, a), { m: p.text.slice(a, z) }); from = z } }
    out.push(p.text.slice(from))
    return out
  }
  return <For each={parts()}>{(x) => (typeof x === 'string' ? x : <mark class="hit">{x.m}</mark>)}</For>
}

export function Search(p: { onClose: () => void; initial?: string }) {
  const [q, setQ] = createSignal(p.initial ?? '')
  const [late, setLate] = createSignal(p.initial ?? '')
  const [scope, setScope] = createSignal<'all' | 'ot' | 'nt' | 'com'>('all')
  const [res, setRes] = createSignal<{ total: number; hits: { id: number; text: string }[]; terms: string[] } | null>(null)
  const [state, setState] = createSignal<'idle' | 'busy' | 'fail'>('idle')
  let timer = 0, n = 0, worker: Worker | undefined
  onCleanup(() => { worker?.terminate(); clearTimeout(timer) })
  // Lo escrito con nuestras letras se busca en el original romanizado, y al revés
  const searched = (s: string) => (inMain() ? MAIN[prefs.lang] : /^(orig|roman)$/.test(prefs.ver) ? (/\p{Script=Latin}/u.test(s) ? 'roman' : 'orig') : prefs.ver)
  const [inMain, setInMain] = createSignal(false)
  const type = (s: string) => { setQ(s); clearTimeout(timer); timer = window.setTimeout(() => setLate(s.trim()), 220) }
  const ref = createMemo(() => parseQuery(q()))
  const books = createMemo(() => (ref() ? [] : suggestBooks(q())))
  createEffect(() => {
    const s = late(), sc = scope(), ver = searched(s)
    if (sc === 'com') return
    if (s.length < 2 || parseQuery(s)?.c) { setRes(null); setState('idle'); return }
    if (!worker) {
      worker = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e) => { if (e.data.n !== n) return; if (e.data.error) setState('fail'); else { setRes({ terms: [], ...e.data }); setState('idle') } }
    }
    setState('busy')
    worker.postMessage({ n: ++n, ver, q: s, lo: sc === 'nt' ? 40_000_000 : 0, hi: sc === 'ot' ? 39_999_999 : 99_000_000 })
  })
  const [com] = createResource(() => (scope() === 'com' && late().length > 1 ? late() : null), (s) => api<{ items: Post[] }>(`/posts?q=${encodeURIComponent(s)}`).then((r) => r.items))
  const open = (r: Ref) => { p.onClose(); jump(r) }
  return (
    <Dialog title={t('search')} onClose={p.onClose} wide plain>
      <form class="find" role="search" onSubmit={(e) => { e.preventDefault(); const r = ref(); if (r) open(r); else setLate(q().trim()) }}>
        <Icon n="search" />
        <input type="search" autofocus value={q()} placeholder={t('search_ph')} aria-label={t('search')} onInput={(e) => type(e.currentTarget.value)} autocomplete="off" enterkeyhint="search" />
      </form>
      <Segmented label={t('search')} value={scope()} onChange={setScope} options={[['all', t('in_bible')], ['ot', t('ot')], ['nt', t('nt')], ['com', t('in_community')]]} />
      <div class="find-r">
        <Show when={ref()}>{(r) => <button class="go-to" onClick={() => open(r())}><Icon n="book" /><b>{t('go_to', { x: label(r(), prefs.lang) })}</b><Icon n="right" size={18} /></button>}</Show>
        <For each={books()}>{(b) => <button class="go-to" onClick={() => open({ b, c: 1, v1: 0, v2: 0 })}><Icon n="book" /><b>{bookName(b, prefs.lang)}</b><Icon n="right" size={18} /></button>}</For>
        <Show when={scope() !== 'com'} fallback={
          <Show when={!com.loading} fallback={<Loading />}><Show when={!com.error} fallback={<p class="dim">{t('offline')}</p>}>
            <For each={com()} fallback={<p class="dim">{t(late().length > 1 ? 'no_results' : 'search_hint')}</p>}>{(x) => <div onClick={(e) => (e.target as Element).closest('a[href^="/aporte"]') && p.onClose()}><PostCard post={x} /></div>}</For>
          </Show></Show>
        }>
          <Show when={state() !== 'fail'} fallback={<p class="dim">{t('offline')}</p>}>
            <Show when={res()} fallback={<Show when={state() === 'busy'} fallback={<Show when={!ref()}><p class="dim">{t('search_hint')}</p></Show>}><Loading /></Show>}>
              {(r) => <>
                <p class="dim" role="status">{r().total ? tn(r().total, 'result', 'results') : t('no_results')}{r().total > r().hits.length ? '. ' : ''}{r().total > r().hits.length ? t('first_n', { n: r().hits.length }) : ''}</p>
                <Show when={!r().total && version(prefs.ver).lang !== prefs.lang && !inMain()}><button class="btn" onClick={() => setInMain(true)}>{t('search_in', { x: version(MAIN[prefs.lang]).name })}</button></Show>
                <ul class="hits"><For each={r().hits}>{(h) => <li><button onClick={() => open(fromSpan(h.id, h.id))}><b>{idLabel(h.id)}</b><span lang={textLang(searched(late()), Math.floor(h.id / 1e6))} dir={textDir(searched(late()), Math.floor(h.id / 1e6))}><Marked text={h.text} terms={r().terms} /></span></button></li>}</For></ul>
              </>}
            </Show>
          </Show>
        </Show>
      </div>
    </Dialog>
  )
}

const Row = (p: { k: Key; children: any }) => <div class="set"><span>{t(p.k)}</span>{p.children}</div>
export function ReadSettings(p: { onClose: () => void; reading: boolean }) {
  return (
    <Dialog title={t('settings')} onClose={p.onClose}>
      <Show when={p.reading}><div class="row">
        <button class="btn sm" onClick={() => { p.onClose(); void import('./Reader').then((m) => m.listen()) }}><Icon n="play" size={20} />{t('listen')}</button>
        <button class="btn sm" onClick={() => { p.onClose(); void import('./Reader').then((m) => m.toggleRibbon()) }}><Icon n="bookmark" size={20} />{t('ribbon_here')}</button>
      </div></Show>
      <Row k="text_size">
        <div class="size">
          <button class="icon" aria-label="A−" disabled={prefs.size === 0} onClick={() => setPrefs('size', prefs.size - 1)}><span style="font-size:15px">A</span></button>
          <span class="dots" aria-hidden="true"><For each={SIZES}>{(_, i) => <i classList={{ on: i() <= prefs.size }} />}</For></span>
          <button class="icon" aria-label="A+" disabled={prefs.size === SIZES.length - 1} onClick={() => setPrefs('size', prefs.size + 1)}><span style="font-size:24px">A</span></button>
        </div>
      </Row>
      <Row k="theme"><Segmented label={t('theme')} value={prefs.theme} onChange={(v) => setPrefs('theme', v)} options={[['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]]} /></Row>
      <Row k="language"><Segmented label={t('language')} value={prefs.lang} onChange={(v) => setPrefs('lang', v)} options={[['es', 'Español'], ['en', 'English']]} /></Row>
      <Row k="version"><button class="btn pickv" onClick={() => { p.onClose(); setDialog('ver') }}><bdi>{verName(version(prefs.ver), prefs.lang)}</bdi><Icon n="right" size={18} /></button></Row>
      <Row k="off"><button class="btn pickv" onClick={() => { p.onClose(); setDialog('off') }}>{t('off_get')}<Icon n="get" size={18} /></button></Row>
      <div class="wideonly"><Row k="view"><Segmented label={t('view')} value={prefs.mode} onChange={(v) => setPrefs('mode', v)} options={[['auto', t('auto')], ['book', t('view_book')], ['scroll', t('view_scroll')]]} /></Row></div>
      <div class="set col"><span>{t('layout')}</span><Segmented label={t('layout')} value={prefs.lines} onChange={(v) => setPrefs('lines', v)} options={[['auto', t('auto')], ['verse', t('layout_verse')], ['para', t('layout_para')]]} /></div>
      <Show when={p.reading}><div class="wideonly">
        <Row k="columns"><Segmented label={t('columns')} value={prefs.cols} onChange={(v) => setPrefs('cols', v)} options={[[0, t('auto')], [1, '1'], [2, '2']]} /></Row>
        <div class="set col"><span>{t('motion')}</span><Segmented label={t('motion')} value={prefs.motion} onChange={(v) => setPrefs('motion', v)} options={[['auto', t('auto')], ['full', t('motion_full')], ['simple', t('motion_simple')], ['none', t('motion_none')]]} /></div>
      </div></Show>
    </Dialog>
  )
}
