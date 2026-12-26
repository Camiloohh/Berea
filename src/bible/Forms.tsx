// Lo que busca quien estudia a fondo: la forma exacta de una palabra, sus variantes, el diccionario completo y la concordancia.
import { createMemo, createResource, createSignal, For, Show, type JSX } from 'solid-js'
import { bookName, fromSpan, label, unvid, vid } from '../../shared/refs'
import type { Part } from '../../shared/grammar'
import { t, tn } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { RefLink } from '../lib/rich'
import { Failed, Loading } from '../lib/ui'
import { concordance, dictionary, type Added, type Diff, type Gram, type Reading, type Word } from './data'
import { VerseText } from './Tip'

/** Una palabra tocada dentro de un versículo. */
export interface Touched { w: Word; id: number; i: number; code: string; diff?: Diff }

const loadGrammar = () => import('../../shared/grammar')
const lang = () => (prefs.lang === 'es' ? 0 : 1)
const cap = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase())
const quote = (s: string) => (prefs.lang === 'es' ? `«${s}»` : `“${s}”`)
/** Un apartado que no descarga ni dibuja nada hasta que se abre. */
export function Fold(p: { title: JSX.Element; children: JSX.Element; class?: string }) {
  const [open, setOpen] = createSignal(false)
  return <details class={`def ${p.class ?? ''}`} onToggle={(e) => { if (e.currentTarget.open) setOpen(true) }}><summary>{p.title}</summary><Show when={open()}><div class="fold">{p.children}</div></Show></details>
}

// ---- ediciones y manuscritos ----
const EDITIONS: Record<string, [name: string, es: string, en: string]> = {
  NA28: ['NA28', 'Nestle-Aland, 28.ª edición (2012). Base de casi todas las traducciones actuales.', 'Nestle-Aland, 28th edition (2012). The basis of nearly every modern translation.'],
  NA27: ['NA27', 'Nestle-Aland, 27.ª edición (1993).', 'Nestle-Aland, 27th edition (1993).'],
  Tyn: ['THGNT', 'Tyndale House, Cambridge (2017).', 'Tyndale House, Cambridge (2017).'],
  SBL: ['SBLGNT', 'Society of Biblical Literature (2010).', 'Society of Biblical Literature (2010).'],
  WH: ['WH', 'Westcott y Hort (1881).', 'Westcott and Hort (1881).'],
  Treg: ['Treg', 'Tregelles (1879).', 'Tregelles (1879).'],
  TR: ['TR', 'Textus Receptus, edición de Scrivener. Base de la Reina-Valera y la King James.', 'Textus Receptus, Scrivener’s edition. The basis of the Reina-Valera and the King James.'],
  Byz: ['Biz', 'Texto bizantino (2005): el de la mayoría de los manuscritos.', 'Byzantine text (2005): that of most manuscripts.'],
}
const EIGHT = Object.keys(EDITIONS)
const CODEX: Record<string, [string, string]> = { '01': ['Códice Sinaítico', 'Codex Sinaiticus'], '02': ['Códice Alejandrino', 'Codex Alexandrinus'], '03': ['Códice Vaticano', 'Codex Vaticanus'], '04': ['Códice Efraímita', 'Codex Ephraemi'], '05': ['Códice de Beza', 'Codex Bezae'], '06': ['Códice Claromontano', 'Codex Claromontanus'], '032': ['Códice de Washington', 'Codex Washingtonianus'], Coptic: ['versión copta', 'Coptic version'], Latin: ['versión latina', 'Latin version'], Syriac: ['versión siríaca', 'Syriac version'] }
const split = (s: string) => s.split('+').map((x) => x.replace(/[»«].*$/, ''))
const edName = (x: string) => (x === 'Byz' && lang() ? 'Byz' : EDITIONS[x]?.[0] ?? CODEX[x]?.[lang()] ?? x.replace(/^P(\d+)\*?$/, prefs.lang === 'es' ? 'papiro $1' : 'papyrus $1'))
const Eds = (p: { of: string[] }) => <span class="eds"><For each={[...new Set(p.of)]}>{(x) => <span title={EDITIONS[x]?.[1 + lang()]}>{edName(x)}</span>}</For></span>
const missing = (d: { eds: string; alt: Reading[] }) => { const has = new Set([d.eds, ...d.alt.map((a) => a.eds)].flatMap(split)); return EIGHT.filter((x) => !has.has(x)) }
/** ¿Alguna edición dice otra cosa? El orden de las palabras no cuenta. */
export const differs = (d?: Diff) => !!d && (!!d.ketiv || d.alt.length > 0 || missing(d).length > 0)
const moved = (eds: string) => eds.split('+').filter((x) => /[»«]/.test(x)).map((x) => x.replace(/[»«].*$/, '')).filter((x) => x in EDITIONS)
/** Pasajes que Nestle-Aland imprime entre corchetes dobles. */
const DOUBTED: [number, number][] = [[vid(41, 16, 9), vid(41, 16, 20)], [vid(42, 22, 43), vid(42, 22, 44)], [vid(42, 23, 34), vid(42, 23, 34)], [vid(43, 7, 53), vid(43, 8, 11)]]
const doubted = (id: number) => DOUBTED.some(([a, z]) => id >= a && id <= z)
const Gk = (p: { o: string; r: string; g: string }) => <><b lang="el">{p.o}</b> <i lang="x-roman">{p.r}</i><Show when={p.g}> {quote(p.g)}</Show></>
const Legend = () => <Fold title={t('ms_which')}><dl class="legend"><For each={EIGHT}>{(x) => <><dt>{edName(x)}</dt><dd>{EDITIONS[x]![1 + lang()]}</dd></>}</For></dl></Fold>

function Alternatives(p: { alt: Reading[]; gone: string[]; showParse?: boolean }) {
  const [g] = createResource(() => p.showParse, loadGrammar)
  return <>
    <For each={p.alt}>{(a) => <div class="alt"><small>{t('ms_instead')}</small> <Gk o={a.o} r={a.r} g={a.g[lang()]} /><Show when={g()}>{(m) => <small class="dim"> {m().parse(a.code, true, prefs.lang).main.map((x) => x.t).join(' · ')}</small>}</Show> <Eds of={split(a.eds)} /></div>}</For>
    <Show when={p.gone.length}><div class="alt"><small>{t('ms_gone')}</small> <Eds of={p.gone} /></div></Show>
  </>
}

type Item = { kind: 'word'; o: string; r: string; g: string; eds: string; alt: Reading[] } | { kind: 'add'; after: string; o: string; r: string; g: string; eds: string }
/** Todas las diferencias de un versículo, con las palabras seguidas reunidas en una sola frase. */
function differences(row: Word[], diffs: Diff[], added: Added[]): Item[] {
  const out: [number, Item][] = [], bare = (s: string) => s.replace(/[.,;·]+$/, '')
  const join = (a: string, z: string) => [a, z].filter(Boolean).join(' ')
  let last = -9
  for (const d of diffs) {
    if (!differs(d)) continue
    const w = row[d.i]!, key = split(d.eds).join('+'), prev = out.at(-1)?.[1]
    if (prev?.kind === 'word' && last === d.i - 1 && !d.alt.length && !prev.alt.length && prev.eds === key) { prev.o = join(prev.o, bare(w.o)); prev.r = join(prev.r, bare(w.r)); prev.g = join(prev.g, w.g[lang()]) }
    else out.push([d.i + 0.5, { kind: 'word', o: bare(w.o), r: bare(w.r), g: w.g[lang()], eds: key, alt: d.alt }])
    last = d.i
  }
  const adds: [number, Item][] = []
  for (const x of added) {
    const key = split(x.eds).join('+'), prev = adds.at(-1)
    if (prev && prev[0] === x.at && prev[1].eds === key) { const y = prev[1]; y.o = join(y.o, bare(x.o)); y.r = join(y.r, bare(x.r)); y.g = join(y.g, x.g[lang()]) }
    else adds.push([x.at, { kind: 'add', after: x.at ? bare(row[x.at - 1]?.o ?? '') : '', o: bare(x.o), r: bare(x.r), g: x.g[lang()], eds: key }])
  }
  return [...out, ...adds].sort((a, z) => a[0] - z[0]).map((x) => x[1])
}
/** Las diferencias entre ediciones griegas de un versículo. */
export function Variants(p: { row: Word[]; gram: Gram | undefined; id: number }) {
  const items = createMemo(() => (p.gram ? differences(p.row, p.gram.diffs, p.gram.added) : []))
  return (
    <Show when={items().length || doubted(p.id)}>
      <Fold class="ms" title={<>{t('ms_title')} <span class="n">{items().length || ''}</span></>}>
        <Show when={doubted(p.id)}><p>{t('ms_doubted')}</p></Show>
        <ul class="plain"><For each={items()}>{(x) => (
          <li>
            <Show when={x.kind === 'add' && x} fallback={<><Gk {...x} /> <Eds of={split(x.eds)} /><Alternatives alt={(x as Item & { kind: 'word' }).alt} gone={missing({ eds: x.eds, alt: (x as Item & { kind: 'word' }).alt })} /></>}>{(a) => <><small>{a().after ? t('ms_adds', { x: quote(a().after) }) : t('ms_adds0')}</small> <Gk {...a()} /> <Eds of={split(a().eds)} /></>}</Show>
          </li>
        )}</For></ul>
        <Legend />
      </Fold>
    </Show>
  )
}

// ---- la palabra en su versículo ----
export function Here(p: { at: Touched }) {
  const nt = () => unvid(p.at.id).b > 39
  const [g] = createResource(loadGrammar)
  const parsed = createMemo(() => (g() && p.at.code ? g()!.parse(p.at.code, nt(), prefs.lang) : null))
  const helped = (): Part[] => { const x = parsed(), seen = new Set<string>(); return x ? [...x.before, ...x.main, ...x.after].filter((y) => y.h && !seen.has(y.t) && seen.add(y.t)) : [] }
  const say = (x: Part[]) => x.map((y) => y.t).join(' · ')
  const all = () => !differs(p.at.diff)
  return (
    <section class="origin here">
      <h4>{t('here_title', { x: label(fromSpan(p.at.id, p.at.id), prefs.lang) })}</h4>
      <p class="as"><b lang={nt() ? 'el' : 'he'} dir="auto">{p.at.w.o}</b> <i lang="x-roman">{p.at.w.r}</i><Show when={p.at.w.g[lang()]}> <span>{quote(p.at.w.g[lang()])}</span></Show></p>
      <Show when={parsed()}>{(x) => <>
        <p class="parse"><b>{cap(say(x().main))}</b></p>
        <Show when={x().before.length}><p>{t('gr_before')} {say(x().before)}.</p></Show>
        <Show when={x().after.length}><p>{t('gr_after')} {say(x().after)}.</p></Show>
        <Show when={helped().length}><Fold title={t('gr_help')}><dl><For each={helped()}>{(y) => <><dt>{cap(y.t)}</dt><dd>{y.h}</dd></>}</For></dl></Fold></Show>
      </>}</Show>
      <Show when={p.at.diff?.ketiv}>{(k) => <p>{t('ketiv')} <b lang="he" dir="rtl">{k()}</b></p>}</Show>
      <Show when={nt()}>
        <Show when={!all()} fallback={<p class="dim">{t('ms_all')}</p>}>
          <div class="reads"><h5>{t('ms_word')}</h5><div class="alt"><small>{t('ms_has')}</small> <Eds of={split(p.at.diff!.eds)} /></div><Alternatives alt={p.at.diff!.alt} gone={missing(p.at.diff!)} showParse /></div>
        </Show>
        <Show when={p.at.diff && moved(p.at.diff.eds).length}><p class="dim">{t('ms_moved')} {moved(p.at.diff!.eds).map(edName).join(', ')}.</p></Show>
        <Show when={doubted(p.at.id)}><p>{t('ms_doubted')}</p></Show>
        <Show when={!all()}><Legend /></Show>
      </Show>
    </section>
  )
}

// ---- diccionario ----
/** Párrafos con negrita, cursiva y citas <43003016>; cada tabulador es un nivel, y un párrafo vacío separa dos palabras iguales. */
function Marked(p: { text: string }) {
  const parts = () => {
    const out: JSX.Element[] = []; let tag = ''
    for (const x of p.text.split(/(<[^>]+>)/)) {
      if (x[0] !== '<') { if (x) out.push(tag === 'b' ? <b>{x}</b> : tag === 'i' ? <i>{x}</i> : x) }
      else if (x[1] === '/') tag = ''
      else if (/^<[bi]>$/.test(x)) tag = x[1]!
      else { const [a, z = a] = x.slice(1, -1).split('-').map(Number) as [number, number?]; const r = fromSpan(a, z); out.push(<RefLink r={r}>{label(r, 'en')}</RefLink>) }
    }
    return out
  }
  const level = () => (/^\([a-z]\)/.test(p.text) ? 1 : p.text.match(/^\t*/)![0].length)
  return <Show when={p.text} fallback={<hr />}><p style={{ 'padding-left': `${level() * 14}px` }}>{parts()}</p></Show>
}
export function Dictionary(p: { k: string }) {
  const [text, { refetch }] = createResource(() => p.k, dictionary)
  return (
    <Show when={!text.error} fallback={<Failed retry={() => void refetch()} />}><Show when={!text.loading} fallback={<Loading />}>
      <Show when={text()} fallback={<p class="dim">{t('dict_none')}</p>}>{(x) => <><p class="dim">{t(p.k[0] === 'H' ? 'dict_note_he' : 'dict_note')}</p><div class="dict" lang="en"><For each={x().split('\n')}>{(line) => <Marked text={line} />}</For></div></>}</Show>
    </Show></Show>
  )
}

// ---- concordancia ----
const STEP = 12
export function Concordance(p: { k: string; n: number }) {
  const nt = p.k[0] === 'G'
  const [data, { refetch }] = createResource(() => [p.k, p.n] as const, ([k, n]) => Promise.all([concordance(k, n), loadGrammar()]))
  const [book, setBook] = createSignal(0)
  const [form, setForm] = createSignal('')
  const [n, setN] = createSignal(STEP)
  const groups = createMemo(() => { const x = data(); return x?.[0] ? x[0].forms.map((f) => cap(x[1].group(f.code, nt, prefs.lang))) : [] })
  const rows = () => data()?.[0]?.rows ?? []
  const inBook = (r: { id: number }) => !book() || unvid(r.id).b === book()
  const inForm = (r: { f: number[] }) => !form() || r.f.some((f) => groups()[f] === form())
  const shown = createMemo(() => rows().filter((r) => inBook(r) && inForm(r)))
  // Cada filtro cuenta lo que daría con el otro puesto
  const books = createMemo(() => { const m = new Map<number, number>(); for (const r of rows()) if (inForm(r)) { const b = unvid(r.id).b; m.set(b, (m.get(b) ?? 0) + 1) } return [...m] })
  const forms = createMemo(() => { const m = new Map<string, number>(); for (const r of rows()) if (inBook(r)) for (const g of new Set(r.f.map((f) => groups()[f]!))) m.set(g, (m.get(g) ?? 0) + 1); return [...m].sort((a, z) => z[1] - a[1]) })
  return (
    <Show when={!data.error} fallback={<Failed retry={() => void refetch()} />}><Show when={!data.loading} fallback={<Loading />}>
      <Show when={rows().length} fallback={<p class="dim">{t('words_none')}</p>}>
        <div class="filters">
          <select class="field sel" aria-label={t('conc_book')} onChange={(e) => { setBook(+e.currentTarget.value); setN(STEP) }}><option value="0" selected={!book()}>{t('conc_book')}</option><For each={books()}>{([b, k]) => <option value={b} selected={b === book()}>{bookName(b, prefs.lang)} ({k})</option>}</For></select>
          <Show when={forms().length > 1 || form()}><select class="field sel" aria-label={t('conc_form')} onChange={(e) => { setForm(e.currentTarget.value); setN(STEP) }}><option value="" selected={!form()}>{t('conc_form')}</option><For each={forms()}>{([f, k]) => <option value={f} selected={f === form()}>{f} ({k})</option>}</For></select></Show>
        </div>
        <p class="dim" role="status">{tn(shown().length, 'conc_n1', 'conc_n')}</p>
        <ul class="plain"><For each={shown().slice(0, n())}>{(r) => {
          const x = unvid(r.id), all = data()![0]!.forms
          return (
            <li class="xr">
              <RefLink r={fromSpan(r.id, r.id)}>{label(fromSpan(r.id, r.id), prefs.lang)}</RefLink><Show when={!x.v}> <small class="dim">{t('conc_title')}</small></Show>
              <For each={[...new Set(r.f)]}>{(f) => <div class="fm"><b lang={nt ? 'el' : 'he'} dir="auto">{all[f]!.o}</b> <small>{groups()[f]}<Show when={all[f]!.other}> · {t('conc_other')}</Show></small></div>}</For>
              <Show when={x.v}><p><VerseText a={r.id} z={r.id} /></p></Show>
            </li>
          )
        }}</For></ul>
        <Show when={shown().length > n()}><button class="btn soft sm" onClick={() => setN(n() + STEP * 2)}>{t('more')}</button></Show>
      </Show>
    </Show></Show>
  )
}
