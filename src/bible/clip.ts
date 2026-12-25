import { prefs, verShort, version } from '../lib/prefs'
import { refPath } from '../lib/router'
import { t } from '../lib/i18n'
import { toast } from '../lib/toast'
import { verses } from './data'
import { selLabel, selRef, type Sel } from './state'

export async function quote(s: Sel) {
  const text = s.text ?? (await verses(prefs.ver, selRef(s))).map((v) => v.text).join(' ')
  return `«${text}» (${selLabel(s)}, ${verShort(version(prefs.ver), prefs.lang)})`
}
export async function clip(text: string, done = t('copied')) {
  try { await navigator.clipboard.writeText(text); toast(done) } catch { /* permiso denegado */ }
}
export async function shareSel(s: Sel) {
  const url = location.origin + refPath(selRef(s)), text = await quote(s)
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }) } catch { /* cancelado */ } } else await clip(`${text}\n${url}`, t('copied_link'))
}
