// Un cuaderno: pasajes, palabras, conexiones y textos propios, en el orden que cada quien quiera.
import { batch, createEffect, createMemo, createResource, createSignal, For, Match, on, onCleanup, Show, Switch } from 'solid-js'
import { findRefs, fromSpan, label, parseQuery, span } from '../../shared/refs'
import { setDialog } from '../bible/state'
import { VerseText } from '../bible/Tip'
import { t, tn } from '../lib/i18n'
import { get, put } from '../lib/marks'
import { add, create, dropNotebook, itemIds, nbKey, nbPath, notebooks, place, setText, type Item, type Notebook } from '../lib/notebooks'
import { prefs, verShort, version } from '../lib/prefs'
import { Cited, RefLink, Rich } from '../lib/rich'
import { go, path } from '../lib/router'
import { setAskLogin, user } from '../lib/session'
import { toast } from '../lib/toast'
import { Confirm, Grow, Icon } from '../lib/ui'
import { notebookDoc, wordInfo } from './doc'
import { ExportDialog } from './Export'

/** Lista de cuadernos, dentro de «Mi estudio». */
export function Shelf() {
  const [title, setTitle] = createSignal('')
  const all = createMemo(notebooks)
  const make = (e: Event) => { e.preventDefault(); if (title().trim()) go(nbPath(create(title()))) }
  return (
    <>
      <Show when={!all().length}><div class="empty slim"><Icon n="notebook" size={34} /><p>{t('nb_empty')}</p></div></Show>
      <form class="nb-new" onSubmit={make}>
        <input class="field" value={title()} maxLength={120} placeholder={t('nb_title_ph')} aria-label={t('nb_new')} onInput={(e) => setTitle(e.currentTarget.value)} />
        <button class="btn main" disabled={!title().trim()}>{t('nb_create')}</button>
      </form>
      <div class="nb-pick"><For each={all()}>{(x) => <a href={nbPath(x.id)}><Icon n="notebook" /><span><b>{x.t}</b><small>{tn(x.n, 'nb_n1', 'nb_n')}</small></span><Icon n="right" size={18} /></a>}</For></div>
    </>
  )
}

const refName = (a: number, z = a) => label(fromSpan(a, z), prefs.lang)
const Passage = (p: { a: number; z: number }) => <div class="nb-v"><RefLink r={fromSpan(p.a, p.z)}>{refName(p.a, p.z)}</RefLink><p><VerseText a={p.a} z={p.z} max={8} /></p></div>
function Word(p: { s: string; a?: number }) {
  const [w] = createResource(() => [p.s, prefs.lang] as const, ([s]) => wordInfo(s))
  return (
    <Show when={!w.error} fallback={<p class="dim">{t('offline')}</p>}><Show when={w()}>{(x) => (
      <div class="word nb-w">
        <h3 lang={x().lang} dir="auto">{x().l}</h3>
        <p><b lang="x-roman">{x().r}</b> <span>{x().g}</span></p>
        <Show when={x().origin}><p><Cited text={x().origin} /></p></Show>
        <Show when={p.a}><small><RefLink r={fromSpan(p.a!, p.a!)}>{refName(p.a!)}</RefLink></small></Show>
      </div>
    )}</Show></Show>
  )
}
/** Lo que se escribe se guarda solo; al salir del campo queda con formato y las citas enlazadas. */
function Memo(p: { id: string; editing: boolean; done: () => void; label: string }) {
  const [v, setV] = createSignal(get<Item>(p.id)?.n ?? '')
  createEffect(on(() => p.editing, (is) => { if (is) setV(get<Item>(p.id)?.n ?? '') }))
  let timer = 0
  const save = () => { clearTimeout(timer); if (p.editing) setText(p.id, v()) }
  onCleanup(save)
  return (
    <Show when={p.editing} fallback={<Show when={get<Item>(p.id)?.n}>{(n) => <Rich text={n()} />}</Show>}>
      <div class="nb-e" onFocusOut={save}>
        <Grow label={p.label} placeholder={p.label} value={v()} max={20000} rows={3} ref={(el) => queueMicrotask(() => { el.focus(); el.setSelectionRange(v().length, v().length) })} onInput={(x) => { setV(x); clearTimeout(timer); timer = window.setTimeout(save, 600) }} />
        <div class="row between"><small class="dim">{t('nb_format')}</small><button class="btn sm main" onClick={() => { save(); p.done() }}>{t('done')}</button></div>
      </div>
    </Show>
  )
}

export default function NotebookPage() {
  const nb = path().split('/')[3]!
  const book = () => get<Notebook>(nbKey(nb))
  const ids = createMemo(() => itemIds(nb), undefined, { equals: (a, z) => a.join() === z.join() })
  const [editing, setEditing] = createSignal<string | null>(null)
  const [open, setOpen] = createSignal<string | null>(null) // pieza con sus opciones a la vista
  const [ask, setAsk] = createSignal<'drop' | 'export' | null>(null)
  const [q, setQ] = createSignal('')
  let listEl!: HTMLOListElement

  const more = (e: Event) => {
    e.preventDefault()
    const found = findRefs(q()).map((f) => f.ref), one = parseQuery(q()), refs = (found.length ? found : one ? [one] : []).filter((r) => r.c)
    if (!refs.length) { toast(t('bad_ref')); return }
    const fresh = add(nb, refs.map((r) => { const [a, z] = span(r); return { k: 'v' as const, a, z } }))
    if (!fresh.length) toast(t('nb_already', { x: book()!.t }))
    setQ('')
  }
  const text = () => { const [id] = add(nb, [{ k: 't' }]); setEditing(id!) }
  const drop = (id: string) => { const old = get<Item>(id); put(id, null); setOpen(null); toast(t('deleted'), { label: t('undo'), run: () => put(id, old) }) }
  const finish = (id: string) => { setEditing(null); const x = get<Item>(id); if (x?.k === 't' && !x.n) put(id, null) }
  const shift = (id: string, by: number) => { const i = ids().indexOf(id), to = i + by; if (to >= 0 && to < ids().length) place(nb, id, to) }

  // Arrastrar: las demás piezas se apartan y el orden cambia al soltar
  const drag = (e: PointerEvent, id: string) => {
    if (e.button) return
    e.preventDefault()
    const els = [...listEl.children] as HTMLElement[], from = ids().indexOf(id), me = els[from]!, gap = 12
    const box = els.map((x) => { const r = x.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height } }), y0 = e.clientY + scrollY
    let to = from, y = e.clientY, raf = 0
    me.classList.add('drag'); listEl.classList.add('dragging')
    const draw = () => {
      const edge = 90, dy = y < edge + 60 ? -(edge + 60 - y) / 7 : y > innerHeight - edge ? (y - innerHeight + edge) / 7 : 0
      if (dy) scrollBy(0, dy)
      const d = y + scrollY - y0, mid = box[from]!.top + box[from]!.h / 2 + d
      to = box.filter((b, i) => i !== from && b.top + b.h / 2 < mid).length
      me.style.transform = `translateY(${d}px)`
      els.forEach((x, i) => { if (i !== from) x.style.transform = i > from && i <= to ? `translateY(${-box[from]!.h - gap}px)` : i < from && i >= to ? `translateY(${box[from]!.h + gap}px)` : '' })
      raf = requestAnimationFrame(draw)
    }
    const move = (v: PointerEvent) => { y = v.clientY }
    const end = (v: PointerEvent) => {
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end)
      els.forEach((x) => { x.style.transform = '' }); me.classList.remove('drag'); listEl.classList.remove('dragging')
      if (v.type === 'pointerup' && to !== from) place(nb, id, to)
    }
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end)
    raf = requestAnimationFrame(draw)
  }
  const keys = (e: KeyboardEvent, id: string) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    const el = e.currentTarget as HTMLElement
    shift(id, e.key === 'ArrowUp' ? -1 : 1); el.focus()
  }

  return (
    <main class="page narrow nbk">
      <a class="btn soft sm" href="/mi-estudio"><Icon n="left" size={18} />{t('nb_all')}</a>
      <Show when={book()} fallback={<div class="empty"><p>{t('nb_gone')}</p><Show when={!user()}><button class="btn main" onClick={() => setAskLogin(true)}>{t('login')}</button></Show></div>}>
        <header class="nb-h">
          <input class="nb-t" value={book()!.t} maxLength={120} aria-label={t('f_title')} onChange={(e) => { const x = e.currentTarget.value.trim(); if (x) put(nbKey(nb), { t: x }); else e.currentTarget.value = book()!.t }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
          <div class="row">
            <Show when={ids().length}><button class="btn sm" onClick={() => setAsk('export')}><Icon n="doc" size={20} />{t('exp')}</button></Show>
            <button class="btn sm" aria-label={`${t('version')}: ${verShort(version(prefs.ver), prefs.lang)}`} onClick={() => setDialog('ver')}><Icon n="book" size={20} />{verShort(version(prefs.ver), prefs.lang)}</button>
          </div>
        </header>
        <Show when={!ids().length}><p class="dim">{t('nb_start')}</p></Show>
        <ol class="plain nb-l" ref={listEl}><For each={ids()}>{(id) => {
          const x = () => get<Item>(id), edit = () => { batch(() => { setOpen(null); setEditing(id) }) }
          const title = () => { const i = x(); return !i ? '' : i.k === 'v' ? refName(i.a, i.z) : i.k === 'l' ? `${refName(i.a1, i.z1)} – ${refName(i.a2, i.z2)}` : i.k === 'w' ? t('f_word') : t('f_body') }
          return (
            <li class="card" classList={{ plainer: x()?.k === 't' }}>
              <div class="nb-x">
                <button class="icon grip" aria-label={t('nb_move', { x: title() })} title={t('nb_move_hint')} onPointerDown={(e) => drag(e, id)} onKeyDown={(e) => keys(e, id)}><Icon n="grip" size={20} /></button>
                <button class="icon" aria-label={`${t('options')}: ${title()}`} aria-expanded={open() === id} onClick={() => setOpen(open() === id ? null : id)}><Icon n="dots" size={20} /></button>
              </div>
              <Switch>
                <Match when={x()?.k === 'v' && (x() as Item & { k: 'v' })}>{(v) => <Passage a={v().a} z={v().z} />}</Match>
                <Match when={x()?.k === 'w' && (x() as Item & { k: 'w' })}>{(v) => <Word s={v().s} a={v().a} />}</Match>
                <Match when={x()?.k === 'l' && (x() as Item & { k: 'l' })}>{(v) => <div class="nb-2"><Passage a={v().a1} z={v().z1} /><Icon n="link" size={20} /><Passage a={v().a2} z={v().z2} /></div>}</Match>
              </Switch>
              <Memo id={id} editing={editing() === id} done={() => finish(id)} label={t(x()?.k === 't' ? 'nb_text_ph' : 'nb_note_ph')} />
              <Show when={open() === id}><div class="nb-o">
                <button class="btn sm soft" onClick={edit}><Icon n="pen" size={18} />{t(x()?.k === 't' ? 'edit' : 'nb_comment')}</button>
                <button class="btn sm soft" disabled={ids()[0] === id} onClick={() => shift(id, -1)}><Icon n="up" size={18} />{t('nb_up')}</button>
                <button class="btn sm soft" disabled={ids().at(-1) === id} onClick={() => shift(id, 1)}><Icon n="down" size={18} />{t('nb_down')}</button>
                <button class="btn sm soft" onClick={() => drop(id)}><Icon n="trash" size={18} />{t('nb_out')}</button>
              </div></Show>
            </li>
          )
        }}</For></ol>
        <section class="nb-add">
          <form class="nb-new" onSubmit={more}>
            <input class="field" value={q()} placeholder={t('nb_ref_ph')} aria-label={t('nb_ref')} onInput={(e) => setQ(e.currentTarget.value)} />
            <button class="btn main" disabled={!q().trim()}>{t('nb_add')}</button>
          </form>
          <button class="btn wide" onClick={text}><Icon n="pen" size={19} />{t('nb_text')}</button>
          <p class="dim">{t('nb_how')}</p>
        </section>
        <button class="link bad nb-del" onClick={() => setAsk('drop')}>{t('nb_drop')}</button>
        <Show when={ask() === 'drop'}><Confirm text={t('nb_drop_q', { x: book()!.t })} ok={t('nb_drop')} onClose={() => setAsk(null)} onOk={() => { dropNotebook(nb); go('/mi-estudio', true); toast(t('deleted')) }} /></Show>
        <Show when={ask() === 'export'}><ExportDialog make={() => notebookDoc(nb)} onClose={() => setAsk(null)} /></Show>
      </Show>
    </main>
  )
}
