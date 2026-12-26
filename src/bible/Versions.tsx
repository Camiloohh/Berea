// Elegir versión: con tantas, lo primero es lo de siempre (originales y tu idioma) y un buscador para el resto.
import { createMemo, createSignal, For, Show } from 'solid-js'
import { fold } from '../../shared/fold'
import { prefs, setPrefs, verName, VERSIONS, type Ver, type Version } from '../lib/prefs'
import { t } from '../lib/i18n'
import { Dialog, Icon } from '../lib/ui'
import { offline } from '../lib/offline'
import { setDialog } from './state'

const nameIn = (lang: string, ui: string) => { try { const x = new Intl.DisplayNames(ui, { type: 'language' }).of(lang) ?? lang; return x[0]!.toUpperCase() + x.slice(1) } catch { return lang } }
/** Versiones que se comparan: originales, las de tu idioma, la que lees y las que hayas añadido. */
export const compared = (): Version[] => {
  const by = (f: (v: Version) => boolean) => VERSIONS.filter(f)
  const list = [...by((v) => v.lang === 'orig' || v.lang === 'roman'), ...by((v) => v.lang === prefs.lang), ...by((v) => v.id === prefs.ver), ...prefs.cmp.flatMap((id) => by((v) => v.id === id))]
  return [...new Set(list)]
}

export function Versions(p: { onClose: () => void; compare?: boolean }) {
  const [q, setQ] = createSignal('')
  const fixed = compared().filter((v) => !prefs.cmp.includes(v.id)) // al comparar, estas ya están siempre
  const groups = createMemo(() => {
    const out = new Map<string, { title: string; items: Version[] }>()
    const order = [...VERSIONS].sort((a, z) => rank(a) - rank(z)), s = fold(q().trim())
    for (const v of order) {
      if (p.compare && fixed.includes(v)) continue
      const orig = v.lang === 'orig' || v.lang === 'roman', key = orig ? 'orig' : v.lang.split('-')[0]!
      const title = orig ? t('ver_orig') : nameIn(key, prefs.lang)
      if (s && !fold(`${title} ${orig ? '' : nameIn(key, 'es')} ${orig ? '' : nameIn(key, 'en')} ${orig ? '' : nameIn(key, key)} ${v.short} ${v.name} ${v.tr?.[0] ?? ''} ${v.es} ${v.en}`).includes(s)) continue
      if (!out.has(key)) out.set(key, { title, items: [] })
      out.get(key)!.items.push(v)
    }
    return [...out.values()]
  })
  const on = (v: Ver) => (p.compare ? prefs.cmp.includes(v) : prefs.ver === v)
  const pick = (v: Ver) => {
    if (p.compare) setPrefs('cmp', on(v) ? prefs.cmp.filter((x) => x !== v) : [...prefs.cmp, v])
    else { setPrefs('ver', v); p.onClose() }
  }
  return (
    <Dialog title={t(p.compare ? 'cmp_add' : 'ver_choose')} onClose={p.onClose}>
      <div class="find slim"><Icon n="search" size={20} /><input type="search" value={q()} placeholder={t('ver_search')} aria-label={t('ver_search')} autocomplete="off" onInput={(e) => setQ(e.currentTarget.value)} /></div>
      <div class="vers" role={p.compare ? 'group' : 'radiogroup'} aria-label={t('version')}>
        <For each={groups()} fallback={<p class="dim">{t('ver_none')}</p>}>{(g) => <>
          <h3>{g.title}</h3>
          <For each={g.items}>{(v) => (
            <button role={p.compare ? 'checkbox' : 'radio'} aria-checked={on(v.id)} onClick={() => pick(v.id)}>
              <b><bdi>{verName(v, prefs.lang)}</bdi><Show when={v.year}> <span>{v.year}</span></Show></b><small>{v[prefs.lang]}{offline.have.includes(v.id) ? ` · ${t('off_have').toLowerCase()}` : ''}</small><Show when={on(v.id)}><Icon n="check" /></Show>
            </button>
          )}</For>
        </>}</For>
      </div>
      <Show when={!p.compare}><button class="btn soft wide" onClick={() => { p.onClose(); setDialog('off') }}><Icon n="get" size={20} />{t('off')}</button></Show>
      <Show when={p.compare}><div class="row end"><button class="btn main" onClick={p.onClose}>{t('done')}</button></div></Show>
    </Dialog>
  )
}
/** Originales, el idioma de la web y el otro idioma de la web; los demás, en el orden del catálogo. */
const rank = (v: Version) => (v.lang === 'orig' || v.lang === 'roman' ? 0 : v.lang === prefs.lang ? 1 : v.lang === 'es' || v.lang === 'en' ? 2 : 3)
