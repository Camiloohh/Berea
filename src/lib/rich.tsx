import { For, type JSX } from 'solid-js'
import { findRefs, span, type Ref } from '../../shared/refs'
import { refPath } from './router'

export const RefLink = (p: { r: Ref; children: JSX.Element }) => <a class="ref" href={refPath(p.r)} data-ref={span(p.r).join('-')}>{p.children}</a>

/** Texto con citas bíblicas convertidas en enlaces con vista previa. */
export function Cited(p: { text: string }) {
  const parts = () => {
    const out: JSX.Element[] = []
    let at = 0
    for (const f of findRefs(p.text)) {
      if (f.start > at) out.push(p.text.slice(at, f.start))
      out.push(<RefLink r={f.ref}>{p.text.slice(f.start, f.end)}</RefLink>)
      at = f.end
    }
    out.push(p.text.slice(at))
    return out
  }
  return <>{parts()}</>
}
const Inline = (p: { text: string }) => <For each={p.text.split(/\*\*(.+?)\*\*/)}>{(s, i) => (i() % 2 ? <strong><Cited text={s} /></strong> : <Cited text={s} />)}</For>

/** Formato mínimo: párrafos, «## subtítulo», «- lista», «> cita» y **negrita**. Nunca interpreta HTML. */
export function blocksOf(source: string) {
  const out: { k: 'p' | 'h' | 'l' | 'q'; lines: string[] }[] = []
  for (const line of source.split('\n')) {
    const m = line.match(/^(##? |- |> )(.*)$/)
    const k = !m ? 'p' : m[1]![0] === '#' ? 'h' : m[1]![0] === '-' ? 'l' : 'q'
    const text = m ? m[2]! : line
    const last = out.at(-1)
    if (!line.trim()) { out.push({ k: 'p', lines: [] }); continue }
    if (last && last.k === k && last.lines.length && k !== 'h') last.lines.push(text)
    else out.push({ k, lines: [text] })
  }
  return out.filter((b) => b.lines.length)
}
export function Rich(p: { text: string }) {
  const lines = (l: string[]) => <For each={l}>{(s, i) => <>{i() ? <br /> : null}<Inline text={s} /></>}</For>
  return (
    <div class="rich">
      <For each={blocksOf(p.text)}>{(b) => b.k === 'h' ? <h3><Inline text={b.lines[0]!} /></h3>
        : b.k === 'l' ? <ul><For each={b.lines}>{(s) => <li><Inline text={s} /></li>}</For></ul>
        : b.k === 'q' ? <blockquote>{lines(b.lines)}</blockquote> : <p>{lines(b.lines)}</p>}</For>
    </div>
  )
}
