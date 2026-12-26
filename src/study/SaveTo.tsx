// «Guardar en un cuaderno»: elegir uno o crear otro, sin perder el sitio.
import { createMemo, createSignal, For, Show } from 'solid-js'
import { fromSpan, label } from '../../shared/refs'
import { t, tn } from '../lib/i18n'
import { get, noteId, type Note } from '../lib/marks'
import { add, create, has, nbPath, notebooks, saving, setSaving, type Piece } from '../lib/notebooks'
import { prefs } from '../lib/prefs'
import { go } from '../lib/router'
import { toast } from '../lib/toast'
import { Dialog, Icon } from '../lib/ui'

export default function SaveTo() {
  const shelf = createMemo(notebooks), pieces = saving()!, one = pieces.length === 1 ? pieces[0]! : null
  const note = one?.k === 'v' && !one.n ? get<Note>(noteId(one.a))?.text : undefined
  const [withNote, setWithNote] = createSignal(true)
  const [title, setTitle] = createSignal('')
  const what = () => pieces.map((x) => (x.k === 'v' ? label(fromSpan(x.a, x.z), prefs.lang) : x.k === 'l' ? `${label(fromSpan(x.a1, x.z1), prefs.lang)} – ${label(fromSpan(x.a2, x.z2), prefs.lang)}` : '')).filter(Boolean).join(' · ')
  const save = (nb: string, name: string) => {
    const list: Piece[] = note && withNote() ? [{ ...pieces[0]!, n: note }] : pieces
    const fresh = add(nb, list)
    setSaving(null)
    toast(t(fresh.length ? 'nb_saved' : 'nb_already', { x: name }), { label: t('nb_open'), run: () => go(nbPath(nb)) })
  }
  const make = (e: Event) => { e.preventDefault(); const x = title().trim(); if (x) save(create(x), x) }
  return (
    <Dialog title={t('nb_save')} onClose={() => setSaving(null)}>
      <Show when={what()}><p class="dim">{what()}</p></Show>
      <Show when={note}><label class="check"><input type="checkbox" checked={withNote()} onChange={(e) => setWithNote(e.currentTarget.checked)} /><span>{t('nb_with_note')}</span></label></Show>
      <Show when={shelf().length}>
        <div class="nb-pick"><For each={shelf()}>{(x) => (
          <button onClick={() => save(x.id, x.t)}><Icon n="notebook" /><span><b>{x.t}</b><small>{tn(x.n, 'nb_n1', 'nb_n')}</small></span><Show when={one && has(x.id, one)}><Icon n="check" size={20} /></Show></button>
        )}</For></div>
      </Show>
      <form class="nb-new" onSubmit={make}>
        <input class="field" value={title()} maxLength={120} placeholder={t('nb_title_ph')} aria-label={t('nb_new')} onInput={(e) => setTitle(e.currentTarget.value)} autofocus={!shelf().length} />
        <button class="btn main" disabled={!title().trim()}>{t('nb_create')}</button>
      </form>
    </Dialog>
  )
}
