import { createSignal } from 'solid-js'
export interface Toast { text: string; action?: { label: string; run: () => void } }
export const [current, setCurrent] = createSignal<Toast | null>(null)
let timer = 0
export function toast(text: string, action?: Toast['action']) {
  setCurrent({ text, action })
  clearTimeout(timer)
  timer = window.setTimeout(() => setCurrent(null), action ? 8000 : 4000)
}
