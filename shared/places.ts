// Los pasajes del comparador de posturas. Aparte de sus textos (views.ts) para que el panel de estudio pese poco.
import type { Lang } from './refs'

export type T = Record<Lang, string>
export const b = (es: string, en: string): T => ({ es, en })
export interface Place { id: string; a: number; z: number; q: T }
/** El orden es el mismo que en views.ts. */
export const PLACES: Place[] = [
  { id: 'mil-anos', a: 66020001, z: 66020010, q: b('¿Qué son los mil años?', 'What are the thousand years?') },
  { id: 'cuando', a: 66001001, z: 66001003, q: b('¿Cuándo se cumple lo que vio Juan?', 'When is what John saw fulfilled?') },
  { id: 'olivos', a: 40024001, z: 40024036, q: b('¿Habla Jesús del año 70, del fin del mundo o de ambos?', 'Is Jesus speaking of the year 70, of the end of the world, or of both?') },
  { id: 'semanas', a: 27009024, z: 27009027, q: b('¿De quién y de cuándo habla la última semana?', 'Whom and what time does the last week speak of?') },
  { id: 'piedra', a: 27002031, z: 27002045, q: b('¿Cuándo llega el reino de la piedra?', 'When does the kingdom of the stone arrive?') },
  { id: 'arrebatamiento', a: 52004013, z: 52004018, q: b('¿Cuándo se reúnen los creyentes con Cristo?', 'When are believers gathered to Christ?') },
  { id: 'hombre-de-pecado', a: 53002001, z: 53002012, q: b('¿Quién es el hombre de pecado?', 'Who is the man of lawlessness?') },
  { id: 'todo-israel', a: 45011025, z: 45011029, q: b('¿Quién es «todo Israel»?', 'Who is “all Israel”?') },
  { id: 'sellados', a: 66007001, z: 66007010, q: b('¿Quiénes son los 144.000?', 'Who are the 144,000?') },
  { id: 'testigos', a: 66011001, z: 66011013, q: b('¿Quiénes son los dos testigos?', 'Who are the two witnesses?') },
  { id: 'bestia', a: 66013001, z: 66013018, q: b('¿Quién es la bestia y qué significa 666?', 'Who is the beast and what does 666 mean?') },
  { id: 'cielos-nuevos', a: 23065017, z: 23065025, q: b('¿Habla del milenio, de la iglesia o de la eternidad?', 'Is it about the millennium, the church or eternity?') },
  { id: 'entrega-del-reino', a: 46015020, z: 46015028, q: b('¿Cuándo reina Cristo y cuándo entrega el reino?', 'When does Christ reign and when does he hand over the kingdom?') },
]
export const passageAt = (id: number) => PLACES.filter((p) => p.a <= id && p.z >= id)
