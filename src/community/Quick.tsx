// Compositor del inicio: escribir y publicar sin salir de la página, como en una red social.
import { createEffect, createMemo, createSignal, For, on, Show } from 'solid-js'
import { findRefs, fromSpan, label, span, uniqueRefs } from '../../shared/refs'
import { LIMITS, type PostType } from '../../shared/types'
import { setTalkRev } from '../bible/state'
import { VerseText } from '../bible/Tip'
import { t, typeName, type Key } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { api, attempt, needUser, user } from '../lib/session'
import { toast } from '../lib/toast'
import { Avatar, Grow, Icon, TYPE_ICON } from '../lib/ui'

const KINDS = ['idea', 'question', 'testimony', 'revelation'] as const
export type Kind = (typeof KINDS)[number]
export interface QuickApi { start: (type: Kind, passage?: [number, number]) => void }

export function Quick(p: { ref: (x: QuickApi) => void; onDone: () => void }) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem('quick') ?? 'null') as { type: Kind; text: string; at: [number, number] | null } | null } catch { return null } })()
  const [type, setType] = createSignal<Kind>(saved?.type ?? 'idea')
  const [text, setText] = createSignal(saved?.text ?? '')
  const [at, setAt] = createSignal<[number, number] | null>(saved?.at ?? null)
  const [busy, setBusy] = createSignal(false)
  let area!: HTMLTextAreaElement
  p.ref({ start: (k, passage) => { setType(k); if (passage) setAt(passage); area.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); area.focus({ preventScroll: true }) } })
  // Entrar con Google recarga la página: lo escrito espera a la vuelta
  createEffect(on([type, text, at], () => { if (text().trim()) localStorage.setItem('quick', JSON.stringify({ type: type(), text: text(), at: at() })); else localStorage.removeItem('quick') }, { defer: true }))
  const cited = createMemo(() => uniqueRefs(findRefs(text()).map((f) => f.ref)))
  // Sin pasaje elegido, el primero que se cite encabeza el aporte
  const passage = createMemo(() => at() ?? (cited()[0] ? span(cited()[0]!) : null), undefined, { equals: (a, z) => a?.join() === z?.join() })
  const send = async (e: Event) => {
    e.preventDefault()
    if (!needUser()) return
    setBusy(true)
    const [a, z] = passage() ?? [null, null]
    const ok = await attempt(() => api('/posts', { type: type(), title: '', body: text(), a, z, lang: prefs.lang }))
    setBusy(false)
    if (!ok) return
    setText(''); setAt(null); setTalkRev(Date.now()); toast(t('published')); p.onDone()
  }
  return (
    <form class="qk card" onSubmit={send}>
      <div class="qk-t">
        <Show when={user()} fallback={<span class="av none"><Icon n="user" size={20} /></span>}>{(u) => <Avatar id={u().id} name={u().name} size={42} />}</Show>
        <Grow ref={(el) => (area = el)} label={t(`q_${type()}` as Key)} placeholder={t(`q_${type()}` as Key)} value={text()} onInput={setText} max={LIMITS.body} rows={1} />
      </div>
      <Show when={passage()} keyed>{(x) => (
        <blockquote class="pq"><b>{label(fromSpan(...x), prefs.lang)}</b><Show when={x[0] % 1000}><VerseText a={x[0]} z={x[1]} max={3} /></Show>
          <Show when={at()}><button type="button" class="icon" aria-label={t('q_unlink')} title={t('q_unlink')} onClick={() => setAt(null)}><Icon n="x" size={18} /></button></Show></blockquote>
      )}</Show>
      <div class="qk-b">
        <div class="qk-k" role="radiogroup" aria-label={t('compose_title')}><For each={KINDS}>{(k) => <button type="button" role="radio" aria-checked={type() === k} onClick={() => { setType(k); area.focus() }}><Icon n={TYPE_ICON[k]} size={18} /><span>{typeName(k as PostType)}</span></button>}</For>
          <a href="/comunidad/nuevo?type=teaching" title={t('q_long')}><Icon n="cap" size={18} /><span>{t('q_long')}</span></a></div>
        <Show when={text().trim()}><button class="btn main sm" disabled={busy() || text().trim().length < 2}>{t('send')}</button></Show>
      </div>
    </form>
  )
}
