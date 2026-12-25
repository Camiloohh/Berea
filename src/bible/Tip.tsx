// Vista previa de citas: muestra el texto de los versículos sin salir de la página.
import { createEffect, createResource, createSignal, For, Match, onCleanup, onMount, Show, Switch } from 'solid-js'
import { fromSpan, label, unvid, vid } from '../../shared/refs'
import { prefs, textDir, textLang, verShort, version } from '../lib/prefs'
import { t, tn } from '../lib/i18n'
import { Cited } from '../lib/rich'
import { crossRefs, loadBook, verses } from './data'
import { jump, setPanel, setSel, spot } from './state'
import { parsePath, refPath } from '../lib/router'
import { talkAt } from './talk'

type Target = { kind: 'ref'; a: number; z: number } | { kind: 'verse'; b: number; c: number; v: number } | { kind: 'note'; text: string }

export function VerseText(p: { a: number; z: number; max?: number; onReady?: () => void }) {
  const [text] = createResource(() => [p.a, p.z, prefs.ver] as const, ([a, z, ver]) => verses(ver, fromSpan(a, z)))
  const max = () => p.max ?? 6
  createEffect(() => { if (text.error || text()) p.onReady?.() })
  return (
    <Show when={!text.error} fallback={<span class="dim">{t('offline')}</span>}>
      <span class="vt" lang={textLang(prefs.ver, unvid(p.a).b)} dir={textDir(prefs.ver, unvid(p.a).b)}>
        <For each={text()?.slice(0, max())}>{(v) => <><Show when={(text()?.length ?? 0) > 1}><sup>{v.v}</sup></Show>{v.text} </>}</For>
        <Show when={(text()?.length ?? 0) > max()}>…</Show>
      </span>
    </Show>
  )
}

export function Tip() {
  const [target, setTarget] = createSignal<Target | null>(null)
  const [touch, setTouch] = createSignal(false)
  let box!: HTMLDivElement, anchor: Element | null = null, timer = 0
  const [refs] = createResource(() => { const x = target(); return x?.kind === 'verse' ? vid(x.b, x.c, x.v) : null }, (id) => crossRefs(id).then((r) => r.slice(0, 4)).catch(() => []))

  const place = () => {
    if (!anchor?.isConnected) return hide()
    const r = anchor.getClientRects()[0] ?? anchor.getBoundingClientRect()
    const w = box.offsetWidth, h = box.offsetHeight, m = 10
    const mid = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))
    let x = mid, y = r.bottom + m
    if (y + h > innerHeight - 8) {
      if (r.top - h - m >= 8) y = r.top - h - m
      else {
        // No cabe arriba ni abajo: al costado, sin tapar nunca lo que la abrió
        y = Math.max(8, Math.min(innerHeight - h - 8, r.top - h / 2))
        if (r.right + 14 + w < innerWidth) x = r.right + 14
        else if (r.left - 14 - w > 0) x = r.left - 14 - w
        else y = innerHeight - h - 8
      }
    }
    box.style.left = `${x}px`
    box.style.top = `${y}px`
  }
  const hide = () => { clearTimeout(timer); if (box.matches(':popover-open')) box.hidePopover(); setTarget(null); anchor = null }
  const read = async (el: Element): Promise<Target | null> => {
    const d = (el as HTMLElement).dataset
    if (d.ref) { const [a, z] = d.ref.split('-').map(Number); return { kind: 'ref', a: a!, z: z! } }
    if (d.n) { const r = parsePath((el as HTMLAnchorElement).pathname); return r ? { kind: 'verse', b: r.b, c: r.c, v: r.v1 } : null }
    const [v, i] = d.fn!.split('.').map(Number), c = +(el.closest('[data-c]') as HTMLElement).dataset.c!
    const b = +(el.closest('[data-b]') as HTMLElement).dataset.b!
    const notes = (await loadBook(prefs.ver, b)).f[c - 1]
    return { kind: 'note', text: (notes && notes[v!]?.[i!]) || '' }
  }
  const show = async (el: Element, byTouch = false) => {
    if (anchor === el && box.matches(':popover-open')) return
    const x = await read(el)
    if (!x || !el.isConnected) return
    anchor = el; setTouch(byTouch); setTarget(x)
    if (!box.matches(':popover-open')) box.showPopover()
    place()
  }
  const HOT = '[data-ref], a.n, a.fn'
  onMount(() => {
    const ro = new ResizeObserver(() => anchor && place())
    ro.observe(box)
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons) return
      const el = (e.target as Element).closest?.(HOT)
      clearTimeout(timer)
      if (box.contains(e.target as Node)) return
      if (el) timer = window.setTimeout(() => void show(el), anchor ? 120 : 320)
      else if (anchor) timer = window.setTimeout(hide, 280)
    }
    const focus = (e: FocusEvent) => {
      const el = (e.target as Element).closest?.(HOT)
      if (el && el.matches(':focus-visible') && !box.contains(el)) void show(el)
      else if (!box.contains(e.target as Node) && anchor) hide()
    }
    // Con el dedo, el primer toque muestra el texto; el botón "Ir" lleva al pasaje
    let pointer = 'mouse'
    const down = (e: PointerEvent) => { pointer = e.pointerType; if (anchor && !box.contains(e.target as Node) && !anchor.contains(e.target as Node)) hide() }
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('a.n')) hide() // el panel de estudio toma el relevo
      const el = (e.target as Element).closest?.('[data-ref], a.fn') as HTMLElement | null
      if (!el || e.ctrlKey || e.metaKey) return
      if (el.dataset.fn) { e.preventDefault(); void show(el, true); return }
      if (box.contains(el) || pointer === 'mouse') { e.preventDefault(); const [a, z] = el.dataset.ref!.split('-').map(Number); hide(); jump(fromSpan(a!, z!)) }
      else { e.preventDefault(); void show(el, true) }
    }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && anchor) { hide(); e.stopPropagation() } if (e.key === 'Enter' && (e.target as HTMLElement).dataset?.fn) void show(e.target as Element) }
    const scroll = (e: Event) => { if (anchor && !box.contains(e.target as Node)) hide() }
    document.addEventListener('pointerover', over)
    document.addEventListener('focusin', focus)
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('click', click, true)
    document.addEventListener('keydown', key, true)
    document.addEventListener('scroll', scroll, { capture: true, passive: true })
    onCleanup(() => {
      ro.disconnect()
      document.removeEventListener('pointerover', over); document.removeEventListener('focusin', focus); document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('click', click, true); document.removeEventListener('keydown', key, true); document.removeEventListener('scroll', scroll, { capture: true })
    })
  })
  const verse = () => { const x = target(); return x?.kind === 'verse' ? x : null }
  const study = (tab: 'refs' | 'community') => { const x = verse()!; hide(); setSel({ b: x.b, c: x.c, v1: x.v, v2: x.v }); setPanel(tab) }
  return (
    <div ref={box} class="tip" popover="manual" role="tooltip">
      <Switch>
        <Match when={target()?.kind === 'ref' && (target() as { a: number; z: number })}>
          {(x) => <>
            <b class="tip-h">{label(fromSpan(x().a, x().z), prefs.lang)} <small>{verShort(version(prefs.ver), prefs.lang)}</small></b>
            <p><VerseText a={x().a} z={x().z} /></p>
            <Show when={touch()}><button class="btn sm" onClick={() => { const y = x(); hide(); jump(fromSpan(y.a, y.z)) }}>{t('tip_go')}</button></Show>
          </>}
        </Match>
        <Match when={verse()}>
          {(x) => <>
            <b class="tip-h">{label({ b: x().b, c: x().c, v1: x().v, v2: x().v }, prefs.lang)}</b>
            <Show when={refs()?.length} fallback={<Show when={!refs.loading}><p class="dim">{t('refs_none')}</p></Show>}>
              <ul class="tip-refs"><For each={refs()}>{([a, z]) => (
                <li><a class="ref" href={refPath(fromSpan(a, z))} data-ref={`${a}-${z}`}>{label(fromSpan(a, z), prefs.lang)}</a> <VerseText a={a} z={z} max={1} /></li>
              )}</For></ul>
            </Show>
            <div class="row">
              <button class="btn sm" onClick={() => study('refs')}>{t('tip_open')}</button>
              <Show when={spot() && talkAt(x().b, x().c, x().v)}>{(n) => <button class="btn sm soft" onClick={() => study('community')}>{tn(n(), 'tip_n1', 'tip_n')}</button>}</Show>
            </div>
          </>}
        </Match>
        <Match when={target()?.kind === 'note' && (target() as { text: string })}>{(x) => <p><Cited text={x().text} /></p>}</Match>
      </Switch>
    </div>
  )
}
