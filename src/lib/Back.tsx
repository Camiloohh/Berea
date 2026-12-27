// «Volver a…»: al pasar de una parte de la web a otra, el camino de vuelta, siempre en el mismo sitio.
import { createEffect, createSignal, on, onCleanup, onMount, Show } from 'solid-js'
import { label, unvid } from '../../shared/refs'
import { t } from './i18n'
import { prefs } from './prefs'
import { dropFrom, from, goBack, section, url, type From } from './router'
import { Icon } from './ui'

const ICON: Record<string, string> = { '': 'home', biblia: 'book', mapas: 'map', arbol: 'tree', comunidad: 'people', 'mi-estudio': 'pen', planes: 'plan', 'linea-de-tiempo': 'time', apocalipsis: 'link', posturas: 'views', evangelios: 'compare', grupos: 'group', persona: 'user' }
function text(f: From) {
  if (f.v) { const { b, c, v } = unvid(f.v); return t('back_to', { x: label({ b, c, v1: v, v2: v }, prefs.lang) }) }
  if (f.to === '/arbol') return t('back_tr')
  if (f.to.startsWith('/linea-de-tiempo')) return t('back_tl')
  if (!section(f.to.split('?')[0]!)) return t('back_to', { x: t('home') })
  if (!f.name) return t('back')
  // Los títulos (un recorrido, un aporte, un cuaderno…) van entre comillas; los nombres propios y las secciones, no
  const title = /^\/(aporte|grupo|posturas|planes|evangelios|apocalipsis|mapas)\/|\/cuaderno\//.test(f.to)
  return t('back_to', { x: title ? (prefs.lang === 'es' ? `«${f.name}»` : `“${f.name}”`) : f.name })
}
export function Back(p: { reading: boolean }) {
  // Al leer hacia abajo se recoge en un botón redondo, para no tapar el texto; al subir se vuelve a abrir
  const [small, setSmall] = createSignal(false)
  let y = 0, touched = false
  onMount(() => {
    const touch = () => { touched = true }, move = () => { const d = scrollY - y; if (Math.abs(d) < 12) return; y = scrollY; if (touched) setSmall(d > 0 && y > 60) }
    addEventListener('touchmove', touch, { passive: true }); addEventListener('wheel', touch, { passive: true }); addEventListener('scroll', move, { passive: true })
    onCleanup(() => { removeEventListener('touchmove', touch); removeEventListener('wheel', touch); removeEventListener('scroll', move) })
  })
  createEffect(on(url, () => { touched = false; y = scrollY; setSmall(false) }))
  createEffect(() => document.documentElement.classList.toggle('has-back', !!from()))
  return (
    <Show when={from()}>{(f) => (
      <div class="backto" classList={{ reading: p.reading, small: small() }}>
        <button onClick={goBack} aria-label={text(f())} title={text(f())}><Icon n="left" size={20} /><Icon n={ICON[section(f().to.split('?')[0]!)] ?? 'doc'} size={18} /><span>{text(f())}</span></button>
        <button class="icon" aria-label={t('close')} title={t('close')} onClick={dropFrom}><Icon n="x" size={18} /></button>
      </div>
    )}</Show>
  )
}
