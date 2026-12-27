import { enPath, TITLE } from '../../shared/seo'
import { prefs } from './prefs'

// Título y dirección oficial de la página que se está viendo. Sin dirección, no se indexa.
const tag = (sel: string, make: () => HTMLElement) => document.head.querySelector<HTMLElement>(sel) ?? document.head.appendChild(make())
/** Cómo se llama la página dentro de la web («Volver a Mapas»): más corto que el título. */
export let called = ''
export function head(title: string, path?: string, name = '') {
  document.title = title; called = name
  if (path) {
    const l = tag('link[rel=canonical]', () => Object.assign(document.createElement('link'), { rel: 'canonical' })) as HTMLLinkElement
    l.href = new URL(prefs.lang === 'en' ? enPath(path) : path, l.href || location.origin).href
    document.head.querySelector('meta[name=robots]')?.remove()
  } else {
    document.head.querySelector('link[rel=canonical]')?.remove()
    ;(tag('meta[name=robots]', () => Object.assign(document.createElement('meta'), { name: 'robots' })) as HTMLMetaElement).content = 'noindex'
  }
}
/** El nombre de la web al final, salvo que el título ya acabe en él. */
export const branded = (s: string) => (s.endsWith('Berea') ? s : `${s} | Berea`)
/** Portada de una herramienta, con el mismo título que ven los buscadores. */
export const headOf = (path: string, name: string) => head(branded(TITLE[path]![prefs.lang]), path, name)
