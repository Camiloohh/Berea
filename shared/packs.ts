// Descargas para usar Berea sin internet. Lo comparten la web y scripts/packs.mjs.
import { BOOKS } from './books'
import { PACK, type Ver } from './versions'

/** Una versión entera: libros para leer, capítulos sueltos para las citas y el texto del buscador. */
export const versionFiles = (v: Ver): string[] => [
  ...BOOKS.map((b) => `${v}/${b.n}.json`),
  ...BOOKS.flatMap((b) => Array.from({ length: Math.ceil(b.ch / PACK) }, (_, i) => `${v}/c/${b.n}-${i}.json`)),
  `${v}/search.txt`,
]
/** Lo que no son Biblias: estudio de palabras, referencias cruzadas y los dos comentarios clásicos. */
export const STUDY = ['words', 'refs', 'jfb', 'mhenry'] as const
export type Pack = { n: number; kb: number; f?: string[] }
