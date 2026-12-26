// Llevarse un trabajo: archivo de Word, o impresión, donde el propio sistema ofrece guardarlo como PDF.
import { createSignal, Show } from 'solid-js'
import { t } from '../lib/i18n'
import { prefs, verName, version } from '../lib/prefs'
import { toast } from '../lib/toast'
import { Dialog, Icon } from '../lib/ui'
import type { Block, Doc } from './doc'

/** América usa papel carta; el resto del mundo, A4. */
const letter = () => /-(US|CA|MX|CO|CL|VE|CR|GT|SV|NI|PA|DO|PR|PH|BO|EC|HN)\b/i.test(navigator.language)
const fileName = (s: string) => (s.replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Berea') + '.docx'

async function word(doc: Doc) {
  const { docxFiles, zip } = await import('./docx')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([zip(docxFiles(doc, prefs.lang, letter()))], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }))
  a.download = fileName(doc.title)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
const TAG: Record<Block['k'], string> = { h: 'h2', p: 'p', q: 'blockquote', li: 'li', src: 'p' }
function print(doc: Doc) {
  document.querySelector('.paper')?.remove()
  const box = document.createElement('div'), title = document.title
  box.className = 'paper'
  box.lang = prefs.lang
  box.append(Object.assign(document.createElement('h1'), { textContent: doc.title }))
  for (const b of doc.blocks) {
    const el = document.createElement(TAG[b.k])
    if (b.k === 'src') el.className = 'src'
    if (b.rtl) el.dir = 'rtl'
    for (const r of b.runs) {
      const x = document.createElement(r.sup ? 'sup' : r.b ? 'b' : r.i ? 'i' : 'span')
      x.textContent = r.t
      if (r.lang) x.lang = r.lang
      el.append(x)
    }
    if (b.k === 'li') { let ul = box.lastElementChild!; if (ul.tagName !== 'UL') { ul = document.createElement('ul'); box.append(ul) } ul.append(el) } else box.append(el)
  }
  document.body.append(box)
  document.title = doc.title // es el nombre que propone para el PDF
  window.print()
  // En Android la vista previa sigue viva al volver de print(): se retira cuando la persona vuelve a tocar la página
  const clean = () => { box.remove(); if (document.title === doc.title) document.title = title }
  setTimeout(() => { for (const e of ['pointerdown', 'keydown']) addEventListener(e, clean, { once: true, capture: true }) }, 300)
}
export function ExportDialog(p: { make: () => Promise<Doc>; onClose: () => void }) {
  const [busy, setBusy] = createSignal(false)
  const run = async (how: (d: Doc) => unknown) => {
    setBusy(true)
    try { const d = await p.make(); p.onClose(); await how(d) } catch (e) { console.warn(e); toast(t('offline')) } finally { setBusy(false) }
  }
  return (
    <Dialog title={t('exp')} onClose={p.onClose}>
      <p class="dim">{t('exp_ver', { x: verName(version(prefs.ver), prefs.lang) })}</p>
      <div class="exp">
        <button disabled={busy()} onClick={() => void run(word)}><Icon n="doc" size={26} /><b>Word</b><small>{t('exp_word')}</small></button>
        <button disabled={busy()} onClick={() => void run(print)}><Icon n="print" size={26} /><b>{t('exp_pdf')}</b><small>{t('exp_pdf_hint')}</small></button>
      </div>
      <Show when={busy()}><p class="dim" role="status">{t('loading')}</p></Show>
    </Dialog>
  )
}
