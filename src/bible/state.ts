// Estado compartido entre el lector, el panel de estudio y la barra de acciones.
import { createSignal } from 'solid-js'
import { label, unvid, vid, type Ref } from '../../shared/refs'
import { prefs } from '../lib/prefs'
import { go, refPath } from '../lib/router'
import type { Spot } from './engine'

export interface Sel { b: number; c: number; v1: number; v2: number; parts?: { v: number; s: number; e: number; len: number }[]; text?: string }
export type Tab = 'community' | 'refs' | 'compare' | 'words' | 'note'

export const [sel, setSel] = createSignal<Sel | null>(null)
export const [panel, setPanel] = createSignal<Tab | null>(null)
export const [linking, setLinking] = createSignal<Sel | null>(null)
export const [linkTo, setLinkTo] = createSignal<Ref | null>(null)
export const [spot, setSpot] = createSignal<Spot | null>(null)
export const [backTo, setBackTo] = createSignal<number | null>(null)
export const [speaking, setSpeaking] = createSignal<number | null>(null)
export const [talkRev, setTalkRev] = createSignal(0) // sube cuando se publica algo, para refrescar las marcas
export const [dialog, setDialog] = createSignal<'pick' | 'search' | 'read' | 'ver' | 'cmp' | 'off' | null>(null)

export const selRef = (s: Sel): Ref => ({ b: s.b, c: s.c, v1: s.v1, v2: s.v2 })
export const selLabel = (s: Sel) => label(selRef(s), prefs.lang)
export const idLabel = (id: number) => { const { b, c, v } = unvid(id); return label({ b, c, v1: v, v2: v }, prefs.lang) }

/** Va a un pasaje recordando de dónde se venía, para ofrecer la vuelta. */
export function jump(r: Ref) {
  const s = spot()
  if (s && location.pathname.startsWith('/biblia')) {
    const from = sel() ? vid(sel()!.b, sel()!.c, sel()!.v1) : s.id
    if (from !== vid(r.b, r.c, r.v1)) setBackTo(from)
  }
  go(refPath(r))
}
