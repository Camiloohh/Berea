import { createEffect, createResource, createSignal, For, on, onMount, Show, type JSX } from 'solid-js'
import { fromSpan, label } from '../../shared/refs'
import { LIMITS, type Comment, type Post } from '../../shared/types'
import { ago, t, tn, typeName } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { Rich, RefLink } from '../lib/rich'
import { go, path, refPath } from '../lib/router'
import { api, ApiError, attempt, needUser, user } from '../lib/session'
import { toast } from '../lib/toast'
import { Avatar, Confirm, Dialog, Failed, Grow, Icon, Loading, TYPE_ICON } from '../lib/ui'
import { head } from '../lib/head'
import { setTalkRev } from '../bible/state'
import { VerseText } from '../bible/Tip'
import { NotFound } from '../pages/Static'

export function AmenButton(p: { kind: 'post' | 'comment' | 'link' | 'talk'; id: number; n: number; on: boolean }) {
  const [on_, setOn] = createSignal(p.on)
  const [n, setN] = createSignal(p.n)
  createEffect(on(() => [p.on, p.n] as const, ([a, b]) => { setOn(a); setN(b) }, { defer: true }))
  const flip = async () => {
    if (!needUser()) return
    const v = !on_()
    setOn(v); setN((x) => x + (v ? 1 : -1))
    if (!(await attempt(() => api('/amen', { kind: p.kind, target: p.id, on: v })))) { setOn(!v); setN((x) => x + (v ? -1 : 1)) }
  }
  return <button class="act" classList={{ on: on_() }} aria-pressed={on_()} onClick={flip}><Icon n="heart" size={19} fill={on_()} />{t('amen')}<Show when={n()}><b>{n()}</b></Show></button>
}
function SaveButton(p: { post: Post }) {
  const [saved, setSaved] = createSignal(!!p.post.saved)
  const flip = async () => {
    if (!needUser()) return
    const v = !saved(); setSaved(v)
    if (!(await attempt(() => api('/save', { id: p.post.id, on: v })))) setSaved(!v)
  }
  return <button class="act" classList={{ on: saved() }} aria-pressed={saved()} onClick={flip}><Icon n="bookmark" size={19} fill={saved()} />{t(saved() ? 'saved_post' : 'save_post')}</button>
}
export function ReportDialog(p: { kind: 'post' | 'comment' | 'link' | 'talk'; id: number; onClose: () => void }) {
  const [why, setWhy] = createSignal('')
  const send = async () => { if (await attempt(() => api('/report', { kind: p.kind, target: p.id, reason: why() }))) toast(t('reported')); p.onClose() }
  return (
    <Dialog title={t('report_title')} onClose={p.onClose}>
      <Grow label={t('report_why')} placeholder={t('report_why')} value={why()} onInput={setWhy} max={300} rows={3} autofocus />
      <div class="row end"><button class="btn" onClick={p.onClose}>{t('cancel')}</button><button class="btn main" onClick={send}>{t('report_send')}</button></div>
    </Dialog>
  )
}
export const Passage = (p: { post: Post }) => <Show when={p.post.a}><RefLink r={fromSpan(p.post.a!, p.post.z!)}>{label(fromSpan(p.post.a!, p.post.z!), prefs.lang)}</RefLink></Show>

function Head(p: { post: Post; bare?: boolean }) {
  return (
    <header class="post-h">
      <a href={`/persona/${p.post.user_id}`} tabindex="-1" aria-hidden="true"><Avatar id={p.post.user_id} name={p.post.author} /></a>
      <div>
        <a class="who" href={`/persona/${p.post.user_id}`}>{p.post.author}</a>
        <small><Icon n={TYPE_ICON[p.post.type]} size={15} />{typeName(p.post.type)} · {ago(p.post.created)}<Show when={p.post.edited}> · {t('edited')}</Show><Checked post={p.post} /></small>
      </div>
      <Show when={!p.bare}><Passage post={p.post} /></Show>
    </header>
  )
}
/** Solo las palabras llevan etiqueta: nadie debería confundir una propuesta con un dato comprobado. */
const Checked = (p: { post: Post }) => <Show when={p.post.type === 'word'}><span class="chk" classList={{ ok: p.post.checked === 1 }}><Show when={p.post.checked === 1}><Icon n="check" size={14} /></Show>{t(p.post.checked === 1 ? 'word_ok' : 'word_wait')}</span></Show>
const Title = (p: { post: Post }) => <>{p.post.word ? <><b class="term">{p.post.word}</b><Show when={p.post.strong}> <small class="dim">{t(p.post.strong![0] === 'H' ? 'hebrew' : 'greek')}</small></Show> </> : null}{p.post.title}</>

export function PostCard(p: { post: Post; compact?: boolean }) {
  const link = () => `/aporte/${p.post.id}`
  // El pasaje viaja dentro del aporte, como una publicación citada
  const quoted = () => !p.compact && !!p.post.a && p.post.a % 1000 > 0
  const [reply, setReply] = createSignal(false)
  const [sent, setSent] = createSignal<string[]>([])
  const count = () => p.post.replies + sent().length
  return (
    <article class="post card" classList={{ compact: p.compact }}>
      <Head post={p.post} bare={quoted()} />
      <Show when={p.post.title || p.post.word}><h3><a href={link()}><Title post={p.post} /></a></h3></Show>
      <Rich text={p.post.more ? p.post.body.replace(/\s+\S*$/, '') + '…' : p.post.body} />
      <Show when={p.post.more}><a class="btn soft sm" href={link()}>{t('read_all')}</a></Show>
      <Show when={quoted()}><a class="pq" href={refPath(fromSpan(p.post.a!, p.post.z!))}><b>{label(fromSpan(p.post.a!, p.post.z!), prefs.lang)}</b><VerseText a={p.post.a!} z={p.post.z!} max={3} /></a></Show>
      <footer class="acts">
        <AmenButton kind="post" id={p.post.id} n={p.post.amens} on={!!p.post.amened} />
        <button class="act" aria-expanded={reply()} onClick={() => setReply(!reply())}><Icon n="chat" size={19} />{t('reply')}</button>
        <Show when={!p.compact}><SaveButton post={p.post} /></Show>
        <Show when={count()}><a class="act seen" href={link()}>{tn(count(), 'reply1', 'replies')}</a></Show>
      </footer>
      <For each={sent()}>{(x) => <div class="cm mini"><Avatar id={user()?.id ?? 0} name={user()?.name ?? ''} size={30} /><div><Rich text={x} /></div></div>}</For>
      <Show when={reply()}><CommentBox to={`/posts/${p.post.id}/comments`} autofocus onDone={(x) => { setSent([...sent(), x]); setReply(false) }} /></Show>
    </article>
  )
}

export function PostList(p: { items: Post[]; empty: JSX.Element }) {
  return <div class="feed"><For each={p.items} fallback={<Show when={typeof p.empty === 'string'} fallback={p.empty}><div class="empty"><p>{p.empty}</p></div></Show>}>{(x) => <PostCard post={x} />}</For></div>
}

export function CommentBox(p: { to: string; label?: string; ok?: string; parent?: number; onDone: (text: string) => void; autofocus?: boolean }) {
  let area!: HTMLTextAreaElement
  if (p.autofocus) onMount(() => area.focus())
  const [text, setText] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const send = async (e: Event) => {
    e.preventDefault()
    if (!needUser()) return
    setBusy(true)
    const ok = await attempt(() => api(p.to, { body: text(), parent_id: p.parent }))
    setBusy(false)
    if (ok) { const x = text().trim(); setText(''); p.onDone(x) }
  }
  return (
    <form class="quick" onSubmit={send}>
      <Grow label={p.label ?? t('comment_ph')} placeholder={p.label ?? t('comment_ph')} value={text()} onInput={setText} max={LIMITS.comment} ref={(el) => (area = el)} />
      <div class="row"><button class="btn main sm" disabled={busy() || !text().trim()}>{p.ok ?? t('reply')}</button></div>
    </form>
  )
}

export default function PostPage() {
  const id = () => +path().split('/')[2]!
  const [data, { refetch }] = createResource(() => [id(), user()?.id] as const, ([n]) => api<{ post: Post; comments: Comment[] }>(`/posts/${n}`))
  createEffect(() => { const x = data.latest?.post; if (x) head(`${x.title || x.word || x.body.slice(0, 60)} | Berea`, `/aporte/${x.id}`) })
  const [ask, setAsk] = createSignal<{ kind: 'post' | 'comment'; id: number } | null>(null)
  const [rep, setRep] = createSignal<{ kind: 'post' | 'comment'; id: number } | null>(null)
  const [answer, setAnswer] = createSignal(0)
  const can = (owner: number) => user()?.id === owner || user()?.role === 'mod'
  const remove = async (x: { kind: 'post' | 'comment'; id: number }) => {
    if (!(await attempt(() => api(`/${x.kind}s/${x.id}`, undefined, 'DELETE')))) return
    toast(t('deleted'))
    if (x.kind === 'post') { setTalkRev(Date.now()); go('/comunidad') } else void refetch()
  }
  const One = (q: { c: Comment }) => (
    <article class="cm" id={`c${q.c.id}`}>
      <Avatar id={q.c.user_id} name={q.c.author} size={32} />
      <div>
        <p class="cm-h"><a class="who" href={`/persona/${q.c.user_id}`}>{q.c.author}</a> <small>{ago(q.c.created)}</small></p>
        <Rich text={q.c.body} />
        <div class="acts">
          <AmenButton kind="comment" id={q.c.id} n={q.c.amens} on={!!q.c.amened} />
          <button class="act" onClick={() => setAnswer(answer() === q.c.id ? 0 : q.c.id)}>{t('reply')}</button>
          <Show when={can(q.c.user_id)} fallback={<button class="act" onClick={() => needUser() && setRep({ kind: 'comment', id: q.c.id })}>{t('report')}</button>}><button class="act" onClick={() => setAsk({ kind: 'comment', id: q.c.id })}>{t('delete')}</button></Show>
        </div>
        <Show when={answer() === q.c.id}><CommentBox to={`/posts/${q.c.post_id}/comments`} parent={q.c.id} autofocus onDone={() => { setAnswer(0); void refetch() }} /></Show>
      </div>
    </article>
  )
  const missing = () => data.error instanceof ApiError && data.error.code === 'not_found'
  return (
    <main class="page narrow">
      <a class="btn soft sm" href="/comunidad"><Icon n="left" size={18} />{t('community')}</a>
      <Show when={!data.error} fallback={missing() ? <NotFound /> : <Failed retry={() => void refetch()} />}>
        <Show when={data.latest} fallback={<Loading />}>{(d) => <>
          <article class="post full">
            <Head post={d().post} />
            <Show when={d().post.hidden}><p class="warn">{t('mod_hidden')}</p></Show>
            <Show when={d().post.title || d().post.word}><h1><Title post={d().post} /></h1></Show>
            <Rich text={d().post.body} />
            <footer class="acts">
              <AmenButton kind="post" id={d().post.id} n={d().post.amens} on={!!d().post.amened} />
              <SaveButton post={d().post} />
              <button class="act" onClick={async () => { try { await navigator.clipboard.writeText(location.href); toast(t('copied_link')) } catch { /* sin permiso */ } }}><Icon n="share" size={19} />{t('share')}</button>
              <Show when={user()?.id === d().post.user_id}><a class="act" href={`/comunidad/nuevo?edit=${d().post.id}`}><Icon n="pen" size={19} />{t('edit')}</a></Show>
              <Show when={user()?.role === 'mod' && d().post.type === 'word'}><button class="act" onClick={async () => { if (await attempt(() => api('/mod', { kind: 'post', target: d().post.id, action: d().post.checked === 1 ? 'uncheck' : 'check' }))) void refetch() }}><Icon n="check" size={19} />{t(d().post.checked === 1 ? 'mod_uncheck' : 'mod_check')}</button></Show>
              <Show when={can(d().post.user_id)} fallback={<button class="act" onClick={() => needUser() && setRep({ kind: 'post', id: d().post.id })}><Icon n="flag" size={19} />{t('report')}</button>}><button class="act" onClick={() => setAsk({ kind: 'post', id: d().post.id })}><Icon n="trash" size={19} />{t('delete')}</button></Show>
            </footer>
          </article>
          <section class="cms">
            <h2>{t('comments')}</h2>
            <CommentBox to={`/posts/${d().post.id}/comments`} onDone={() => void refetch()} />
            <For each={d().comments.filter((c) => !c.parent_id)} fallback={<p class="dim">{t('no_comments')}</p>}>{(c) => (
              <div class="thread"><One c={c} /><div class="kids"><For each={d().comments.filter((x) => x.parent_id === c.id)}>{(x) => <One c={x} />}</For></div></div>
            )}</For>
          </section>
        </>}</Show>
      </Show>
      <Show when={ask()}>{(x) => <Confirm text={t(x().kind === 'post' ? 'delete_post_q' : 'delete_comment_q')} ok={t('delete')} onOk={() => void remove(x())} onClose={() => setAsk(null)} />}</Show>
      <Show when={rep()}>{(x) => <ReportDialog kind={x().kind} id={x().id} onClose={() => setRep(null)} />}</Show>
    </main>
  )
}
