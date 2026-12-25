// Lleva cada versión a la numeración común (la de las biblias protestantes), para que
// comparar, citar y comentar siempre apunten al mismo versículo.
// Método de Gale y Church: dos traducciones del mismo versículo tienen largos parecidos,
// así que se busca el emparejamiento más verosímil de toda la secuencia de un libro.
export function align(src, ref) {
  // src y ref: [{ c, v, n }] con n = largo del texto. Devuelve, por cada ref, los índices de src.
  const S = src.length, R = ref.length
  const k = src.reduce((a, x) => a + x.n, 0) / Math.max(1, ref.reduce((a, x) => a + x.n, 0))
  const cost = (a, b) => { const e = b * k, d = (a - e) / Math.sqrt((a + e) / 2 + 20); return Math.min(7, d * d / 9) }
  const band = Math.abs(S - R) + 45
  const W = 2 * band + 1, INF = 1e15
  const D = new Float64Array((R + 1) * W).fill(INF), P = new Uint8Array((R + 1) * W)
  const at = (r, s) => r * W + (s - r + band)
  const ok = (r, s) => s >= 0 && s <= S && Math.abs(s - r) <= band
  // El mismo número de versículo en ambos lados es una pista muy fuerte
  const same = (s, r) => (s.v === r.v ? 0 : 1.1) + (s.c === r.c ? 0 : 0.5)
  D[at(0, 0)] = 0
  for (let r = 0; r <= R; r++) for (let s = Math.max(0, r - band); s <= Math.min(S, r + band); s++) {
    const d = D[at(r, s)]; if (d >= INF) continue
    const go = (dr, ds, c, m) => { if (r + dr > R || !ok(r + dr, s + ds)) return; const i = at(r + dr, s + ds); if (d + c < D[i]) { D[i] = d + c; P[i] = m } }
    const a = src[s], b = ref[r], a2 = src[s + 1]
    if (a && b) go(1, 1, cost(a.n, b.n) + same(a, b), 1)
    if (a && a2 && b) go(1, 2, cost(a.n + a2.n, b.n) + 11 + Math.min(same(a, b), same(a2, b)), 2)
    if (a && ref[r + 1] && b) go(2, 1, cost(a.n, b.n + ref[r + 1].n) + 11 + same(a, b), 3)
    if (b) go(1, 0, 20, 4) // falta en esta versión
    const a3 = src[s + 2]
    if (a && a2 && a3 && b && b.v === 1) go(1, 3, cost(a.n + a2.n + a3.n, b.n) + 18, 5)
  }
  const out = ref.map(() => [])
  let r = R, s = S
  if (D[at(R, S)] >= INF) throw new Error('sin alineación')
  while (r > 0 || s > 0) {
    const m = P[at(r, s)]
    if (m === 1) out[--r] = [--s]
    else if (m === 2) { s -= 2; out[--r] = [s, s + 1] }
    else if (m === 3) { r -= 2; out[r] = [--s]; out[r + 1].joined = true }
    else if (m === 4) r--
    else if (m === 5) { s -= 3; out[--r] = [s, s + 1, s + 2] }
    else throw new Error('camino roto')
  }
  return out
}
