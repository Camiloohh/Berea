import { createResource, createSignal, For, Match, Show, Switch } from 'solid-js'
import { fromSpan, label, unvid } from '../../shared/refs'
import { verses } from '../bible/data'
import { idLabel } from '../bible/state'
import { VerseText } from '../bible/Tip'
import { Endless } from '../community/Feed'
import { t, type Key } from '../lib/i18n'
import { list, updatedAt, type Highlight, type MyLink, type Note } from '../lib/marks'
import { prefs } from '../lib/prefs'
import { setSaving, type Piece as NbPiece } from '../lib/notebooks'
import { Cited, RefLink } from '../lib/rich'
import { go, url } from '../lib/router'
import { setAskLogin, user } from '../lib/session'
import { Icon, Segmented } from '../lib/ui'
import { notesDoc } from '../study/doc'
import { ExportDialog } from '../study/Export'
import { Shelf } from '../study/Notebook'

const Keep = (p: { x: NbPiece }) => <button class="link keep" onClick={() => setSaving([p.x])}>{t('nb_save')}</button>

function Piece(p: { h: Highlight }) {
  const [text] = createResource(() => [p.h, prefs.ver] as const, async ([h, ver]) => {
    const u = unvid(h.v), [x] = await verses(h.ver ?? ver, { b: u.b, c: u.c, v1: u.v, v2: u.v })
    return h.s === undefined ? x?.text : x?.text.slice(h.s, h.e)
  })
  return <mark class={`c${p.h.c}`}>{text.error ? '…' : text()}</mark>
}
const TABS = ['nb', 'hl', 'notes', 'links', 'posts', 'saved'] as const
const TOOLS: [string, Key, string][] = [['/planes', 'pl', 'plan'], ['/evangelios', 'gsp', 'compare'], ['/apocalipsis', 'rev', 'link'], ['/posturas', 'vw', 'views'], ['/arbol', 'tr', 'tree'], ['/linea-de-tiempo', 'tl', 'time'], ['/mapas', 'mp', 'map']]
export default function Mine() {
  const tab = () => TABS.find((x) => x === url().searchParams.get('t')) ?? 'nb'
  const [out, setOut] = createSignal(false)
  const [n, setN] = createSignal(40)
  const byNew = <T,>(kind: string) => list<T>(kind).sort((a, z) => updatedAt(z[0]) - updatedAt(a[0]))
  const Empty = (p: { text: string }) => <div class="empty"><p>{p.text}</p><a class="btn main" href="/biblia">{t('open_bible')}</a></div>
  const More = (p: { total: number }) => <Show when={p.total > n()}><button class="btn wide" onClick={() => setN(n() + 60)}>{t('more')}</button></Show>
  return (
    <main class="page narrow">
      <header class="top"><div><h1>{t('study')}</h1><p class="dim">{user() ? t('sync_on') : <>{t('sync_off')} <button class="link" onClick={() => setAskLogin(true)}>{t('login')}</button></>}</p></div></header>
      <Segmented label={t('study')} value={tab()} onChange={(v) => { go(v === 'nb' ? '/mi-estudio' : `/mi-estudio?t=${v}`, true); setN(40) }} options={[['nb', t('nb_all')], ['hl', t('mine_hl')], ['notes', t('mine_notes')], ['links', t('mine_links')], ['posts', t('mine_posts')], ['saved', t('mine_saved')]]} />
      <Switch>
        <Match when={tab() === 'nb'}><Shelf /><section class="more-s"><h2>{t('tools')}</h2><div><For each={TOOLS}>{([href, k, icon]) => <a class="card" href={href}><Icon n={icon} />{t(k)}</a>}</For></div></section></Match>
        <Match when={tab() === 'hl'}>
          <ul class="plain rows"><For each={byNew<Highlight>('hl').slice(0, n())} fallback={<Empty text={t('mine_empty_hl')} />}>{([, h]) => <li class="card"><RefLink r={fromSpan(h.v, h.v)}>{idLabel(h.v)}</RefLink><p><Piece h={h} /></p><Keep x={{ k: 'v', a: h.v, z: h.v }} /></li>}</For></ul>
          <More total={list('hl').length} />
        </Match>
        <Match when={tab() === 'notes'}>
          <Show when={list('note').length}><button class="btn soft sm" onClick={() => setOut(true)}><Icon n="doc" size={18} />{t('export')}</button></Show>
          <ul class="plain rows"><For each={byNew<Note>('note').slice(0, n())} fallback={<Empty text={t('mine_empty_notes')} />}>{([, x]) => <li class="card"><RefLink r={fromSpan(x.a, x.z)}>{label(fromSpan(x.a, x.z), prefs.lang)}</RefLink><p class="pre"><Cited text={x.text} /></p><Keep x={{ k: 'v', a: x.a, z: x.z, n: x.text }} /></li>}</For></ul>
          <More total={list('note').length} />
        </Match>
        <Match when={tab() === 'links'}>
          <ul class="plain rows"><For each={byNew<MyLink>('link').slice(0, n())} fallback={<Empty text={t('mine_empty_links')} />}>{([, l]) => (
            <li class="card pair"><div><RefLink r={fromSpan(l.a1, l.z1)}>{label(fromSpan(l.a1, l.z1), prefs.lang)}</RefLink><p><VerseText a={l.a1} z={l.z1} max={2} /></p></div><Icon n="link" /><div><RefLink r={fromSpan(l.a2, l.z2)}>{label(fromSpan(l.a2, l.z2), prefs.lang)}</RefLink><p><VerseText a={l.a2} z={l.z2} max={2} /></p></div><Show when={l.note}><p class="xr-n"><Cited text={l.note} /></p></Show><Keep x={{ k: 'l', a1: l.a1, z1: l.z1, a2: l.a2, z2: l.z2, ...(l.note ? { n: l.note } : {}) }} /></li>
          )}</For></ul>
          <More total={list('link').length} />
        </Match>
        <Match when={!user()}><div class="empty"><p>{t('login_sub')}</p><button class="btn main" onClick={() => setAskLogin(true)}>{t('login')}</button></div></Match>
        <Match when={tab() === 'posts'}><Endless query={`user=${user()!.id}`} empty={t('mine_empty_posts')} /></Match>
        <Match when={tab() === 'saved'}><Endless query="saved=1" empty={t('mine_empty_saved')} /></Match>
      </Switch>
      <Show when={out()}><ExportDialog make={notesDoc} onClose={() => setOut(false)} /></Show>
    </main>
  )
}
