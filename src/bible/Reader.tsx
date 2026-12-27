import { createEffect, createMemo, createResource, createRoot, createSignal, on, onCleanup, onMount, Show, untrack } from 'solid-js'
import { book } from '../../shared/books'
import { fromSpan, label, unvid, vid, type Ref } from '../../shared/refs'
import { prefs, SIZES, textDir, textLang, verName, verShort, version } from '../lib/prefs'
import { t } from '../lib/i18n'
import { head } from '../lib/head'
import { chapterMarks, get, marksRev, paint, put, type Ribbon } from '../lib/marks'
import { back, go, parsePath, path, quietReplace, refPath, setWhere, url } from '../lib/router'
import { backCloses, Failed, Icon, Loading } from '../lib/ui'
import { toast } from '../lib/toast'
import { Engine, type Spot } from './engine'
import { blockHtml, chapterBlocks, plain, type Decor } from './blocks'
import { loadBook } from './data'
import { here, idLabel, linking, panel, sel, selLabel, setLinking, setLinkTo, setPanel, setSel, setSpeaking, setSpot, speaking, spot, type Tab } from './state'
import { talkKey, talkOf } from './talk'
import { DrawBar } from './Actions'
import { Pages } from './Pages'
import { drawing, pen, pieces, posIn, setPen, toParts, usePen, type Pos } from './pen'
import { Study } from './Study'
import { readingLabel } from '../../shared/plans'
import { dueAt, toggle } from '../lib/plans'

const [size, setSize] = createSignal([innerWidth, innerHeight] as const)
let rz = 0
addEventListener('resize', () => { clearTimeout(rz); rz = window.setTimeout(() => setSize([innerWidth, innerHeight]), 120) })
/** Libro 3D donde cabe con comodidad; lectura continua en pantallas estrechas. */
export const bookMode = createRoot(() => createMemo(() => prefs.mode === 'book' ? size()[0] >= 700 : prefs.mode === 'auto' && size()[0] >= 900 && size()[1] >= 540))

function decor(b: number, c: number): Decor {
  const m = chapterMarks(b, c), s = sel(), sp = speaking()
  return {
    ...m, talk: talkOf(b, c),
    sel: s && s.b === b && s.c === c && !s.parts ? s : undefined,
    speak: sp && Math.floor(sp / 1000) === b * 1000 + c ? sp % 1000 : undefined,
  }
}
/** Todo lo que cambia el aspecto de la página, menos la selección de texto (repintar la borraría). */
const look = createRoot(() => createMemo(() => { const s = sel(); return [marksRev(), talkKey(), speaking(), s && !s.parts ? vid(s.b, s.c, s.v1) + s.v2 / 1000 : 0].join() }))

// ---------- Selección ----------
/** Primer y último punto seleccionados. */
function pickText(root: HTMLElement): [HTMLElement, Pos, Pos] | null {
  const s = getSelection()
  if (!s || s.isCollapsed || !s.rangeCount) return null
  const r = s.getRangeAt(0)
  if (!root.contains(r.commonAncestorContainer)) return null
  const vs = [...root.querySelectorAll<HTMLElement>('.v')].filter((el) => r.intersectsNode(el)), a = vs[0], z = vs.at(-1)
  if (!a || !z) return null
  return [a, a.contains(r.startContainer) ? posIn(a, r.startContainer, r.startOffset) : posIn(a, a, 0), z.contains(r.endContainer) ? posIn(z, r.endContainer, r.endOffset) : posIn(z, z, z.childNodes.length)]
}
function useSelection(root: () => HTMLElement) {
  let timer = 0
  const change = () => {
    clearTimeout(timer)
    timer = window.setTimeout(async () => {
      if (drawing) return
      const x = pickText(root())
      if (!x) { if (sel()?.parts && !(document.activeElement as HTMLElement)?.closest?.('.draw, .bar, .study')) setSel(null); return }
      const b = +(x[0].closest('[data-b]') as HTMLElement).dataset.b!, d = await loadBook(prefs.ver, b)
      const all = await pieces(b, x[1], x[2]), c = all[0]?.c
      const parts = all.filter((p) => p.c === c) // las acciones trabajan sobre un solo capítulo
      if (!c || !parts.length) return
      // Selección nativa (pulsación larga, teclado) con el rotulador activo: también subraya
      if (pen()) { getSelection()?.removeAllRanges(); paint(toParts(b, all), pen() === 'erase' ? 0 : prefs.ink, prefs.ver); return }
      const text = parts.map((p) => plain(d.c[c - 1]![p.v - 1] ?? '').slice(p.s, p.e)).join(' ').trim()
      if (text) setSel({ b, c, v1: parts[0]!.v, v2: parts.at(-1)!.v, parts, text })
    }, 260)
  }
  const tap = (e: MouseEvent) => {
    const x = e.target as HTMLElement
    if (pen()) { if (x.closest('a.n')) e.preventDefault(); return }
    if (e.defaultPrevented || x.closest('a.fn, a.ref, button') || !getSelection()?.isCollapsed) return
    const v = x.closest<HTMLElement>('.v')
    if (x.closest('a.n')) { if (e.ctrlKey || e.metaKey) return; e.preventDefault() }
    if (!v) { if (x.closest('.pg, .scr')) setSel(null); return }
    const b = +(v.closest('[data-b]') as HTMLElement).dataset.b!, c = +v.dataset.c!, n = +v.dataset.v!
    const s = sel()
    if (linking()) { setLinkTo({ b, c, v1: n, v2: n }); return }
    if (s && !s.parts && s.b === b && s.c === c && s.v1 === n && s.v2 === n && !x.closest('a.n')) setSel(null)
    else setSel({ b, c, v1: n, v2: n })
    if (x.closest('a.n')) setPanel(panel() ?? 'community')
  }
  const copy = (e: ClipboardEvent) => {
    const s = sel()
    if (!s?.parts || !s.text || !root().contains(getSelection()?.anchorNode ?? null)) return
    e.clipboardData!.setData('text/plain', `«${s.text}» (${selLabel(s)}, ${verShort(version(prefs.ver), prefs.lang)})`)
    e.preventDefault()
  }
  onMount(() => {
    document.addEventListener('selectionchange', change)
    document.addEventListener('copy', copy)
    root().addEventListener('click', tap)
    onCleanup(() => { document.removeEventListener('selectionchange', change); document.removeEventListener('copy', copy); clearTimeout(timer) })
  })
}

const target = (): Ref => parsePath(path()) ?? (() => { const l = untrack(() => get<Ribbon>('pos:last')); return l ? { ...fromSpan(l.v, l.v) } : { b: 43, c: 1, v1: 0, v2: 0 } })()
function remember(s: Spot) {
  setSpot(s)
  put('pos:last', { v: s.id })
  const r = { b: s.b, c: unvid(s.id).c, v1: 0, v2: 0 }
  head(`${label(r, prefs.lang)} · ${verName(version(prefs.ver), prefs.lang)} | Berea`, refPath(r))
}

/** Al volver, lo que se estaba estudiando: el versículo elegido y la pestaña abierta. */
function reopen() {
  const x = back?.sel
  if (!x) { setSel(null); setPanel(null); return }
  const a = unvid(x[0]); setSel({ b: a.b, c: a.c, v1: a.v, v2: unvid(x[1]).v }); setPanel((back!.tab as Tab | undefined) ?? null)
}

// ---------- Libro 3D ----------
function BookView() {
  let stage!: HTMLDivElement, el!: HTMLDivElement, eng: Engine
  const [made, setMade] = createSignal<Engine>() // las casillas esperan a que exista el libro
  const [busy, setBusy] = createSignal(true)
  const [failed, setFailed] = createSignal(false)
  const [fit, setFit] = createSignal('')
  useSelection(() => el)
  usePen(() => el, true)
  onMount(() => {
    eng = new Engine(el, {
      decor, pen: () => !!pen(),
      busy: setBusy, failed: () => { setFailed(true); setBusy(false) },
      moved: (s) => {
        el.dataset.b = String(s.b)
        setFailed(false)
        remember(s)
        if (parsePath(location.pathname) || location.pathname === '/biblia') {
          const cur = parsePath(location.pathname)
          const inside = cur && cur.b === s.b && vid(s.b, cur.c, cur.v1 || 1) >= vid(s.b, s.c1, s.v1) && vid(s.b, cur.c, cur.v1 || 1) <= vid(s.b, s.c2, s.v2)
          if (!inside) quietReplace(refPath({ b: s.b, c: unvid(s.id).c, v1: 0, v2: 0 }))
        }
      },
    })
    const measure = () => eng.resize(stage.clientWidth - 112, stage.clientHeight - 74)
    measure()
    setMade(() => eng)
    createEffect(on(url, () => {
      if (!path().startsWith('/biblia')) return
      const r = target()
      void eng.open(back?.at ?? vid(r.b, r.c || 1, r.v1 || 1))
      if (back) reopen(); else setSel(parsePath(path())?.v1 ? { b: r.b, c: r.c, v1: r.v1, v2: r.v2 } : null)
    }))
    createEffect(on([size, () => prefs.size, () => prefs.cols, () => prefs.lines], () => { if (measure()) void eng.open(eng.anchor, false); else eng.refresh() }, { defer: true }))
    createEffect(on(() => prefs.ver, (v) => { eng.ver = v; setSel(null); void eng.open(eng.anchor, false) }, { defer: true }))
    createEffect(on(look, () => eng.refresh(), { defer: true }))
    createEffect(on(() => prefs.lang, () => void eng.open(eng.anchor, false), { defer: true })) // cambian los nombres de libro y capítulo
    // La lectura en voz alta pasa la página sola
    createEffect(on(speaking, (id) => { const s = spot(); if (id && s && (id < vid(s.b, s.c1, s.v1) || id > vid(s.b, s.c2, s.v2))) void eng.open(id) }))
    // Con el panel abierto el libro se desliza para dejar a la vista la página que se estudia,
    // sin encoger la letra ni volver a repartir el texto
    createEffect(() => {
      size(); prefs.size; prefs.cols; spot()
      if (!panel()) { setFit(''); return }
      const w = stage.clientWidth, room = w - 416, half = eng.pw + 14, x = sel()
      const right = eng.sideOf(x ? vid(x.b, x.c, x.v1) : eng.anchor)
      const mid = half * 2 <= room - 16 ? room / 2 : right ? room - 10 - half : 10 + half
      setFit(`translateX(${Math.round(mid - w / 2)}px)`)
    })
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, dialog, select, [role=radiogroup]') || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); void eng.step(1) }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); void eng.step(-1) }
      else if (e.key === 'Escape') { if (pen()) setPen(null); else if (panel()) setPanel(null); else setSel(null) }
    }
    addEventListener('keydown', key)
    onCleanup(() => { removeEventListener('keydown', key); eng.destroy() })
  })
  const ribbon = () => get<Ribbon>('ribbon:main')?.v
  const ribbonHere = () => { const s = spot(), r = ribbon(); return !!s && !!r && r >= vid(s.b, s.c1, s.v1) && r <= vid(s.b, s.c2, s.v2) }
  const first = () => spot()?.b === 1 && spot()?.page === 0
  const last = () => { const s = spot(); return s?.b === 66 && s.done && s.page + 2 >= s.pages }
  // Grosor de los cantos: avanza de izquierda a derecha según el libro
  const thick = () => { const s = spot(); return s ? (s.b - 1 + s.page / Math.max(1, s.pages)) / 66 : 0 }
  return (
    <div class="stage" ref={stage} classList={{ paneled: !!panel() }}>
      <button class="turn prev" disabled={first()} aria-label={t('prev_page')} title={t('prev_page')} onClick={() => void eng.step(-1)}><Icon n="left" size={26} /></button>
      <div class="bk-wrap" style={{ transform: fit() }}>
        <div class="bk" ref={el} style={{ '--tl': `${2 + thick() * 9}px`, '--tr': `${11 - thick() * 9}px` }}>
          <div class="board" /><div class="stack l" /><div class="stack r" />
          <div class="half l"><div class="pg l" /><div class="under l" /></div>
          <div class="half r"><div class="pg r" /><div class="under r" /></div>
          <div class="leaf" aria-hidden="true" />
          <div class="spine" />
          <Show when={ribbon()}>{(r) => (
            <button class="ribbon" classList={{ here: ribbonHere() }} aria-label={t('ribbon_go', { x: idLabel(r()) })} title={t('ribbon_go', { x: idLabel(r()) })}
              onClick={() => { const u = unvid(r()); go(refPath({ b: u.b, c: u.c, v1: u.v, v2: u.v })) }} />
          )}</Show>
        </div>
      </div>
      <button class="turn next" disabled={last()} aria-label={t('next_page')} title={t('next_page')} onClick={() => void eng.step(1)}><Icon n="right" size={26} /></button>
      <Show when={made()}>{(e) => <Pages eng={e} />}</Show>
      <Show when={busy()}><div class="over"><Loading /></div></Show>
      <Show when={failed()}><div class="over"><Failed retry={() => { setFailed(false); void eng.open(eng.anchor, false) }} /></div></Show>
    </div>
  )
}

// ---------- Lectura continua (celular) ----------
function ScrollView() {
  let el!: HTMLDivElement
  const at = createMemo(() => { url(); return target() }, undefined, { equals: (a, z) => a.b === z.b && a.c === z.c && a.v1 === z.v1 })
  const place = createMemo(() => `${at().b}.${at().c || 1}`)
  const [data, { refetch }] = createResource(() => [prefs.ver, at().b] as const, async ([ver, b]) => ({ ver, b, d: await loadBook(ver, b) }))
  /** El libro pedido. Mientras llega, el anterior no vale: puede no tener ni el capítulo. */
  const text = () => { const x = data.error ? undefined : data.latest; return x && x.b === at().b && x.ver === prefs.ver ? x.d : undefined }
  useSelection(() => el)
  usePen(() => el, false)
  const step = (d: 1 | -1) => {
    let b = at().b, c = (at().c || 1) + d
    if (c < 1) { if (b === 1) return; b--; c = book(b).ch } else if (c > book(b).ch) { if (b === 66) return; b++; c = 1 }
    go(refPath({ b, c, v1: 0, v2: 0 }))
  }
  const html = createMemo(() => {
    const d = text()
    if (!d) return ''
    const [b, c] = place().split('.').map(Number) as [number, number]
    look(); prefs.lines; prefs.lang
    const ver = prefs.ver, dec = decor(b, c)
    return chapterBlocks(d, ver, b, c, true).map((x) => blockHtml(x, b, ver, dec)).join('')
  })
  // Un repintado del mismo capítulo (llegan las marcas de la comunidad…) espera a que se suelte el texto
  // que se está seleccionando: cambiarlo debajo del dedo deshace la selección
  const held = () => { const s = getSelection(); return !!s && !s.isCollapsed && el.contains(s.anchorNode) }
  let shown = ''
  createEffect(() => {
    const h = html(), p = place(), draw = () => { el.innerHTML = h }
    if (!h || p !== shown || !held()) { shown = h && p; draw(); return }
    const free = () => { if (!held()) { document.removeEventListener('selectionchange', free); draw() } }
    document.addEventListener('selectionchange', free)
    onCleanup(() => document.removeEventListener('selectionchange', free))
  })
  const ready = createMemo(() => !!html())
  let seen: URL | undefined
  const mark = (id: number) => { const { b, c } = unvid(id); remember({ id, b, c1: c, v1: 1, c2: c, v2: text()?.c[c - 1]?.length ?? 1, page: 0, pages: 0, done: true }) }
  /** Guarda por qué versículo va la lectura; se llama cuando la página lleva un momento quieta. */
  const settle = () => {
    const v = [...el.querySelectorAll<HTMLElement>('.v')].find((x) => x.getBoundingClientRect().bottom > 130), id = v && vid(at().b, +v.dataset.c!, +v.dataset.v!)
    if (id && id !== spot()?.id) mark(id)
  }
  const show = (v: number, block: 'center' | 'start') => requestAnimationFrame(() => [...el.querySelectorAll<HTMLElement>('.v')].filter((x) => +x.dataset.v! <= v).at(-1)?.scrollIntoView({ block }))
  createEffect(on([ready, url, () => prefs.lang], ([ok, u], old) => {
    if (!ok || !path().startsWith('/biblia')) return
    const r = at(), c = r.c || 1
    if (seen === u) { // otra versión u otro idioma: se sigue en el mismo versículo, sin volver a seleccionar el de la dirección
      const id = untrack(spot)?.id ?? vid(r.b, c, 1)
      mark(id)
      if (old && !old[0] && id % 1000 > 1) show(id % 1000, 'start')
      return
    }
    seen = u
    mark(vid(r.b, c, r.v1 || 1))
    setPanel(null)
    const asked = !!parsePath(path())?.v1 && !back // sin versículo en la dirección se sigue donde se dejó, sin seleccionar nada
    if (back) reopen(); else setSel(asked ? { b: r.b, c, v1: r.v1, v2: r.v2 } : null)
    const y = back?.y
    if (y !== undefined) requestAnimationFrame(() => { scrollTo(0, y); settle() }) // cuando el texto ya está puesto
    else if (asked) show(r.v1, 'center')
    else if (r.v1 > 1) show(r.v1, 'start')
    else scrollTo(0, 0)
  }))
  // Lo elegido queda siempre a la vista: ni la barra de acciones ni el panel lo tapan
  createEffect(on([sel, panel], ([s, open]) => { if (s && !s.parts) requestAnimationFrame(() => {
    const r = el.querySelector(`.v[data-c="${s.c}"][data-v="${s.v1}"]`)?.getBoundingClientRect(), top = 122, low = innerHeight * (open ? 0.3 : 1) - (open ? 0 : 205)
    if (r && (r.bottom > low || r.top < top)) scrollBy({ top: Math.min(r.top - top, r.bottom > low ? r.bottom - low : 0) || r.top - top, behavior: 'smooth' })
  }) }))
  let still = 0
  const read = () => { clearTimeout(still); still = window.setTimeout(settle, 900) }
  addEventListener('scroll', read, { passive: true })
  onCleanup(() => { clearTimeout(still); removeEventListener('scroll', read) })
  createEffect(on(speaking, (id) => { if (id) el.querySelector(`.v[data-v="${id % 1000}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }))
  // Deslizar a los lados cambia de capítulo
  let x0 = 0, y0 = 0, t0 = 0
  const start = (e: TouchEvent) => { x0 = e.touches[0]!.clientX; y0 = e.touches[0]!.clientY; t0 = e.timeStamp }
  const end = (e: TouchEvent) => {
    if (pen()) return
    const dx = e.changedTouches[0]!.clientX - x0, dy = e.changedTouches[0]!.clientY - y0
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2.5 && e.timeStamp - t0 < 500 && getSelection()?.isCollapsed) step(dx < 0 ? 1 : -1)
  }
  return (
    <div class="scr" style={{ '--fs': `${SIZES[prefs.size]! + 1}px`, '--L': `${Math.round((SIZES[prefs.size]! + 1) * 1.62)}px` }} onTouchStart={start} onTouchEnd={end}>
      <Show when={data.error}><Failed retry={() => void refetch()} /></Show>
      <Show when={data.loading}><Loading /></Show>
      <article ref={el} class="txt" data-b={at().b} lang={textLang(prefs.ver, at().b)} dir={textDir(prefs.ver, at().b)} />
      <Show when={html()}>
        <nav class="scr-n">
          <PlanMark b={at().b} c={at().c || 1} />
          <button class="btn" disabled={at().b === 1 && (at().c || 1) === 1} onClick={() => step(-1)}><Icon n="left" size={18} />{t('prev_ch')}</button>
          <button class="btn" disabled={at().b === 66 && at().c === 22} onClick={() => step(1)}>{t('next_ch')}<Icon n="right" size={18} /></button>
        </nav>
      </Show>
    </div>
  )
}

// ---------- Lectura en voz alta, con las voces del propio dispositivo ----------
export async function listen() {
  const synth = window.speechSynthesis
  if (speaking()) { setSpeaking(null); synth.cancel(); return }
  const s = sel(), sp = spot()
  if (!sp || !synth) return
  const b = s?.b ?? sp.b, ver = prefs.ver, base = textLang(ver, b)
  const lang = base === 'zh-Hant' ? 'zh-TW' : base === 'tl' ? 'fil' : base === 'x-roman' ? '—' : base.split('-')[0]!
  const voices = await new Promise<SpeechSynthesisVoice[]>((r) => { const v = synth.getVoices(); if (v.length) r(v); else { synth.onvoiceschanged = () => r(synth.getVoices()); setTimeout(() => r(synth.getVoices()), 1200) } })
  const voice = voices.find((v) => v.lang.startsWith(lang) && v.localService) ?? voices.find((v) => v.lang.startsWith(lang))
  if (!voice) { toast(t('no_voice')); return }
  let { c, v } = s ? { c: s.c, v: s.v1 } : unvid(sp.id)
  const d = await loadBook(ver, b)
  setSel(null)
  synth.cancel()
  const next = () => {
    while (d.c[c - 1] && !d.c[c - 1]![v - 1]) { if (v > d.c[c - 1]!.length) { c++; v = 1 } else v++ }
    if (!d.c[c - 1]) { setSpeaking(null); return }
    const u = new SpeechSynthesisUtterance(plain(d.c[c - 1]![v - 1]!)), id = vid(b, c, v)
    u.voice = voice; u.lang = voice.lang; u.rate = 0.95
    u.onend = () => { if (speaking() === id) { v++; next() } }
    u.onerror = () => { if (speaking() === id) setSpeaking(null) }
    setSpeaking(id)
    synth.speak(u)
  }
  next()
}

export function toggleRibbon() {
  const s = spot(); if (!s) return
  const x = sel(), id = x ? vid(x.b, x.c, x.v1) : s.id
  put('ribbon:main', { v: id })
  toast(t('ribbon_set', { x: idLabel(id) }))
}

/** Al terminar el capítulo que toca en un plan, marcarlo sin salir de la Biblia. */
function PlanMark(p: { b: number; c: number; z?: number }) {
  const due = createMemo(() => dueAt(p.b, p.c, p.z ?? p.c))
  return <Show when={due()}>{(x) => {
    const name = () => readingLabel(x().r, prefs.lang)
    return <button class="btn main pl-m" onClick={() => { const { plan, k } = x(), i = plan.next, text = t('pl_marked', { x: name() }); toggle(plan.id, i, k); toast(text, { label: t('undo'), run: () => toggle(plan.id, i, k) }) }}><Icon n="check" size={20} />{t('pl_mark', { x: name() })}</button>
  }}</Show>
}

export default function Reader() {
  onCleanup(setWhere(() => { const x = sel(); return { name: idLabel(here()), v: here(), at: spot()?.id, sel: x ? [vid(x.b, x.c, x.v1), vid(x.b, x.c, x.v2)] : undefined, tab: panel() ?? undefined } }))
  backCloses(sel, () => { getSelection()?.removeAllRanges(); setSel(null) })
  backCloses(panel, () => setPanel(null))
  backCloses(linking, () => setLinking(null))
  backCloses(pen, () => setPen(null))
  onCleanup(() => { setSel(null); setPanel(null); setSpot(null); if (speaking()) { setSpeaking(null); speechSynthesis.cancel() } })
  return (
    <div class="reader" classList={{ book: bookMode() }}>
      <h1 class="sr">{spot() ? label({ b: spot()!.b, c: unvid(spot()!.id).c, v1: 0, v2: 0 }, prefs.lang) : t('bible')}</h1>
      <DrawBar />
      <Show when={bookMode()} fallback={<ScrollView />}><BookView /></Show>
      <Show when={bookMode() && spot() && !sel() && spot()!.done}><div class="plan-m"><PlanMark b={spot()!.b} c={spot()!.c1} z={spot()!.c2} /></div></Show>
      <Show when={panel()}><Study /></Show>
    </div>
  )
}
