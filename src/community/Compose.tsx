import { createEffect, createMemo, createSignal, For, on, onCleanup, onMount, Show } from 'solid-js'
import { findRefs, fromSpan, label, parseQuery, span, uniqueRefs, type Ref } from '../../shared/refs'
import { LIMITS, POST_TYPES, TITLED, type Post, type PostType } from '../../shared/types'
import { t, typeHint, typeName } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { RefLink } from '../lib/rich'
import { go, url } from '../lib/router'
import { api, attempt, needUser } from '../lib/session'
import { toast } from '../lib/toast'
import { Dialog, Grow, Icon, TYPE_ICON } from '../lib/ui'
import { VerseText } from '../bible/Tip'
import { setTalkRev } from '../bible/state'

/** Campo que entiende una cita escrita a mano y muestra el texto para confirmarla. */
function CiteField(p: { value: Ref | null; onChange: (r: Ref | null) => void; id: string; autofocus?: boolean }) {
  const [text, setText] = createSignal(p.value ? label(p.value, prefs.lang) : '')
  createEffect(on(() => p.value, (v) => { if (v && !text()) setText(label(v, prefs.lang)) }, { defer: true }))
  return (
    <>
      <input id={p.id} class="field" value={text()} placeholder={t('f_passage_ph')} autocomplete="off" autofocus={p.autofocus} onInput={(e) => { setText(e.currentTarget.value); p.onChange(parseQuery(text()) ?? null) }} />
      <Show when={p.value} fallback={<Show when={text().trim().length > 2}><small class="dim">{t('bad_ref')}</small></Show>}>{(r) => <blockquote class="vq"><b>{label(r(), prefs.lang)}</b><Show when={r().v1}><VerseText a={span(r())[0]} z={span(r())[1]} max={4} /></Show></blockquote>}</Show>
    </>
  )
}

export default function Compose() {
  const q = url().searchParams
  const edit = +(q.get('edit') ?? 0)
  const draftKey = 'draft'
  const saved = (() => { try { return JSON.parse(localStorage.getItem(draftKey) ?? 'null') as { type: PostType; title: string; body: string; word: string; ref: Ref | null } | null } catch { return null } })()
  const fresh = q.has('a') || q.has('type')
  const use = !edit && !fresh ? saved : null
  const [type, setType] = createSignal<PostType>((q.get('type') as PostType) || use?.type || (q.has('a') ? 'teaching' : 'idea'))
  const [title, setTitle] = createSignal(use?.title ?? '')
  const [body, setBody] = createSignal(use?.body ?? '')
  const [word, setWord] = createSignal(q.get('word') ?? use?.word ?? '')
  const [ref, setRef] = createSignal<Ref | null>(q.has('a') ? fromSpan(+q.get('a')!, +q.get('z')!) : use?.ref ?? null)
  const [strong, setStrong] = createSignal(q.get('strong'))
  const [busy, setBusy] = createSignal(false)
  const [insert, setInsert] = createSignal(false)
  const [cite, setCite] = createSignal<Ref | null>(null)
  const [draft, setDraft] = createSignal(false)
  let area!: HTMLTextAreaElement, timer = 0
  onMount(async () => {
    if (!edit) return
    const r = await attempt(() => api<{ post: Post }>(`/posts/${edit}`))
    if (!r) return
    const x = r.post
    setType(x.type); setTitle(x.title); setBody(x.body); setWord(x.word ?? ''); setStrong(x.strong); if (x.a) setRef(fromSpan(x.a, x.z!))
  })
  // El borrador se guarda solo: nadie pierde una prédica por cerrar la pestaña
  createEffect(on([type, title, body, word, ref], () => {
    if (edit) return
    clearTimeout(timer); setDraft(false)
    timer = window.setTimeout(() => { if (!body().trim() && !title().trim()) return; localStorage.setItem(draftKey, JSON.stringify({ type: type(), title: title(), body: body(), word: word(), ref: ref() })); setDraft(true) }, 700)
  }, { defer: true }))
  onCleanup(() => clearTimeout(timer))
  const found = createMemo(() => uniqueRefs(findRefs(`${title()}\n${body()}`).map((f) => f.ref)))
  const short = () => !TITLED.includes(type())
  const ready = () => body().trim().length >= (short() ? 2 : 10) && (short() || title().trim().length >= 3) && (type() !== 'word' || word().trim().length > 1) && (type() !== 'comment' || !!ref())
  /** Envuelve la selección o antepone un prefijo a la línea. */
  const wrap = (kind: 'bold' | 'heading' | 'quote' | 'list') => {
    const { selectionStart: a, selectionEnd: z, value: v } = area
    if (kind === 'bold') area.setRangeText(`**${v.slice(a, z) || t('bold').toLowerCase()}**`, a, z, 'end')
    else {
      const from = v.lastIndexOf('\n', a - 1) + 1, mark = { heading: '## ', quote: '> ', list: '- ' }[kind]
      area.setRangeText(v.slice(from, z).split('\n').map((l) => mark + l.replace(/^(## |> |- )/, '')).join('\n'), from, z, 'end')
    }
    setBody(area.value); area.focus()
  }
  const putCite = () => {
    const r = cite(); if (!r) return
    setInsert(false); setCite(null)
    const a = area.selectionStart, pre = a && !/\s|\($/.test(area.value[a - 1]!) ? ' ' : ''
    area.setRangeText(pre + label(r, prefs.lang) + ' ', a, area.selectionEnd, 'end')
    setBody(area.value); area.focus()
  }
  const send = async (e: Event) => {
    e.preventDefault()
    if (!needUser()) return
    setBusy(true)
    const [a, z] = ref() ? span(ref()!) : [null, null]
    const data = { type: type(), title: title(), body: body(), word: word(), strong: strong(), a, z, lang: prefs.lang }
    const r = await attempt(() => (edit ? api<{ id: number }>(`/posts/${edit}`, data, 'PUT') : api<{ id: number }>('/posts', data)))
    setBusy(false)
    if (!r) return
    clearTimeout(timer)
    if (!edit) localStorage.removeItem(draftKey)
    setTalkRev(Date.now())
    toast(t('published'))
    go(`/aporte/${r.id}`, true)
  }
  return (
    <main class="page narrow">
      <h1>{t(edit ? 'compose_edit' : 'compose_title')}</h1>
      <form class="form" onSubmit={send}>
        <div class="types" role="radiogroup" aria-label={t('compose_title')}>
          <For each={POST_TYPES}>{(k) => <button type="button" role="radio" aria-checked={type() === k} onClick={() => setType(k)}><Icon n={TYPE_ICON[k]} /><b>{typeName(k)}</b><small>{typeHint(k)}</small></button>}</For>
        </div>
        <Show when={type() === 'word'}><p class="dim">{t('word_wait_hint')}</p><label><span>{t('f_word')}</span><input class="field" value={word()} maxLength={LIMITS.word} placeholder={t('f_word_ph')} onInput={(e) => setWord(e.currentTarget.value)} /></label></Show>
        <div class="lab"><label for="passage">{t(type() === 'comment' ? 'f_passage' : 'f_passage_opt')}</label><CiteField id="passage" value={ref()} onChange={setRef} /></div>
        <label><span>{t(short() ? 'f_title_opt' : 'f_title')}</span><input class="field" value={title()} maxLength={LIMITS.title} onInput={(e) => setTitle(e.currentTarget.value)} /></label>
        <div class="lab">
          <span>{t('f_body')}</span>
          <div class="tools">
            <button type="button" class="btn soft sm" onClick={() => setInsert(true)}><Icon n="book" size={19} />{t('insert_ref')}</button>
            <button type="button" class="btn soft sm" onClick={() => wrap('bold')}><b>{t('bold')}</b></button>
            <button type="button" class="btn soft sm" onClick={() => wrap('heading')}>{t('heading')}</button>
            <button type="button" class="btn soft sm" onClick={() => wrap('list')}><Icon n="list" size={19} />{t('list')}</button>
          </div>
          <Grow ref={(el) => (area = el)} label={t('f_body')} placeholder={t('body_ph')} value={body()} onInput={setBody} max={LIMITS.body} rows={9} />
        </div>
        <Show when={found().length}><div class="found"><b>{t('detected')}</b><p><For each={found()}>{(r) => <RefLink r={r}>{label(r, prefs.lang)}</RefLink>}</For></p><small class="dim">{t('detected_hint')}</small></div></Show>
        <div class="row between"><small class="dim" role="status">{draft() ? t('draft_saved') : ''}</small><button class="btn main" disabled={busy() || !ready()}>{t(edit ? 'save' : 'send')}</button></div>
      </form>
      <Show when={insert()}><Dialog title={t('insert_ref')} onClose={() => setInsert(false)}>
        <form class="form" onSubmit={(e) => { e.preventDefault(); putCite() }}><CiteField id="cite" autofocus value={cite()} onChange={setCite} /><div class="row end"><button class="btn main" disabled={!cite()}>{t('insert_ref')}</button></div></form>
      </Dialog></Show>
    </main>
  )
}
