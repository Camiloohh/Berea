// Planes de lectura. Cada día lleva lecturas de largo parecido: se reparten por el largo del texto, no por capítulos.
import { BOOKS, book } from './books'
import { bookName, findRefs, label, fromSpan, span, unvid, vid, type Lang } from './refs'

/** Una lectura: rango de versículos o de capítulos enteros seguidos de un libro. */
export type Reading = [a: number, z: number]
export interface Own { f: number; t: number; d: number } // plan propio: del libro f al t en d días
export interface Plan { id: string; days: number; es: [title: string, sub: string]; en: [title: string, sub: string] }

/** Largo de cada capítulo en la Reina-Valera 1909, en bloques de 350 letras (base 36). */
const LEN = 'b8988888979769669cf7a87oacg8beja6b9cdb88jeecabe9aa 68ab9a9ddc4k9dae6a98bab6cd8gid6e9ecdacfb 767f9bee99g3omdf79cb7cg7khc iahjcaqa9ce5ahej5f9bcfa86l8ad6hfd8d6 heblc8b8c8de899998889b88798qc9dha4 8b8a8cdgcia7c7f49be4ej8f dacabhden7g6a98f5eela 9a79 af7a6a77dc7band9obah7bc9jc5b6d5 adf699c759bdgefadfkcbccb lkcb7enuccieedde9jajcl 9abhddcdggaaace9igg9a9k8d ad6cajc7e5de55aca694c8a88bbce 79787ka8d87796766e5h96bddb3dgdbfbhea 5f8b8bbeae 59da98hakabfd ab876759e1 956567557556658544778636135657967938696576 23223343552222234c4238235353337355739545342753235553226333532333442a926566335h4542433424c4331533322127589b937222224416z1121222212214114622633234524321 8576586848876888767777887767696 5a7574878645 55456445 b883c5988c728c3664a26968575cae469749f74bb99ca468b5a6575587995585bb 7ebcbcdab9a7aa99b9787bg4fba8e9hjbb9f9d899a6h2b3ggkpf bbb85 c3a787a869aaaa3pac5mdbja79db999eec5gbackb8cecbaf 8mfiedece9j5 48265364664453 7d8 665695657 9 7344 6556667 557 687 768 6a 9445465a75764a 7882 7867fb8acdagiaba9cabfcdeenk6 ca9cdibbggbfbmd6 lfcedhgjleijcbabacedbjgg e7bfekeicbgfb98a8dfa9 af9df5kdfga9i9eedafdfad9acfc b998888ea7c657b8 967757d499a94ch7 9567757867a85 789975 876997 9977 a886 48567 565 745588 6856 645 6 57665795bceb8 88657 a9975 8a8 3b877 5 5 a 8b956776849779488b97a8'.split(' ')
const weight = (id: number) => { const { b, c } = unvid(id); return parseInt(LEN[b - 1]![c - 1]!, 36) }
const chapters = (from: number, to = from) => BOOKS.slice(from - 1, to).flatMap((b) => Array.from({ length: b.ch }, (_, i) => vid(b.n, i + 1, 0)))
/** «Gen 1-11; Job»: libros enteros o tramos de capítulos. */
const pick = (s: string) => s.split(';').flatMap((x) => {
  const m = x.trim().match(/^(\w+)(?: (\d+)(?:-(\d+))?)?$/)!, b = BOOKS.find((k) => k.osis === m[1])!
  return m[2] ? Array.from({ length: +(m[3] ?? m[2]) - +m[2] + 1 }, (_, i) => vid(b.n, +m[2]! + i, 0)) : chapters(b.n)
})
/** Reparte capítulos en días sin partir ninguno. Con menos capítulos que días, algunos días quedan libres. */
function share(chs: number[], days: number): Reading[][] {
  const out: Reading[][] = Array.from({ length: days }, () => []), n = chs.length, total = chs.reduce((s, c) => s + weight(c), 0)
  let sum = 0, day = -1
  chs.forEach((ch, i) => {
    const w = weight(ch), want = Math.min(days - 1, Math.floor(((sum + w / 2) / total) * days))
    day = n >= days ? Math.max(Math.min(want, day + 1), days - (n - i), 0) : want
    sum += w
    // Capítulos seguidos del mismo libro son una sola lectura
    const last = out[day]!.at(-1)
    if (last && last[1] === ch - 1) last[1] = ch + 999
    else out[day]!.push([ch, ch + 999])
  })
  return out
}
const verses = (...days: string[]): Reading[][] => days.map((d) => findRefs(d).map((f) => span(f.ref)))

const PSALMS = 'Ps 1-41;Ps 51-72;Ps 86;Ps 101;Ps 103;Ps 108-110;Ps 138-145'
const CHRON = `Gen 1-11;Job;Gen 12-50;Exod;Lev;Num;Deut;Josh;Judg;Ruth;1Sam;1Chr 1-10;2Sam;1Chr 11-29;${PSALMS};1Kgs 1-4;Prov;Song;1Kgs 5-11;2Chr 1-9;Eccl;Ps 42-50;Ps 73-85;Ps 87-89;1Kgs 12-22;2Chr 10-20;Obad;2Kgs 1-14;2Chr 21-25;Joel;Jonah;Amos;Hos;2Kgs 15-17;2Chr 26-28;Isa 1-39;Mic;2Kgs 18-20;2Chr 29-32;Isa 40-66;Nah;2Kgs 21-23;2Chr 33-35;Zeph;Hab;Jer;2Kgs 24-25;2Chr 36;Lam;Ezek;Dan;Ps 90-100;Ps 102;Ps 104-107;Ps 111-137;Ps 146-150;Ezra 1-6;Hag;Zech;Esth;Ezra 7-10;Neh;Mal;Mark;Matt;Luke;John;Acts 1-14;Jas;Gal;Acts 15-18;1Thess;2Thess;Acts 19;1Cor;2Cor;Rom;Acts 20-28;Eph;Phil;Col;Phlm;1Tim;Titus;1Pet;2Tim;2Pet;Jude;Heb;1John;2John;3John;Rev`

const MAKE: Record<string, () => Reading[][]> = {
  jesus: () => verses('Juan 1:1-18', 'Lucas 2:1-20', 'Marcos 1', 'Mateo 5', 'Lucas 15', 'Juan 19', 'Juan 20'),
  pasion: () => verses('Lucas 19:28-44', 'Marcos 11:12-33', 'Mateo 24', 'Mateo 26:1-16', 'Juan 13; Mateo 26:17-75', 'Marcos 15:1-41; Isaías 53', 'Mateo 27:57-66; Salmo 16', 'Juan 20:1-18; Lucas 24:13-35'),
  evangelios: () => share(chapters(40, 43), 30),
  salmos: () => share([...chapters(19), ...chapters(20)], 60),
  nuevo: () => share(chapters(40, 66), 90),
  biblia: () => share(chapters(1, 66), 365),
  variado: () => { const [a, b, c] = [share([...chapters(1, 18), ...chapters(21, 39)], 365), share([...chapters(19), ...chapters(20)], 365), share(chapters(40, 66), 365)]; return a!.map((x, i) => [...x, ...b![i]!, ...c![i]!]) },
  cronologico: () => share(pick(CHRON), 365),
}
export const PLANS: Plan[] = [
  { id: 'jesus', days: 7, es: ['Siete días con Jesús', 'Para empezar: quién es, qué enseñó y por qué murió y resucitó.'], en: ['Seven days with Jesus', 'To get started: who he is, what he taught, and why he died and rose.'] },
  { id: 'pasion', days: 8, es: ['La semana de la Pasión', 'Del domingo de ramos a la resurrección, un día por cada día.'], en: ['Holy Week', 'From Palm Sunday to the resurrection, one day for each day.'] },
  { id: 'evangelios', days: 30, es: ['Los evangelios en un mes', 'Mateo, Marcos, Lucas y Juan.'], en: ['The gospels in a month', 'Matthew, Mark, Luke and John.'] },
  { id: 'salmos', days: 60, es: ['Salmos y Proverbios', 'Oración y sabiduría en dos meses.'], en: ['Psalms and Proverbs', 'Prayer and wisdom in two months.'] },
  { id: 'nuevo', days: 90, es: ['El Nuevo Testamento', 'De Mateo a Apocalipsis en tres meses.'], en: ['The New Testament', 'From Matthew to Revelation in three months.'] },
  { id: 'biblia', days: 365, es: ['La Biblia en un año', 'De Génesis a Apocalipsis, en su orden.'], en: ['The Bible in a year', 'From Genesis to Revelation, in order.'] },
  { id: 'variado', days: 365, es: ['La Biblia en un año, variada', 'Casi cada día, algo del Antiguo Testamento, del Nuevo y de los Salmos o Proverbios.'], en: ['The Bible in a year, mixed', 'Almost every day, something from the Old Testament, the New, and Psalms or Proverbs.'] },
  { id: 'cronologico', days: 365, es: ['La Biblia en orden cronológico', 'Los libros según el tiempo del que hablan. El orden es aproximado: en varios se discute la fecha.'], en: ['The Bible in chronological order', 'The books by the time they speak of. The order is approximate: several dates are debated.'] },
]
export const isPlan = (id: string) => Object.hasOwn(MAKE, id)
export const okOwn = (o: Own | undefined): o is Own => !!o && [o.f, o.t, o.d].every(Number.isInteger) && o.f >= 1 && o.t <= 66 && o.f <= o.t && o.d >= 1 && o.d <= Math.min(730, chapterCount(o))
export const chapterCount = (o: { f: number; t: number }) => BOOKS.slice(o.f - 1, o.t).reduce((n, b) => n + b.ch, 0)

const made = new Map<string, Reading[][]>()
/** Las lecturas de cada día de un plan, o de uno propio (`id` = «own»). */
export function readings(id: string, own?: Own): Reading[][] {
  const key = id === 'own' && own ? `${own.f}.${own.t}.${own.d}` : id
  let x = made.get(key)
  if (!x) made.set(key, (x = id === 'own' ? (okOwn(own) ? share(chapters(own.f, own.t), own.d) : []) : (MAKE[id]?.() ?? [])))
  return x
}
export function planName(id: string, own: Own | undefined, lang: Lang): string {
  if (id === 'own' && own) { const a = bookName(own.f, lang), z = bookName(own.t, lang), d = lang === 'es' ? 'días' : 'days'; return own.f === own.t ? `${a}, ${own.d} ${d}` : `${a} ${lang === 'es' ? 'a' : 'to'} ${z}, ${own.d} ${d}` }
  return PLANS.find((p) => p.id === id)?.[lang][0] ?? ''
}
/** «Génesis 1-3»; un rango de versículos se escribe como siempre. */
export function readingLabel([a, z]: Reading, lang: Lang): string {
  const s = unvid(a), e = unvid(z)
  if (s.v || s.c === e.c) return label(fromSpan(a, z), lang)
  return `${s.b === 19 ? (lang === 'es' ? 'Salmos' : 'Psalms') : book(s.b)[lang]} ${s.c}-${e.c}`
}
/** Minutos aproximados: unas mil letras por minuto. */
export const minutes = (day: Reading[]) => Math.max(1, Math.round(day.reduce((n, [a, z]) => {
  const s = unvid(a), e = unvid(z)
  if (s.v) return n + (z - a + 1) * 130
  for (let c = s.c; c <= e.c; c++) n += weight(vid(s.b, c, 0)) * 350
  return n
}, 0) / 1000))
