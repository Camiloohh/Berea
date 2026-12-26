import { createStore } from 'solid-js/store'
import { createEffect, createRoot } from 'solid-js'
import type { Lang } from '../../shared/refs'

import { version, type Ver } from '../../shared/versions'
export { VERSIONS, version, verName, verShort, textLang, textDir, type Ver, type Version } from '../../shared/versions'

export interface Prefs {
  lang: Lang
  theme: 'auto' | 'light' | 'dark'
  ver: Ver
  cmp: Ver[] // versiones añadidas a la comparación
  size: number // 0-5
  mode: 'auto' | 'book' | 'scroll'
  cols: 0 | 1 | 2 // 0 = automático
  lines: 'auto' | 'verse' | 'para'
  motion: 'auto' | 'full' | 'simple' | 'none'
  ink: number // color del rotulador, 1-5
  tier?: 'simple' // el equipo mostró que le cuesta la animación completa
}
export const SIZES = [15, 17, 19, 22, 26, 31]

/** Versión de partida en cada idioma de la web. */
export const MAIN: Record<Lang, Ver> = { es: 'rv1909', en: 'bsb' }

function read(): Partial<Prefs> {
  try {
    const x = JSON.parse(localStorage.getItem('prefs') ?? '{}') as Partial<Prefs>
    if (x.ver) x.ver = version(x.ver).id // una versión retirada no deja la Biblia en blanco
    return x
  } catch { return {} }
}
// Quien llega por primera vez a una página con idioma propio (/biblia/john/3, /en) la ve en ese idioma
const saved = read()
const lang: Lang = saved.lang ?? (document.documentElement.dataset.lang as Lang | undefined) ?? (/^es/i.test(navigator.language) ? 'es' : 'en')
const defaults: Prefs = { lang, theme: 'auto', ver: MAIN[lang], cmp: [], size: 1, mode: 'auto', cols: 0, lines: 'auto', motion: 'auto', ink: 1 }
export const [prefs, setPrefs] = createStore<Prefs>({ ...defaults, ...saved })

/** Idioma de los nombres de libros y capítulos junto a un texto: el suyo si es uno de los de la web. */
export const uiLang = (ver: Ver): Lang => { const l = version(ver).lang; return l === 'es' || l === 'en' ? l : prefs.lang }

createRoot(() => createEffect(() => {
  const d = document.documentElement
  d.lang = prefs.lang
  if (prefs.theme === 'auto') delete d.dataset.theme
  else d.dataset.theme = prefs.theme
  // La barra de estado del teléfono acompaña al tema elegido
  for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')) m.content = prefs.theme === 'dark' || (prefs.theme === 'auto' && m.media.includes('dark')) ? '#141011' : '#f7f5f4'
  try { localStorage.setItem('prefs', JSON.stringify(prefs)) } catch { /* modo privado */ }
}))
