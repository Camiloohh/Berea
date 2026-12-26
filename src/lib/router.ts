import { createSignal } from 'solid-js'
import { fromSlug, slug, type Ref } from '../../shared/refs'
import { prefs } from './prefs'

const [url, setUrl] = createSignal(new URL(location.href), { equals: false })
export { url }
export const path = () => url().pathname
/** El inicio, también en sus direcciones por idioma. */
export const home = () => /^\/(es|en)?$/.test(path())
/** Al volver con «Atrás», la altura a la que se había dejado esa página. */
export let backY: number | null = null
addEventListener('popstate', (e) => { backY = (e.state as { y?: number } | null)?.y ?? null; setUrl(new URL(location.href)) })

export function go(to: string, replace = false) {
  // Repetir la dirección actual no añade historial, pero sí vuelve a llevar al pasaje
  if (to !== location.pathname + location.search) {
    if (!replace) history.replaceState({ y: Math.round(scrollY) }, '')
    history[replace ? 'replaceState' : 'pushState'](null, '', to)
  }
  backY = null
  setUrl(new URL(location.href))
  if (!replace && !to.startsWith('/biblia')) scrollTo(0, 0)
}
/** Cambia la dirección visible sin provocar navegación (al pasar páginas). */
export const quietReplace = (to: string) => history.replaceState(null, '', to)

export function refPath(r: Ref): string {
  let p = `/biblia/${slug(r.b, prefs.lang)}`
  if (r.c) p += `/${r.c}`
  if (r.v1) p += `/${r.v1}${r.v2 > r.v1 ? '-' + r.v2 : ''}`
  return p
}
export function parsePath(p: string): Ref | undefined {
  const m = p.match(/^\/biblia\/([^/]+)(?:\/(\d+)(?:\/(\d+)(?:-(\d+))?)?)?\/?$/)
  const b = m && fromSlug(m[1]!)
  if (!b) return
  const v1 = +(m[3] ?? 0)
  return { b, c: +(m[2] ?? 1), v1, v2: +(m[4] ?? v1) }
}

// Los enlaces internos normales (<a href="/...">) navegan sin recargar.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = (e.target as Element).closest?.('a')
  if (!a || a.target || a.origin !== location.origin || a.pathname.startsWith('/api/')) return
  e.preventDefault()
  go(a.pathname + a.search)
})
