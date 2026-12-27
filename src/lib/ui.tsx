import { createEffect, createMemo, on, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { t } from './i18n'

const P: Record<string, string> = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  book: 'M12 6.500C10 5 7 4.500 3.500 4.700V18.200c3.500-.2 6.500.3 8.500 1.800 2-1.500 5-2 8.500-1.800V4.700C17 4.500 14 5 12 6.500zM12 6.500V20',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.200M18 14.500c2.100.8 3.500 2.800 3.500 5.500',
  pen: 'M4 20l1-4.500L16.500 4a2 2 0 0 1 2.900 0l.6.600a2 2 0 0 1 0 2.900L8.500 19zM14 6.500l3.500 3.500',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16.200 16.200 21 21',
  x: 'M6 6l12 12M18 6 6 18', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6',
  bookmark: 'M7 4h10v16l-5-4-5 4z', bell: 'M6 16V11a6 6 0 1 1 12 0v5l1.500 2h-15zM10 21h4',
  play: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', stop: 'M7 7h10v10H7z',
  link: 'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1',
  copy: 'M9 9h10v11H9zM15 9V4H5v11h4', share: 'M12 15V4M8 7.500 12 4l4 3.500M6 12v7h12v-7',
  chat: 'M4 5h16v11H11l-4.500 4v-4H4z', heart: 'M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z',
  dots: 'M5 12h.01M12 12h.01M19 12h.01', flag: 'M6 21V4h11l-2 4 2 4H6', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.5-3.600 3.500-6 7.500-6s7 2.400 7.500 6', plus: 'M12 5v14M5 12h14', check: 'M5 12.500l4.500 4.500L19 7.500',
  bulb: 'M9 17c0-2-3-3.500-3-7a6 6 0 1 1 12 0c0 3.500-3 5-3 7zM9.500 20.500h5', help: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  cap: 'M12 5 2.500 9.500 12 14l9.500-4.500zM6.500 11.500V16c1.500 1.500 3.500 2 5.500 2s4-.5 5.500-2v-4.500', mic: 'M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4',
  marker: 'M14.500 4.500l5 5L11 18H6v-5zM12 7l5 5M3.500 21h17', eraser: 'M8.500 19.500l-4.700-4.700a1.500 1.500 0 0 1 0-2.100l8.400-8.400a1.500 1.500 0 0 1 2.100 0l5.400 5.400a1.500 1.500 0 0 1 0 2.100L12 19.500zM8 8.500l7.500 7.500M8.500 19.500H20.500', undo: 'M8.500 5l-4 4 4 4M4.500 9H14a5 5 0 0 1 0 10H9',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M5.300 18.700 7 17M17 7l1.700-1.700',
  abc: 'M3 18 7.500 6 12 18M4.500 14h6M20.500 18v-7M20.500 14.500a3 3.500 0 1 1-6 0 3 3.500 0 1 1 6 0z', palette: 'M12 21a9 9 0 1 1 9-9c0 3-2 4-4 4h-2c-1.500 0-2 1-1.500 2.500S13 21 12 21zM8 11h.01M12 7.500h.01M16 11h.01',
  get: 'M12 4v11M8 11.500l4 4 4-4M5 19.500h14', plan: 'M5 5.500h14V20H5zM5 10h14M9 3.500v4M15 3.500v4M9 15l2 2 4-4', map: 'M9 5 3.500 7.500V19L9 16.500l6 2.500 5.500-2.500V5L15 7.500zM9 5v11.500M15 7.500V19', group: 'M12 12.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6.500 19c.4-2.600 2.600-4 5.500-4s5.100 1.400 5.500 4M5.500 11a2.300 2.300 0 1 1 1.700-3.900M18.500 11a2.300 2.300 0 1 0-1.700-3.900M2.500 16.500c.2-1.600 1.300-2.700 3-3M21.500 16.500c-.2-1.600-1.300-2.700-3-3',
  go: 'M8 5.500v13l10.500-6.500z', pause: 'M8.500 6v12M15.500 6v12', tree: 'M12 21v-9.500M12 17l-3.500-3M12 14.500l3-2.500M8 16.500a4.300 4.300 0 0 1-2.300-7.900 6.300 6.300 0 0 1 12.600 0A4.300 4.300 0 0 1 16 16.500',
  pin: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', minus: 'M5 12h14', expand: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5', route: 'M6 20a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM18 9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8.500 17.500H15a3 3 0 0 0 3-3V9M15.500 6.500H9a3 3 0 0 0-3 3V15',
  time: 'M3 12h18M6 9v6M12 7v10M18 9v6', views: 'M12 4v16M5 8h14M5 8l-2.500 6h5zM19 8l-2.500 6h5zM9 20h6',
  compare: 'M4 5h7v14H4zM13 5h7v14h-7z', notebook: 'M7 4h11a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 8h3.500M4 12h3.500M4 16h3.500M11 9h5M11 13h5', doc: 'M7 3.500h7l4.500 4.500v12a.5.5 0 0 1-.5.5H7a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5zM13.500 4v4.500H18M9.500 13h6M9.500 16.500h6', print: 'M7 9V4h10v5M7 16H4.500v-6a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v6H17M7 14h10v6H7z', grip: 'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01', up: 'M6 15l6-6 6 6', offline: 'M4 4l16 16M8.500 16.500a5 5 0 0 1 7 0M5.500 13a9.500 9.500 0 0 1 4-2.300M18.500 13a9.500 9.500 0 0 0-3-2', quote: 'M5 17V11c0-2.500 1.500-4 4-4M14 17v-6c0-2.500 1.500-4 4-4M5 12h4v5H5zM14 12h4v5h-4z', list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
}
export const Icon = (p: { n: string; size?: number; fill?: boolean }) => (
  <svg class="ic" width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill={p.fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[p.n]} /></svg>
)
export const TYPE_ICON = { comment: 'chat', idea: 'bulb', question: 'help', teaching: 'cap', sermon: 'mic', testimony: 'heart', revelation: 'sun', word: 'abc' } as const

/** En pantallas táctiles, el botón Atrás del sistema cierra primero lo que esté abierto encima. */
export function backCloses(open: () => unknown, close: () => void) {
  const W = (window as { CloseWatcher?: new () => EventTarget & { destroy(): void } }).CloseWatcher
  if (!W || !matchMedia('(pointer: coarse)').matches) return
  createEffect(on(createMemo(() => !!open()), (is) => {
    if (!is) return
    const w = new W()
    w.addEventListener('close', close)
    onCleanup(() => w.destroy())
  }))
}
/** En el celular, las hojas que suben desde abajo también se cierran arrastrando su encabezado. */
export function pullDown(el: HTMLElement, max: number, close: () => void) {
  let y0 = 0, d = 0, on = false
  el.addEventListener('touchstart', (e) => { on = innerWidth <= max && !!(e.target as Element).closest('.dlg-h, .study-h, .tabs'); y0 = e.touches[0]!.clientY; d = 0 }, { passive: true })
  el.addEventListener('touchmove', (e) => { if (on) { d = Math.max(0, e.touches[0]!.clientY - y0); el.style.transform = d > 6 ? `translateY(${d}px)` : '' } }, { passive: true })
  const end = (e: TouchEvent) => { if (!on) return; on = false; if (d > 90 && e.type === 'touchend') close(); el.style.transform = '' }
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end)
}
/** Ventana modal nativa: el navegador se encarga del foco, Esc y el fondo. */
export function Dialog(p: { title: string; onClose: () => void; children: JSX.Element; wide?: boolean; plain?: boolean }) {
  let el!: HTMLDialogElement
  const id = `d${Math.random().toString(36).slice(2, 8)}`
  onMount(() => { el.showModal(); pullDown(el, 600, () => el.close()) })
  let gone = false // al desmontarse, su «close» llega tarde y no debe cerrar la ventana siguiente
  onCleanup(() => { gone = true; if (el.open) el.close() })
  return (
    <dialog ref={el} class={`dlg${p.wide ? ' wide' : ''}`} aria-labelledby={id} onClose={() => { if (!gone) p.onClose() }}
      onPointerDown={(e) => { if (e.target === el) { const r = el.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) el.close() } }}>
      <header class={p.plain ? 'sr' : 'dlg-h'}><h2 id={id}>{p.title}</h2></header>
      <button class="icon dlg-x" aria-label={t('close')} onClick={() => el.close()}><Icon n="x" /></button>
      <div class="dlg-b">{p.children}</div>
    </dialog>
  )
}
export function Confirm(p: { text: string; ok: string; onOk: () => void; onClose: () => void }) {
  return (
    <Dialog title={p.ok} onClose={p.onClose}>
      <p>{p.text}</p>
      <div class="row end">
        <button class="btn" autofocus onClick={p.onClose}>{t('cancel')}</button>
        <button class="btn danger" onClick={() => { p.onOk(); p.onClose() }}>{p.ok}</button>
      </div>
    </Dialog>
  )
}
export function Segmented<T extends string | number>(p: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div class="seg" role="radiogroup" aria-label={p.label}>
      {p.options.map(([v, l]) => (
        <button role="radio" aria-checked={p.value === v} onClick={() => p.onChange(v)}>{l}</button>
      ))}
    </div>
  )
}
export const Avatar = (p: { id: number; name: string; size?: number }) => (
  <span class="av" aria-hidden="true" style={{ '--h': String((p.id * 137) % 360), width: `${p.size ?? 36}px`, height: `${p.size ?? 36}px`, 'font-size': `${(p.size ?? 36) * 0.42}px` }}>{[...p.name][0]?.toUpperCase()}</span>
)
export const Loading = () => <div class="loading" role="status"><span class="spin" /><span class="sr">{t('loading')}</span></div>
export const Failed = (p: { retry?: () => void }) => (
  <div class="empty"><Icon n="offline" size={30} /><p>{t('offline')}</p><Show when={p.retry}><button class="btn" onClick={() => p.retry!()}>{t('retry')}</button></Show></div>
)
/** Área de texto que crece con su contenido. */
export function Grow(p: { value: string; onInput: (v: string) => void; placeholder?: string; label: string; max: number; rows?: number; ref?: (el: HTMLTextAreaElement) => void; autofocus?: boolean }) {
  let el!: HTMLTextAreaElement
  // Medir obliga a maquetar toda la página: vacío no hace falta
  createEffect(() => { const v = p.value; el.style.height = 'auto'; if (v) el.style.height = `${el.scrollHeight + 2}px` })
  return <textarea ref={(x) => { el = x; p.ref?.(x) }} class="field" rows={p.rows ?? 2} maxLength={p.max} aria-label={p.label} placeholder={p.placeholder} value={p.value} autofocus={p.autofocus} onInput={(e) => p.onInput(e.currentTarget.value)} />
}
