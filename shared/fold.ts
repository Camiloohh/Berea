// Igualar letras para buscar: sin tildes, sin puntos vocálicos hebreos, sin vocales árabes, sin espíritus griegos.
const MARKS = /[\u0300-\u036f\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7\u064b-\u065f\u0670\u0640]/g
const SAME: Record<string, string> = { ς: 'σ', đ: 'd', ø: 'o', ł: 'l', ı: 'i', 'ٱ': 'ا', 'ي': 'ی', 'ى': 'ی', 'ك': 'ک', '־': ' ', '’': "'" }
export const fold = (s: string) => s.normalize('NFD').replace(MARKS, '').toLowerCase().replace(/[ςđøłıٱيىك־’]/g, (c) => SAME[c]!)
/** Letras de escrituras sin espacios entre palabras. */
export const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u
/** Lo mismo, y de qué posición del original viene cada letra. */
export function foldMap(s: string): { flat: string; at: number[] } {
  let flat = '', i = 0
  const at: number[] = []
  for (const ch of s) { const f = fold(ch); for (let k = 0; k < f.length; k++) at.push(i); flat += f; i += ch.length }
  at.push(s.length)
  return { flat, at }
}
