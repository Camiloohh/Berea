// Panel de estudio: todo lo que rodea a un versículo, sin salir de la página.
import { createEffect, createMemo, createResource, createSignal, For, Match, on, onCleanup, onMount, Show, Switch } from 'solid-js'
import { bookName, fromSpan, label, span, unvid, vid } from '../../shared/refs'
import { LIMITS, type Link, type Post } from '../../shared/types'
import { prefs, setPrefs, textDir, textLang, verName, verShort } from '../lib/prefs'
import { t, type Key } from '../lib/i18n'
import { get, list, noteId, put, type MyLink, type Note } from '../lib/marks'
import { setSaving } from '../lib/notebooks'
import { api, attempt, needUser, user } from '../lib/session'
import { go } from '../lib/router'
import { toast } from '../lib/toast'
import { Cited, RefLink } from '../lib/rich'
import { Failed, Grow, Icon, Loading, pullDown } from '../lib/ui'
import { AmenButton, PostCard } from '../community/Post'
import { crossRefs, gram, interlinear, verses } from './data'
import { differs, Variants, type Touched } from './Forms'
import { panel, sel, selLabel, selRef, setDialog, setLinking, setPanel, setSel, setTalkRev, spot, talkRev, type Sel, type Tab } from './state'
import { VerseText } from './Tip'
import { compared } from './Versions'
import { WordCard } from './Word'
import { view } from '../lib/view'

const Commentaries = view(() => import('../study/Commentary').then((m) => m.Commentaries), true)
const Here = view(() => import('../study/Here').then((m) => m.Here), true)
const Parallel = view(() => import('../study/Gospels').then((m) => m.Parallel), true)
const TABS: [Tab, Key, string][] = [['community', 'tab_community', 'people'], ['refs', 'tab_refs', 'link'], ['compare', 'tab_compare', 'compare'], ['words', 'tab_words', 'abc'], ['note', 'tab_note', 'pen']]

function Community(p: { s: Sel }) {
  const [scope, setScope] = createSignal<'v' | 'c' | 'b'>('v')
  createEffect(on(() => selLabel(p.s), () => setScope('v'), { defer: true }))
  const range = createMemo(() => { const r = selRef(p.s); return span(scope() === 'v' ? r : scope() === 'c' ? { ...r, v1: 0, v2: 0 } : { ...r, c: 0, v1: 0, v2: 0 }) }, undefined, { equals: (a, z) => a.join() === z.join() })
  const [data, { refetch }] = createResource(() => [...range(), talkRev(), user()?.id] as const, ([a, z]) => api<{ posts: Post[]; links: Link[] }>(`/passage?a=${a}&z=${z}`))
  const [text, setText] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const name = () => label(fromSpan(...range()), prefs.lang)
  const send = async () => {
    if (!needUser()) return
    setBusy(true)
    const [a, z] = range()
    const ok = await attempt(() => api('/posts', { type: 'comment', title: '', body: text(), a, z, lang: prefs.lang }))
    setBusy(false)
    if (ok) { setText(''); toast(t('published')); setTalkRev(Date.now()) }
  }
  const main = () => data.latest?.posts.filter((x) => x.main) ?? [], cites = () => data.latest?.posts.filter((x) => !x.main) ?? []
  return (
    <>
      <div class="chips">
        <button aria-pressed={scope() === 'v'} onClick={() => setScope('v')}>{t('scope_verse')}</button>
        <button aria-pressed={scope() === 'c'} onClick={() => setScope('c')}>{t('scope_ch', { n: p.s.c })}</button>
        <button aria-pressed={scope() === 'b'} onClick={() => setScope('b')}>{t('scope_book', { x: bookName(p.s.b, prefs.lang) })}</button>
      </div>
      <div class="quick">
        <Grow label={t('quick_ph', { x: name() })} placeholder={t('quick_ph', { x: name() })} value={text()} onInput={setText} max={LIMITS.body} />
        <div class="row">
          <button class="btn main sm" disabled={busy() || text().trim().length < 2} onClick={send}>{t('send')}</button>
          <button class="btn soft sm" onClick={() => go(`/comunidad/nuevo?a=${range()[0]}&z=${range()[1]}`)}>{t('write_longer')}</button>
        </div>
      </div>
      <Show when={!data.error} fallback={<Failed retry={() => void refetch()} />}>
        <Show when={data.latest} fallback={<Loading />}>
          <Show when={main().length + cites().length} fallback={<p class="dim pad">{t('empty_passage')}</p>}>
            <Show when={main().length}><h3 class="sub">{t('about_this')}</h3><For each={main()}>{(x) => <PostCard post={x} compact />}</For></Show>
            <Show when={cites().length}><h3 class="sub">{t('cites_this')}</h3><For each={cites()}>{(x) => <PostCard post={x} compact />}</For></Show>
          </Show>
        </Show>
      </Show>
    </>
  )
}

function LinkRow(p: { at: [number, number]; to: [number, number]; note: string; children?: any }) {
  return (
    <li class="xr">
      <RefLink r={fromSpan(...p.to)}>{label(fromSpan(...p.to), prefs.lang)}</RefLink>
      <p><VerseText a={p.to[0]} z={p.to[1]} max={3} /></p>
      <Show when={p.note}><p class="xr-n"><Cited text={p.note} /></p></Show>
      {p.children}
    </li>
  )
}
function Refs(p: { s: Sel }) {
  const id = () => vid(p.s.b, p.s.c, p.s.v1), end = () => vid(p.s.b, p.s.c, p.s.v2)
  const hits = (a: number, z: number) => a <= end() && z >= id()
  const mine = () => list<MyLink>('link').filter(([, l]) => hits(l.a1, l.z1) || hits(l.a2, l.z2))
  const other = (l: { a1: number; z1: number; a2: number; z2: number }): [number, number] => (hits(l.a1, l.z1) ? [l.a2, l.z2] : [l.a1, l.z1])
  const [x, { refetch }] = createResource(id, crossRefs)
  const [com] = createResource(() => [id(), end()] as const, ([a, z]) => api<{ links: Link[] }>(`/passage?a=${a}&z=${z}`).then((r) => r.links).catch(() => []))
  const drop = async (key: string, l: MyLink) => {
    put(key, null)
    const pub = com.latest?.find((c) => c.user_id === user()?.id && c.a1 === l.a1 && c.a2 === l.a2)
    if (pub) await attempt(() => api(`/links/${pub.id}`, undefined, 'DELETE'))
  }
  return (
    <>
      <button class="btn wide" onClick={() => { setLinking(p.s); setPanel(null); setSel(null) }}><Icon n="link" size={19} />{t('connect_other')}</button>
      <Show when={mine().length}><h3 class="sub">{t('my_links')}</h3><ul class="plain"><For each={mine()}>{([key, l]) => (
        <LinkRow at={[id(), end()]} to={other(l)} note={l.note}><div class="row"><button class="link" onClick={() => setSaving([{ k: 'l', a1: l.a1, z1: l.z1, a2: l.a2, z2: l.z2, ...(l.note ? { n: l.note } : {}) }])}>{t('nb_save')}</button><button class="link" onClick={() => void drop(key, l)}>{t('delete')}</button></div></LinkRow>
      )}</For></ul></Show>
      <Show when={com.latest?.filter((l) => l.user_id !== user()?.id).length}><h3 class="sub">{t('com_links')}</h3><ul class="plain"><For each={com.latest!.filter((l) => l.user_id !== user()?.id)}>{(l) => (
        <LinkRow at={[id(), end()]} to={other(l)} note={l.note}><div class="row"><small class="dim">{l.author}</small><AmenButton kind="link" id={l.id} n={l.amens} on={!!l.amened} /></div></LinkRow>
      )}</For></ul></Show>
      <Show when={p.s.b >= 40 && p.s.b <= 43}><Parallel id={id()} /></Show>
      <Here id={id()} />
      <Commentaries id={id()} />
      <h3 class="sub">{t('refs_related')}</h3>
      <Show when={!x.error} fallback={<Failed retry={() => void refetch()} />}>
        <Show when={x.latest} fallback={<Loading />}><ul class="plain"><For each={x.latest} fallback={<p class="dim">{t('refs_none')}</p>}>{(r) => <LinkRow at={[id(), end()]} to={r} note="" />}</For></ul></Show>
      </Show>
    </>
  )
}

function Compare(p: { s: Sel }) {
  return (
    <>
      <ul class="plain"><For each={compared()}>{(v) => {
        const [text, { refetch }] = createResource(() => [v.id, selLabel(p.s)] as const, () => verses(v.id, selRef(p.s)))
        return (
          <li class="xr cmp" classList={{ here: v.id === prefs.ver }}>
            <header><button title={t('cmp_read')} onClick={() => setPrefs('ver', v.id)}><b><bdi>{verName(v, prefs.lang)}</bdi></b></button><small>{verShort(v, prefs.lang)}</small>
              <Show when={prefs.cmp.includes(v.id)}><button class="icon" aria-label={t('cmp_drop', { x: verName(v, prefs.lang) })} title={t('cmp_drop', { x: verName(v, prefs.lang) })} onClick={() => setPrefs('cmp', prefs.cmp.filter((x) => x !== v.id))}><Icon n="x" size={17} /></button></Show>
            </header>
            <Show when={!text.error} fallback={<button class="link" onClick={() => void refetch()}>{t('retry')}</button>}>
              <p class="vt" lang={textLang(v.id, p.s.b)} dir={textDir(v.id, p.s.b)}><For each={text()} fallback={<Show when={!text.loading}><span class="dim" lang={prefs.lang} dir="ltr">{t('cmp_absent')}</span></Show>}>{(x) => <><Show when={p.s.v2 > p.s.v1}><sup>{x.v}</sup></Show>{x.text} </>}</For></p>
            </Show>
          </li>
        )
      }}</For></ul>
      <button class="btn wide" onClick={() => setDialog('cmp')}><Icon n="plus" size={19} />{t('cmp_add')}</button>
    </>
  )
}

const MAX_WORDS = 5 // versículos palabra por palabra a la vez
function Words(p: { s: Sel }) {
  // Al tocar una raíz se abre su ficha; «Volver» deshace el camino
  const [trail, setTrail] = createSignal<{ k: string; at?: Touched }[]>([])
  createEffect(on(() => selLabel(p.s), () => setTrail([]), { defer: true }))
  const ids = () => Array.from({ length: Math.min(MAX_WORDS, p.s.v2 - p.s.v1 + 1) }, (_, i) => p.s.v1 + i)
  const [rows, { refetch }] = createResource(() => [p.s.b, p.s.c, ids()] as const, ([b, c, vs]) => Promise.all(vs.map((v) => interlinear(b, c, v))))
  const [forms] = createResource(() => [p.s.b, p.s.c, ids()] as const, ([b, c, vs]) => Promise.all(vs.map((v) => gram(b, c, v))).catch(() => []))
  const ot = () => p.s.b < 40
  return (
    <Show when={trail().at(-1)} keyed fallback={
      <Show when={!rows.error} fallback={<Failed retry={() => void refetch()} />}><Show when={rows.latest} fallback={<Loading />}>
        <Show when={rows.latest!.some((r) => r.length)} fallback={<p class="dim pad">{t('words_none')}</p>}>
          <p class="dim">{t(ot() ? 'words_he' : 'words_el')}</p>
          <For each={rows.latest}>{(row, i) => { const id = vid(p.s.b, p.s.c, ids()[i()]!), g = () => forms()?.[i()], diff = (n: number) => g()?.diffs.find((d) => d.i === n); return <>
            <div class="il" dir={ot() ? 'rtl' : 'ltr'}>
              <Show when={ids().length > 1}><sup>{ids()[i()]}</sup></Show>
              <For each={row}>{(w, n) => (
                <button disabled={!w.s && !g()} classList={{ diff: differs(diff(n())) }} onClick={() => setTrail([{ k: w.s, at: { w, id, i: n(), code: g()?.codes[n()] ?? '', diff: diff(n()) } }])}><b lang={ot() ? 'he' : 'el'}>{w.o}</b><i lang="x-roman" dir="ltr">{w.r}</i><small dir="ltr">{w.g[prefs.lang === 'es' ? 0 : 1] || '·'}</small></button>
              )}</For>
            </div>
            <Show when={!ot()}><Variants row={row} gram={g()} id={id} /></Show>
          </> }}</For>
        </Show>
      </Show></Show>
    }>{(x) => (
      <>
        <button class="btn soft sm" onClick={() => setTrail(trail().slice(0, -1))}><Icon n="left" size={18} />{t(trail().length > 1 ? 'back' : 'all_words')}</button>
        <WordCard k={x.k} touched={x.at} at={span({ ...selRef(p.s), v2: p.s.v1 })} onPick={(k) => setTrail([...trail(), { k }])} />
      </>
    )}</Show>
  )
}

function MyNote(p: { s: Sel }) {
  const id = () => noteId(vid(p.s.b, p.s.c, p.s.v1))
  const [text, setText] = createSignal('')
  const [saved, setSaved] = createSignal(false)
  let timer = 0, pending: (() => void) | null = null
  const flush = () => { clearTimeout(timer); pending?.(); pending = null }
  createEffect(on(id, (k) => { flush(); setText(get<Note>(k)?.text ?? ''); setSaved(false) }))
  onCleanup(flush)
  const type = (v: string) => {
    setText(v); setSaved(false); clearTimeout(timer)
    const k = id(), [a, z] = span(selRef(p.s))
    pending = () => { put(k, v.trim() ? { a, z: Math.max(z, get<Note>(k)?.z ?? 0), text: v } : null); setSaved(true) }
    timer = window.setTimeout(flush, 600)
  }
  return (
    <>
      <Grow label={t('tab_note')} placeholder={t('note_ph')} value={text()} onInput={type} max={20000} rows={8} autofocus />
      <p class="dim" role="status">{saved() ? t('note_saved') : t('note_private')}</p>
      <Show when={/\d/.test(text())}><div class="note-p"><Cited text={text()} /></div></Show>
    </>
  )
}

export function Study() {
  // Sin versículo elegido, el panel habla del primero visible
  const s = createMemo<Sel | null>(() => { const x = sel(), p = spot(); return x ? { b: x.b, c: x.c, v1: x.v1, v2: x.v2 } : p ? { b: p.b, c: unvid(p.id).c, v1: unvid(p.id).v, v2: unvid(p.id).v } : null }, null, { equals: (a, z) => JSON.stringify(a) === JSON.stringify(z) })
  let body!: HTMLDivElement, el!: HTMLElement
  onMount(() => pullDown(el, 860, () => setPanel(null)))
  createEffect(on(panel, () => { body.scrollTop = 0 }))
  return (
    <aside ref={el} class="study" aria-label={s() ? selLabel(s()!) : undefined}>
      <Show when={s()}>{(x) => <>
        <header class="study-h">
          <h2>{selLabel(x())}</h2>
          <button class="btn sm soft nb-b" aria-label={t('nb_save')} title={t('nb_save')} onClick={() => { const [a, z] = span(selRef(x())); setSaving([{ k: 'v', a, z }]) }}><Icon n="notebook" size={19} />{t('nb_one')}</button>
          <button class="icon" aria-label={t('close')} onClick={() => setPanel(null)}><Icon n="x" /></button>
        </header>
        <div class="tabs" role="tablist"><For each={TABS}>{([id, k, icon]) => (
          <button role="tab" aria-selected={panel() === id} onClick={() => setPanel(id)}><Icon n={icon} size={21} /><span>{t(k)}</span></button>
        )}</For></div>
      </>}</Show>
      <div class="study-b" ref={body}>
        <Show when={s()}>{(x) => (
          <Switch>
            <Match when={panel() === 'community'}><Community s={x()} /></Match>
            <Match when={panel() === 'refs'}><Refs s={x()} /></Match>
            <Match when={panel() === 'compare'}><Compare s={x()} /></Match>
            <Match when={panel() === 'words'}><Words s={x()} /></Match>
            <Match when={panel() === 'note'}><MyNote s={x()} /></Match>
          </Switch>
        )}</Show>
      </div>
    </aside>
  )
}
