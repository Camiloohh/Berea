import { createEffect, createSignal, For, on, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { BOOKS } from '../../shared/books'
import { POST_TYPES, type Post, type PostType } from '../../shared/types'
import { t, typeName } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { url } from '../lib/router'
import { api, user } from '../lib/session'
import { Failed, Icon, Loading, Segmented, TYPE_ICON } from '../lib/ui'
import { PostList } from './Post'

/** Lista que va cargando más aportes al llegar al final. */
export function Endless(p: { query: string; empty: JSX.Element }) {
  const [items, setItems] = createSignal<Post[]>([])
  const [next, setNext] = createSignal<string | null>(null)
  const [state, setState] = createSignal<'busy' | 'idle' | 'fail'>('busy')
  let run = 0, end!: HTMLDivElement
  const load = async (cursor?: string) => {
    const mine = ++run
    setState('busy')
    try {
      const r = await api<{ items: Post[]; next: string | null }>(`/posts?${p.query}${cursor ? `&cursor=${cursor}` : ''}`)
      if (mine !== run) return
      setItems(cursor ? [...items(), ...r.items] : r.items); setNext(r.next); setState('idle')
    } catch { if (mine === run) setState('fail') }
  }
  createEffect(on(() => [p.query, user()?.id], () => { setItems([]); setNext(null); void load() }))
  onMount(() => {
    const io = new IntersectionObserver((e) => { if (e[0]!.isIntersecting && next() && state() === 'idle') void load(next()!) }, { rootMargin: '600px' })
    io.observe(end)
    onCleanup(() => io.disconnect())
  })
  return (
    <>
      <Show when={items().length || state() === 'idle'}><PostList items={items()} empty={p.empty} /></Show>
      <Show when={state() === 'busy'}><Loading /></Show>
      <Show when={state() === 'fail'}><Failed retry={() => void load(next() ?? undefined)} /></Show>
      <div ref={end} />
    </>
  )
}

export default function Feed() {
  const [type, setType] = createSignal<PostType | ''>('')
  const [sort, setSort] = createSignal<'new' | 'top'>('new')
  const [bookN, setBook] = createSignal(+(url().searchParams.get('book') ?? 0))
  const [q, setQ] = createSignal('')
  const [late, setLate] = createSignal('')
  let timer = 0
  const query = () => new URLSearchParams({ sort: sort(), ...(type() && { type: type() }), ...(bookN() && { book: String(bookN()) }), ...(late() && { q: late() }) }).toString()
  return (
    <main class="page narrow">
      <header class="top">
        <div><h1>{t('feed_title')}</h1><p class="dim">{t('feed_sub')}</p></div>
        <a class="btn" href="/grupos"><Icon n="group" size={20} />{t('gr')}</a>
        <a class="btn main" href="/comunidad/nuevo"><Icon n="plus" size={20} />{t('new_post')}</a>
      </header>
      <div class="find slim"><Icon n="search" size={20} /><input type="search" value={q()} placeholder={t('feed_search')} aria-label={t('feed_search')} onInput={(e) => { setQ(e.currentTarget.value); clearTimeout(timer); timer = window.setTimeout(() => setLate(q().trim()), 350) }} /></div>
      <div class="chips scroll">
        <button aria-pressed={!type()} onClick={() => setType('')}>{t('all')}</button>
        <For each={POST_TYPES}>{(k) => <button aria-pressed={type() === k} onClick={() => setType(k)}><Icon n={TYPE_ICON[k]} size={17} />{typeName(k)}</button>}</For>
      </div>
      <div class="row between">
        <Segmented label={t('sort_new')} value={sort()} onChange={setSort} options={[['new', t('sort_new')], ['top', t('sort_top')]]} />
        <select class="field sel" aria-label={t('any_book')} value={bookN()} onChange={(e) => setBook(+e.currentTarget.value)}><option value="0">{t('any_book')}</option><For each={BOOKS}>{(b) => <option value={b.n} selected={b.n === bookN()}>{b[prefs.lang]}</option>}</For></select>
      </div>
      <Endless query={query()} empty={t('feed_empty')} />
    </main>
  )
}
