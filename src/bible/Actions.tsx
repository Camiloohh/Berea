import { createEffect, createSignal, For, on, Show } from 'solid-js'
import { label, parseQuery, span, vid, type Ref } from '../../shared/refs'
import { prefs, setPrefs } from '../lib/prefs'
import { t, type Key } from '../lib/i18n'
import { chapterMarks, paint, put, undo, undoable } from '../lib/marks'
import { api, attempt, needUser, user } from '../lib/session'
import { toast } from '../lib/toast'
import { Dialog, Grow, Icon } from '../lib/ui'
import { clip, quote, shareSel } from './clip'
import { linking, linkTo, panel, sel, selLabel, selRef, setLinking, setLinkTo, setPanel, setSel } from './state'
import { pen, setPen, toParts } from './pen'
import { VerseText } from './Tip'

function LinkDialog(p: { to: Ref; onClose: () => void }) {
  const from = linking()!
  const [note, setNote] = createSignal('')
  const [pub, setPub] = createSignal(!!user())
  const [a1, z1] = span(selRef(from)), [a2, z2] = span(p.to.v1 ? p.to : { ...p.to, v1: 1, v2: 1 })
  const save = async () => {
    if (pub()) {
      if (!needUser()) return
      if (!(await attempt(() => api('/links', { a1, z1, a2, z2, note: note() })))) return
    }
    put(`link:${a1}.${a2}`, { a1, z1, a2, z2, note: note().trim(), pub: pub() ? 1 : 0 })
    toast(t('link_saved'))
    p.onClose()
    setLinking(null)
    setSel(from); setPanel('refs')
  }
  return (
    <Dialog title={t('link_title')} onClose={p.onClose}>
      <blockquote class="vq"><b>{selLabel(from)}</b><VerseText a={a1} z={z1} max={3} /></blockquote>
      <div class="join"><Icon n="link" /></div>
      <blockquote class="vq"><b>{label(p.to, prefs.lang)}</b><VerseText a={a2} z={z2} max={3} /></blockquote>
      <Grow label={t('link_why')} placeholder={t('link_why')} value={note()} onInput={setNote} max={500} />
      <label class="check"><input type="checkbox" checked={pub()} onChange={(e) => setPub(e.currentTarget.checked)} /><span>{t('link_public')}<small>{t('link_public_hint')}</small></span></label>
      <div class="row end"><button class="btn" onClick={p.onClose}>{t('cancel')}</button><button class="btn main" onClick={save}>{t('connect')}</button></div>
    </Dialog>
  )
}

const colored = () => {
  const x = sel(); if (!x) return 0
  const hs = chapterMarks(x.b, x.c).hl.get(x.v1)
  return hs?.find((h) => (x.parts ? h.ver === prefs.ver && h.s! < x.parts[0]!.e && h.e! > x.parts[0]!.s : h.s === undefined))?.c ?? hs?.[0]?.c ?? 0
}
function color(c: number) {
  const x = sel()!
  const parts = x.parts ? toParts(x.b, x.parts.map((p) => ({ c: x.c, ...p }))) : Array.from({ length: x.v2 - x.v1 + 1 }, (_, i) => ({ v: vid(x.b, x.c, x.v1 + i) }))
  getSelection()?.removeAllRanges()
  paint(parts, c, prefs.ver)
  setSel(null)
}
/** Encabezado de la Biblia: las herramientas de subrayado están siempre a la vista, en el mismo sitio. */
export function DrawBar() {
  const ink = (c: number) => { setPrefs('ink', c); if (sel()) color(colored() === c ? 0 : c); else setPen('pen') }
  return (
    <div class="draw" onPointerDown={(e) => { if (!(e.target as Element).closest('input')) e.preventDefault() }}>
      <div class="draw-t" role="toolbar" aria-label={t('draw')}>
        <button class="pen-b" classList={{ on: pen() === 'pen' }} aria-pressed={pen() === 'pen'} style={{ '--ink': `var(--k${prefs.ink})` }} onClick={() => { if (sel()?.parts) color(prefs.ink); else setPen(pen() === 'pen' ? null : 'pen') }}><Icon n="marker" /><span>{t('highlight')}</span></button>
        <div class="colors" role="group" aria-label={t('c_color')}>
          <For each={[1, 2, 3, 4, 5]}>{(c) => { const on = () => (sel() ? colored() : prefs.ink) === c; return <button class={`dot c${c}`} classList={{ on: on() }} aria-pressed={on()} aria-label={`${t('highlight')}: ${t(`c${c}` as Key)}`} title={t(`c${c}` as Key)} onClick={() => ink(c)} /> }}</For>
        </div>
        <button class="icon" classList={{ on: pen() === 'erase' }} aria-pressed={pen() === 'erase'} aria-label={t('eraser')} title={t('eraser')} onClick={() => { if (sel() && colored()) color(0); else setPen(pen() === 'erase' ? null : 'erase') }}><Icon n="eraser" /></button>
        <button class="icon" disabled={!undoable()} aria-label={t('undo_hl')} title={t('undo_hl')} onClick={undo}><Icon n="undo" /></button>
      </div>
      <Show when={(sel() && !panel()) || linking()} fallback={<Show when={!panel()}><p class="draw-h" role="status">{t(pen() === 'pen' ? 'hint_pen' : pen() === 'erase' ? 'hint_erase' : 'hint_read')}</p></Show>}><ActionBar /></Show>
    </div>
  )
}

/** Qué hacer con lo seleccionado. Junto a las herramientas donde cabe; abajo en pantallas estrechas. */
function ActionBar() {
  const [cite, setCite] = createSignal('')
  createEffect(on(linking, () => setCite('')))
  const s = () => sel()!
  // Al estudiar un fragmento se pasa al versículo completo
  const open = (tab: 'community' | 'note') => { const x = s(); getSelection()?.removeAllRanges(); setSel({ b: x.b, c: x.c, v1: x.v1, v2: x.v2 }); setPanel(tab) }
  const submit = (e: Event) => {
    e.preventDefault()
    const r = parseQuery(cite())
    if (!r?.c || !r.v1) { toast(t('bad_ref')); return }
    setLinkTo(r)
  }
  createEffect(() => {
    const to = linkTo(), from = linking()
    if (to && from && span(to)[0] === span(selRef(from))[0]) { setLinkTo(null); toast(t('link_same')) }
  })
  return (
    <>
      <Show when={!linking()} fallback={
        <form class="bar linking" onSubmit={submit}>
          <div class="grow"><b>{t('linking', { x: selLabel(linking()!) })}</b><small>{t('linking_hint')}</small></div>
          <input class="field" value={cite()} placeholder={t('link_ph')} aria-label={t('link_ph')} onInput={(e) => setCite(e.currentTarget.value)} />
          <button class="btn main sm">{t('connect')}</button>
          <button type="button" class="icon" aria-label={t('cancel')} onClick={() => setLinking(null)}><Icon n="x" /></button>
        </form>
      }>
        <div class="bar" role="toolbar" aria-label={selLabel(s())}>
          <b class="bar-t">{selLabel(s())}</b>
          <div class="acts">
            <button onClick={() => open('community')}><Icon n="people" /><span>{t('study_verse')}</span></button>
            <button onClick={() => open('note')}><Icon n="pen" /><span>{t('note')}</span></button>
            <button onClick={() => { const x = s(); getSelection()?.removeAllRanges(); setSel(null); setPanel(null); setLinkTo(null); setLinking({ b: x.b, c: x.c, v1: x.v1, v2: x.v2 }) }}><Icon n="link" /><span>{t('connect')}</span></button>
            <button onClick={async () => clip(await quote(s()))}><Icon n="copy" /><span>{t('copy')}</span></button>
            <button onClick={() => void shareSel(s())}><Icon n="share" /><span>{t('share')}</span></button>
          </div>
          <button class="icon" aria-label={t('close')} onClick={() => { getSelection()?.removeAllRanges(); setSel(null) }}><Icon n="x" /></button>
        </div>
      </Show>
      <Show when={linkTo() && linking() ? linkTo() : null} keyed>{(to) => <LinkDialog to={to} onClose={() => setLinkTo(null)} />}</Show>
    </>
  )
}
