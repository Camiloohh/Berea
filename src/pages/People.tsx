import { createResource, createSignal, For, Show } from 'solid-js'
import { LIMITS, type PostType, type User } from '../../shared/types'
import { Endless } from '../community/Feed'
import { ago, t, tn, typeName } from '../lib/i18n'
import { forget } from '../lib/marks'
import { Rich } from '../lib/rich'
import { go, path } from '../lib/router'
import { api, attempt, setUnread, setUser, user } from '../lib/session'
import { toast } from '../lib/toast'
import { Avatar, Confirm, Failed, Grow, Loading } from '../lib/ui'
import { NotFound } from './Static'

export function Person() {
  const id = () => +path().split('/')[2]!
  const [who, { refetch }] = createResource(id, (n) => api<User & { created: number; posts: number }>(`/users/${n}`))
  const [edit, setEdit] = createSignal(false)
  const [ask, setAsk] = createSignal(false)
  const [name, setName] = createSignal('')
  const [bio, setBio] = createSignal('')
  const save = async (e: Event) => {
    e.preventDefault()
    if (!(await attempt(() => api('/me', { name: name(), bio: bio() }, 'PATCH')))) return
    setUser({ ...user()!, name: name().trim(), bio: bio() }); setEdit(false); toast(t('profile_saved')); void refetch()
  }
  const drop = async () => { if (await attempt(() => api('/me', undefined, 'DELETE'))) { forget(); setUser(null); toast(t('deleted')); go('/') } }
  return (
    <main class="page narrow">
      <Show when={!who.error} fallback={<NotFound />}><Show when={who.latest} fallback={<Loading />}>{(u) => <>
        <header class="person">
          <Avatar id={u().id} name={u().name} size={72} />
          <div><h1>{u().name}</h1><p class="dim">{u().role === 'mod' ? t('moderator') + ' · ' : ''}{tn(u().posts, 'n_posts1', 'n_posts')} · {t('member_since', { x: ago(u().created) })}</p></div>
          <Show when={user()?.id === u().id}><button class="btn" onClick={() => { setName(u().name); setBio(u().bio ?? ''); setEdit(!edit()) }}>{t('edit')}</button></Show>
        </header>
        <Show when={edit()} fallback={<Show when={u().bio}><p class="pre">{u().bio}</p></Show>}>
          <form class="form card pad" onSubmit={save}>
            <label><span>{t('name')}</span><input class="field" value={name()} maxLength={LIMITS.name} required minLength={2} onInput={(e) => setName(e.currentTarget.value)} /></label>
            <div class="lab"><span>{t('bio')}</span><Grow label={t('bio')} placeholder={t('bio_ph')} value={bio()} onInput={setBio} max={LIMITS.bio} /></div>
            <div class="row between"><button type="button" class="link bad" onClick={() => setAsk(true)}>{t('delete_account')}</button><button class="btn main">{t('save')}</button></div>
          </form>
        </Show>
        <Endless query={`user=${u().id}`} empty={t('feed_empty')} />
      </>}</Show></Show>
      <Show when={ask()}><Confirm text={t('delete_account_q')} ok={t('delete_account')} onOk={() => void drop()} onClose={() => setAsk(false)} /></Show>
    </main>
  )
}

interface Notice { id: number; post_id: number; body: string; created: number; user_id: number; author: string; title: string; type: PostType; word: string | null; fresh: 0 | 1 }
export function Notices() {
  const [data, { refetch }] = createResource(user, () => api<{ items: Notice[] }>('/notices').then((r) => { setUnread(0); return r.items }))
  return (
    <main class="page narrow"><h1>{t('notices')}</h1>
      <Show when={!data.error} fallback={<Failed retry={() => void refetch()} />}><Show when={!data.loading} fallback={<Loading />}>
        <ul class="plain rows"><For each={data()} fallback={<div class="empty"><p>{t('notices_empty')}</p></div>}>{(n) => (
          <li><a class="card notice" classList={{ fresh: !!n.fresh }} href={`/aporte/${n.post_id}`}><Avatar id={n.user_id} name={n.author} /><div><p><b>{t('notice_reply', { x: n.author })}</b> {n.word || n.title || typeName(n.type)} <small class="dim">{ago(n.created)}</small></p><p class="dim">{n.body}</p></div></a></li>
        )}</For></ul>
      </Show></Show>
    </main>
  )
}

interface Flagged { kind: string; id: number; body: string; post_id: number | null; reports: number; hidden: 0 | 1; author: string; reasons: string | null }
interface Pending { id: number; word: string; strong: string | null; title: string; body: string; author: string }
export function Mod() {
  const [data, { refetch }] = createResource(() => user()?.role === 'mod', () => api<{ items: Flagged[]; words: Pending[] }>('/mod'))
  const [ban, setBan] = createSignal<Flagged | null>(null)
  const act = async (x: { kind: string; id: number }, action: string) => { if (await attempt(() => api('/mod', { kind: x.kind, target: x.id, action }))) void refetch() }
  return (
    <main class="page narrow"><h1>{t('mod')}</h1>
      <Show when={user()?.role === 'mod'} fallback={<NotFound />}><Show when={!data.error} fallback={<Failed retry={() => void refetch()} />}><Show when={data.latest} fallback={<Loading />}>{(d) => <>
        <Show when={!d().items.length && !d().words.length}><div class="empty"><p>{t('mod_empty')}</p></div></Show>
        <Show when={d().words.length}><section class="rows"><h2>{t('mod_words')}</h2><p class="dim">{t('mod_words_hint')}</p><For each={d().words}>{(x) => (
          <article class="card pad"><p class="dim">{x.author}</p><h3><b class="term">{x.word}</b> <small class="dim">{x.strong}</small> {x.title}</h3><Rich text={x.body} />
            <div class="row"><button class="btn sm main" onClick={() => void act({ kind: 'post', id: x.id }, 'check')}>{t('mod_check')}</button><button class="btn sm" onClick={() => void act({ kind: 'post', id: x.id }, 'uncheck')}>{t('mod_skip')}</button><a class="btn sm soft" href={`/aporte/${x.id}`}>{t('read_all')}</a></div></article>
        )}</For></section></Show>
        <Show when={d().items.length}><section class="rows"><h2>{t('mod_reported')}</h2><For each={d().items}>{(x) => (
          <article class="card pad"><p class="dim">{x.author} · {t('mod_reports', { n: x.reports })}{x.hidden ? ` · ${t('mod_hidden')}` : ''}</p><p class="pre">{x.body}</p><Show when={x.reasons}><p class="xr-n">{x.reasons}</p></Show>
            <div class="row"><button class="btn sm" onClick={() => void act(x, 'keep')}>{t('mod_keep')}</button><button class="btn sm danger" onClick={() => void act(x, 'remove')}>{t('mod_remove')}</button><button class="btn sm" onClick={() => setBan(x)}>{t('mod_ban')}</button><Show when={x.post_id}><a class="btn sm soft" href={`/aporte/${x.post_id}`}>{t('read_all')}</a></Show></div></article>
        )}</For></section></Show>
      </>}</Show></Show></Show>
      <Show when={ban()}>{(x) => <Confirm text={t('mod_ban_q', { x: x().author })} ok={t('mod_ban')} onOk={() => void act(x(), 'ban')} onClose={() => setBan(null)} />}</Show>
    </main>
  )
}
