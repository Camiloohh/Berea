import { createSignal } from 'solid-js'
import { fromSlug, slug, type Ref } from '../../shared/refs'
import { called } from './head'
import { prefs } from './prefs'

/** De dónde se venía: `i` es su sitio en el historial y `v`, el versículo si era la Biblia. */
export interface From { to: string; name: string; i: number; v?: number }
/** Cómo se dejó una página: altura, listas abiertas y, en la Biblia, por dónde iba la lectura y qué se estudiaba. */
interface Left { y: number; open?: string[]; inner?: number; at?: number; sel?: [number, number]; tab?: string }
interface State extends Partial<Left> { i?: number; from?: From }

const state = () => (history.state ?? {}) as State
// «/en/mapas» es la dirección en inglés para los buscadores; dentro, el idioma es una preferencia (prefs.ts ya lo ha leído)
const en = location.pathname.match(/^\/en(\/.+)/)
if (en) history.replaceState(history.state, '', en[1] + location.search + location.hash)
const [url, setUrl] = createSignal(new URL(location.href), { equals: false })
export { url }
export const path = () => url().pathname
/** El inicio, también en sus direcciones por idioma. */
export const home = () => /^\/(es|en)?$/.test(path())
const [from, setFrom] = createSignal<From | null>(state().from ?? null)
export { from }

/** Partes de la web: al pasar de una a otra se ofrece volver. */
export function section(p: string) {
  const s = p.split('/')[1]!
  return /^(es|en)?$/.test(s) ? '' : /^(aporte|comunidad)$/.test(s) ? 'comunidad' : /^(grupos?|unirse)$/.test(s) ? 'grupos' : s
}
/** Mapas y Árbol se retoman donde se dejaron al tocar su pestaña, igual que la Biblia. */
const last = new Map<string, string>()
const note = () => { if (/^\/(mapas|arbol)(\/|$)/.test(location.pathname)) last.set(section(location.pathname), location.pathname + location.search) }
note()
export const resume = (root: string) => (section(path()) !== section(root) && last.get(section(root))) || root

let where: () => { name: string; v?: number } & Partial<Left> = () => ({ name: '' })
/** La Biblia cuenta aquí por dónde va; las demás páginas se nombran por su título. */
export const setWhere = (f: typeof where) => { const old = where; where = f; return () => { where = old } }
export const plainName = () => {
  if (called) return called
  const [a] = document.title.replace(/ \| Berea$/, '').split(' · ')
  // El título de un cuaderno es un campo que se edita
  return a && a !== 'Berea' && section(location.pathname) ? a : document.querySelector('main h1')?.textContent || document.querySelector<HTMLInputElement>('main :is(input, textarea)')?.value || ''
}
const lists = () => [...document.querySelectorAll<HTMLDetailsElement>('main details')]
const title = (d: HTMLDetailsElement) => d.querySelector('summary')?.textContent ?? ''
const pane = () => document.querySelector('main .mp-p')
function leave(): Left {
  const { at, sel, tab } = where()
  return { y: Math.round(scrollY), open: lists().filter((d) => d.open).map(title), inner: pane()?.scrollTop, at, sel, tab }
}

/** Al volver, cómo se había dejado esa página. */
export let back: Left | null = null
/** Reabre lo que estaba abierto y vuelve a la misma altura, según va llegando el contenido. En cuanto se toca algo, lo deja. */
function restore(b: Left) {
  const until = performance.now() + 2500, off = new AbortController(), open = new Set(b.open), here = location.href
  for (const k of ['pointerdown', 'wheel', 'touchstart', 'keydown']) addEventListener(k, () => off.abort(), { signal: off.signal, passive: true })
  const f = () => {
    if (off.signal.aborted || location.href !== here) return off.abort()
    for (const d of lists()) if (open.delete(title(d))) d.open = true
    const p = pane(), tall = document.documentElement.scrollHeight - innerHeight >= b.y - 2, deep = !b.inner || (!!p && p.scrollHeight - p.clientHeight >= b.inner - 2)
    if (tall && Math.abs(scrollY - b.y) > 1) scrollTo(0, b.y)
    if (p && b.inner && deep && Math.abs(p.scrollTop - b.inner) > 1) p.scrollTop = b.inner
    if (performance.now() < until) requestAnimationFrame(f); else off.abort()
  }
  requestAnimationFrame(f)
}
addEventListener('popstate', (e) => {
  const s = e.state as State | null
  back = s && s.y !== undefined ? (s as Left) : null
  note(); setFrom(s?.from ?? null); setUrl(new URL(location.href))
  if (back && !location.pathname.startsWith('/biblia')) restore(back)
})

/** `how`: con 'fresh' se empieza de nuevo (menús); con 'jump' se ofrece volver aunque sea la misma sección. */
export function go(to: string, replace = false, how?: 'fresh' | 'jump') {
  // Repetir la dirección actual no añade historial, pero sí vuelve a llevar al pasaje
  if (to !== location.pathname + location.search) {
    const s = state(), i = s.i ?? 0
    if (replace) history.replaceState({ i, from: s.from }, '', to)
    else {
      const next = new URL(to, location.href).pathname, w = where()
      const f: From | undefined = how === 'fresh' ? undefined : how === 'jump' || section(next) !== section(location.pathname) ? { to: location.pathname + location.search, name: w.name || plainName(), i, v: w.v } : s.from
      history.replaceState({ ...leave(), i, from: s.from }, '')
      history.pushState({ i: i + 1, from: f }, '', to)
      setFrom(f ?? null)
    }
  } else if (how === 'fresh') dropFrom()
  note(); back = null
  setUrl(new URL(location.href))
  if (!replace && !to.startsWith('/biblia')) scrollTo(0, 0)
}
/** Vuelve a la página de la que se venía, tal como estaba. */
export function goBack() { const f = from(), i = state().i ?? 0; if (!f) return; if (f.i < i) history.go(f.i - i); else go(f.to, false, 'fresh') }
export function dropFrom() { const { from: _, ...s } = state(); history.replaceState(s, ''); setFrom(null) }
/** Cambia la dirección visible sin provocar navegación (al pasar páginas). */
export const quietReplace = (to: string) => history.replaceState(history.state, '', to)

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
  // Los menús empiezan de nuevo; los enlaces del contenido recuerdan de dónde se venía
  go(a.pathname + a.search, false, a.closest('.nav, .logo, .menu') ? 'fresh' : undefined)
})
