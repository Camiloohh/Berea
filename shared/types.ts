import type { Own } from './plans'
import type { Lang } from './refs'

export const POST_TYPES = ['comment', 'idea', 'question', 'teaching', 'sermon', 'testimony', 'revelation', 'word'] as const
export type PostType = (typeof POST_TYPES)[number]

/** Solo estos exigen título: lo demás se comparte como una conversación. */
export const TITLED: readonly PostType[] = ['teaching', 'sermon']

export interface User { id: number; name: string; role: 'user' | 'mod'; bio?: string }
export interface Post {
  id: number; type: PostType; title: string; body: string; lang: Lang
  a: number | null; z: number | null; word: string | null; strong: string | null; checked?: -1 | 0 | 1 // una palabra explicada: 1 = la verificó un moderador
  amens: number; replies: number; created: number; edited: number | null
  user_id: number; author: string
  amened: 0 | 1; saved: 0 | 1
  more?: 0 | 1 // el cuerpo viene recortado en las listas
  main?: 0 | 1 // en el panel de un pasaje: trata de él (1) o solo lo cita (0)
  hidden?: 0 | 1; reports?: number
}
export interface Comment { id: number; post_id: number; parent_id: number | null; user_id: number; author: string; body: string; amens: number; amened: 0 | 1; created: number; hidden?: 0 | 1 }
export interface Link { id: number; a1: number; z1: number; a2: number; z2: number; note: string; amens: number; amened: 0 | 1; user_id: number; author: string }
export interface Mark { id: string; data: string | null; updated: number }

// ---- grupos privados ----
/** Plan que lee el grupo. `k` cambia con cada plan nuevo: así no se mezclan los avances. */
export interface GroupPlan { p: string; s: string; own?: Own; k: string }
export interface Member { id: number; name: string; lead: 0 | 1; done: number; today: 0 | 1 }
export interface Group { id: number; name: string; about: string; code: string; plan: GroupPlan | null; created: number; lead: 0 | 1; me: number; members: Member[] }
export interface Talk { id: number; parent_id: number | null; user_id: number; author: string; body: string; created: number }

/** Pulso de la comunidad: aportes por libro, pasajes más hablados y preguntas sin responder. */
export interface Pulse { books: [number, number][]; hot: [number, number, number][]; ask: { id: number; title: string; body: string; author: string }[] }

export const LIMITS = { title: 140, body: 30_000, comment: 4000, note: 500, name: 40, bio: 300, word: 60, mark: 24_000, group: 60, about: 400 }
