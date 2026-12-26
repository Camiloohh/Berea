// Gramática del hebreo, el arameo y el griego: convierte los códigos de STEP Bible en palabras y explica qué aporta cada forma.
//   Griego: «V-AAI-3S» (Robinson).  Hebreo y arameo: «HC/Vqw3ms» (Open Scriptures), una parte por cada «/».
import type { Lang } from './refs'

type Row = [es: string, en: string, helpEs?: string, helpEn?: string]
/** Un rasgo («aoristo») y lo que aporta al sentido. */
export interface Part { t: string; h?: string }
const at = (r: Row, l: Lang): Part => { const i = l === 'es' ? 0 : 1, h = r[i + 2]; return h ? { t: r[i]!, h } : { t: r[i]! } }
const need = (m: Record<string, Row>, k: string | undefined, code: string): Row => { const r = k === undefined ? undefined : m[k]; if (!r) throw new Error(`Gramática desconocida: ${k} en ${code}`); return r }

// ---- comunes ----
const PERSON: Record<string, Row> = { 1: ['1.ª persona', '1st person'], 2: ['2.ª persona', '2nd person'], 3: ['3.ª persona', '3rd person'] }
const GENDER: Record<string, Row> = { m: ['masculino', 'masculine'], f: ['femenino', 'feminine'], n: ['neutro', 'neuter'], c: ['masculino o femenino', 'masculine or feminine'], b: ['masculino o femenino', 'masculine or feminine'] }
const NUMBER: Record<string, Row> = { s: ['singular', 'singular'], p: ['plural', 'plural'], d: ['dual', 'dual', 'Forma especial para dos: un par de ojos, de manos, de días.', 'A special form for two: a pair of eyes, of hands, of days.'] }

// ---- griego ----
const G_POS: Record<string, Row> = {
  N: ['sustantivo', 'noun'], A: ['adjetivo', 'adjective'], T: ['artículo', 'article', 'Señala algo concreto o ya conocido. El griego lo usa también donde el español no: ante nombres propios, por ejemplo.', 'Points to something specific or already known. Greek also uses it where English does not, such as before names.'],
  V: ['verbo', 'verb'], P: ['pronombre personal', 'personal pronoun', 'El verbo griego ya incluye a la persona; cuando el pronombre aparece como sujeto, suele dar énfasis.', 'A Greek verb already includes the person, so a pronoun used as subject usually adds emphasis.'],
  R: ['pronombre relativo', 'relative pronoun'], D: ['pronombre demostrativo', 'demonstrative pronoun'], I: ['pronombre interrogativo', 'interrogative pronoun'], X: ['pronombre indefinido', 'indefinite pronoun'],
  Q: ['pronombre correlativo o interrogativo', 'correlative or interrogative pronoun'], K: ['pronombre correlativo', 'correlative pronoun'], C: ['pronombre recíproco', 'reciprocal pronoun', 'La acción va de unos a otros.', 'The action goes back and forth between them.'],
  F: ['pronombre reflexivo', 'reflexive pronoun', 'La acción vuelve sobre quien la hace.', 'The action returns to the one doing it.'], S: ['posesivo', 'possessive'],
  CONJ: ['conjunción', 'conjunction', 'Une palabras o frases y muestra cómo se relacionan.', 'Joins words or clauses and shows how they relate.'], PREP: ['preposición', 'preposition', 'Su sentido cambia según el caso de la palabra que la sigue.', 'Its meaning changes with the case of the word that follows.'],
  ADV: ['adverbio', 'adverb'], PRT: ['partícula', 'particle'], COND: ['conjunción condicional', 'conditional conjunction', 'Abre una condición: «si…».', 'Opens a condition: “if…”.'], INJ: ['interjección', 'interjection'],
}
const G_CASE: Record<string, Row> = {
  N: ['nominativo', 'nominative', 'Suele marcar al sujeto: quién hace la acción o de quién se habla.', 'Usually marks the subject: who acts, or who is being described.'],
  G: ['genitivo', 'genitive', 'Suele indicar pertenencia, origen o relación, como nuestro «de».', 'Usually shows possession, origin or relation, like our “of”.'],
  D: ['dativo', 'dative', 'Suele indicar a quién, para quién, con qué o dónde.', 'Usually shows to whom, for whom, with what or where.'],
  A: ['acusativo', 'accusative', 'Suele marcar lo que recibe la acción del verbo.', 'Usually marks what receives the action of the verb.'],
  V: ['vocativo', 'vocative', 'Se usa para llamar a alguien o hablarle directamente.', 'Used to call or address someone directly.'],
}
const G_TENSE: Record<string, Row> = {
  P: ['presente', 'present', 'Ve la acción en marcha, repetida o habitual.', 'Views the action as under way, repeated or habitual.'],
  I: ['imperfecto', 'imperfect', 'Una acción en marcha, repetida o habitual en el pasado: «hacía».', 'An action under way, repeated or habitual in the past: “was doing”.'],
  F: ['futuro', 'future', 'Una acción que se espera: «hará».', 'An action that is expected: “will do”.'],
  A: ['aoristo', 'aorist', 'Ve la acción como un todo, sin decir cuánto duró. En indicativo casi siempre es pasado: «hizo». Por sí solo no significa «una vez para siempre».', 'Views the action as a whole, without saying how long it took. In the indicative it is nearly always past: “did”. By itself it does not mean “once for all”.'],
  R: ['perfecto', 'perfect', 'Una acción ya cumplida cuyo resultado sigue en pie.', 'A completed action whose result still stands.'],
  L: ['pluscuamperfecto', 'pluperfect', 'Una acción ya cumplida cuyo resultado seguía en pie en el pasado: «había hecho».', 'A completed action whose result still stood in the past: “had done”.'],
}
const G_VOICE: Record<string, Row> = {
  A: ['voz activa', 'active voice', 'El sujeto hace la acción.', 'The subject does the action.'],
  M: ['voz media', 'middle voice', 'El sujeto hace la acción y participa de lo que resulta: sobre sí, para sí o por su cuenta.', 'The subject acts and is involved in the result: on, for or by itself.'],
  P: ['voz pasiva', 'passive voice', 'El sujeto recibe la acción.', 'The subject receives the action.'],
  E: ['voz media o pasiva', 'middle or passive voice', 'Las dos se escriben igual: el contexto decide si el sujeto participa en la acción o la recibe.', 'Both are spelled the same: context decides whether the subject takes part in the action or receives it.'],
  D: ['voz media con sentido activo', 'middle voice, active sense', 'Un verbo que se usa en forma media donde el español usa la activa. La gramática tradicional lo llama «deponente».', 'A verb used in the middle form where English uses the active. Traditional grammar calls it “deponent”.'],
  O: ['voz pasiva con sentido activo', 'passive voice, active sense', 'Un verbo que se usa en forma pasiva donde el español usa la activa. La gramática tradicional lo llama «deponente».', 'A verb used in the passive form where English uses the active. Traditional grammar calls it “deponent”.'],
  N: ['voz media o pasiva con sentido activo', 'middle or passive voice, active sense', 'Un verbo que se usa en forma media o pasiva donde el español usa la activa. La gramática tradicional lo llama «deponente».', 'A verb used in the middle or passive form where English uses the active. Traditional grammar calls it “deponent”.'],
}
const G_MOOD: Record<string, Row> = {
  I: ['indicativo', 'indicative', 'Afirma o pregunta algo como un hecho.', 'States or asks something as a fact.'],
  S: ['subjuntivo', 'subjunctive', 'Presenta la acción como posible, buscada o propuesta: «para que haga», «hagamos».', 'Presents the action as possible, intended or proposed: “so that he may do”, “let us do”.'],
  O: ['optativo', 'optative', 'Expresa un deseo o una posibilidad más lejana: «que así sea».', 'Expresses a wish or a more remote possibility: “may it be so”.'],
  M: ['imperativo', 'imperative', 'Un mandato, una petición o un ruego.', 'A command, a request or a plea.'],
  N: ['infinitivo', 'infinitive', 'Nombra la acción: «hacer». A menudo indica propósito.', 'Names the action: “to do”. It often shows purpose.'],
  P: ['participio', 'participle', 'Describe a alguien por lo que hace («el que hace») o la circunstancia de otra acción («haciendo», «al hacer»).', 'Describes someone by what they do (“the one doing”) or the circumstance of another action (“while doing”).'],
}
const G_EXTRA: Record<string, Row> = {
  P: ['nombre de persona', 'name of a person'], L: ['nombre de lugar', 'name of a place'], T: ['nombre o título', 'name or title'], LG: ['gentilicio de lugar', 'people of a place'], PG: ['gentilicio de persona', 'people of a person'],
  C: ['comparativo', 'comparative', '«Más…»; a veces, «muy…».', '“More…”; sometimes “very…”.'], S: ['superlativo', 'superlative', '«El más…» o «muy…».', '“The most…” or “very…”.'], N: ['negativo', 'negative'], I: ['interrogativo', 'interrogative'], K: ['unido a «y»', 'joined to “and”'],
  ABB: ['abreviatura', 'abbreviation'], ARAM: ['palabra aramea', 'Aramaic word'], HEB: ['palabra hebrea', 'Hebrew word'], ATT: ['forma ática', 'Attic form'], LI: ['letra', 'letter'], NUI: ['número que no cambia de forma', 'indeclinable numeral'],
}
const SECOND: Row = ['', '', 'Es la «segunda» forma de este tiempo: cambia cómo se escribe, no lo que significa.', 'This is the “second” form of the tense: the spelling differs, not the meaning.']

const low = (r: Record<string, Row>, k: string, code: string) => need(r, k.toLowerCase(), code)
/** «3S» → 3.ª persona singular; «NSM» → nominativo, masculino singular. */
function greekEnd(x: string, pos: string, code: string, l: Lang): Part[] {
  const m = x.match(/^([123])?([NGDAV])?([SP])?([MFN])?$/)
  if (pos === 'S') { // posesivo: persona y número de quien posee; caso, número y género de lo poseído
    const s = x.match(/^([12])([SP])([NGDAV])([SP])([MFN])$/); if (!s) throw new Error('Gramática desconocida: ' + code)
    return [{ t: `${need(PERSON, s[1], code)[l === 'es' ? 0 : 1]} ${low(NUMBER, s[2]!, code)[l === 'es' ? 0 : 1]}` }, at(need(G_CASE, s[3], code), l), pair(s[5]!, s[4]!, code, l)]
  }
  if (!m) throw new Error('Gramática desconocida: ' + code)
  const [, p, c, n, g] = m, i = l === 'es' ? 0 : 1, out: Part[] = []
  if (c) out.push(at(need(G_CASE, c, code), l))
  if (p) out.push({ t: need(PERSON, p, code)[i] + (n ? ' ' + low(NUMBER, n, code)[i] : '') + (g ? ' ' + low(GENDER, g, code)[i] : '') })
  else if (n && g) out.push(pair(g, n, code, l))
  return out
}
const pair = (g: string, n: string, code: string, l: Lang): Part => {
  const i = l === 'es' ? 0 : 1, num = low(NUMBER, n, code), t = `${low(GENDER, g, code)[i]} ${num[i]}`, h = num[i + 2]
  return h ? { t, h } : { t }
}
function greek(code: string, l: Lang): Part[] {
  const [pos, a, ...rest] = code.split('-'), out = [at(need(G_POS, pos, code), l)]
  if (pos === 'V') {
    const m = a?.match(/^(2)?([PIFARL])([AMPEDON])([ISOMNP])$/); if (!m) throw new Error('Gramática desconocida: ' + code)
    const tense = at(need(G_TENSE, m[2], code), l)
    if (m[1]) tense.h += ' ' + SECOND[l === 'es' ? 2 : 3]
    out.push(tense, at(need(G_VOICE, m[3], code), l), at(need(G_MOOD, m[4], code), l))
    for (const x of rest) out.push(...(G_EXTRA[x] ? [at(G_EXTRA[x], l)] : greekEnd(x, pos, code, l)))
    return out
  }
  if (a && /^(?:CONJ|PREP|ADV|PRT|COND|INJ)$/.test(pos!)) { if (a !== 'T') out.push(at(need(G_EXTRA, a, code), l)); return out }
  if (a) out.push(...(G_EXTRA[a] && a.length > 2 ? [at(G_EXTRA[a], l)] : greekEnd(a, pos!, code, l)))
  for (const x of rest) out.push(at(need(G_EXTRA, x, code), l))
  return out
}

// ---- hebreo y arameo ----
const H_STEM: Record<string, Row> = {
  q: ['qal', 'qal', 'La forma básica del verbo, con su sentido más simple.', 'The basic form of the verb, with its simplest meaning.'],
  N: ['nifal', 'niphal', 'Suele ser la pasiva del qal («ser visto») o reflexiva («dejarse ver»).', 'Usually the passive of the qal (“be seen”) or reflexive (“show oneself”).'],
  p: ['piel', 'piel', 'Suele hacer que algo llegue a un estado («santificar»), o expresar una acción repetida o intensa.', 'Often brings something into a state (“make holy”), or expresses repeated or intense action.'],
  P: ['pual', 'pual', 'La pasiva del piel.', 'The passive of the piel.'],
  h: ['hifil', 'hiphil', 'Suele ser causativa: hacer que otro haga algo («hacer salir», «sacar»).', 'Usually causative: making another do something (“cause to go out”, “bring out”).'],
  H: ['hofal', 'hophal', 'La pasiva del hifil: «ser sacado».', 'The passive of the hiphil: “be brought out”.'],
  t: ['hitpael', 'hithpael', 'Suele ser reflexiva o recíproca: la acción vuelve sobre quien la hace.', 'Usually reflexive or reciprocal: the action returns to the one doing it.'],
  v: ['histafel', 'hishtaphel', 'Forma rara. En la Biblia pertenece casi solo al verbo «postrarse».', 'A rare form. In the Bible it belongs almost only to the verb “bow down”.'],
  u: ['hotpaal', 'hothpaal', 'Forma muy rara, pasiva del hitpael.', 'A very rare form, the passive of the hithpael.'],
  D: ['nitpael', 'nithpael', 'Forma muy rara, entre el nifal y el hitpael.', 'A very rare form, between niphal and hithpael.'],
  c: ['tifil', 'tiphil', 'Forma muy rara, de sentido causativo.', 'A very rare form with a causative sense.'],
  o: ['polel', 'polel', 'Equivale al piel en ciertos verbos.', 'The equivalent of the piel in certain verbs.'], O: ['polal', 'polal', 'La pasiva del polel.', 'The passive of the polel.'], r: ['hitpolel', 'hithpolel', 'Equivale al hitpael en ciertos verbos.', 'The equivalent of the hithpael in certain verbs.'], Q: ['qal pasivo', 'qal passive', 'La pasiva del qal.', 'The passive of the qal.'],
}
const A_STEM: Record<string, Row> = {
  q: ['peal', 'peal', 'La forma básica del verbo arameo, como el qal hebreo.', 'The basic form of the Aramaic verb, like the Hebrew qal.'],
  Q: ['peil', 'peil', 'La pasiva del peal.', 'The passive of the peal.'],
  u: ['hitpeel', 'hithpeel', 'Pasiva o reflexiva de la forma básica.', 'Passive or reflexive of the basic form.'], i: ['itpeel', 'ithpeel', 'Pasiva o reflexiva de la forma básica.', 'Passive or reflexive of the basic form.'],
  p: ['pael', 'pael', 'Como el piel hebreo: suele hacer que algo llegue a un estado, o intensificar.', 'Like the Hebrew piel: often brings something into a state, or intensifies.'],
  M: ['hitpaal', 'hithpaal', 'Reflexiva o pasiva del pael.', 'Reflexive or passive of the pael.'], P: ['itpaal', 'ithpaal', 'Reflexiva o pasiva del pael.', 'Reflexive or passive of the pael.'],
  h: ['hafel', 'haphel', 'Causativa, como el hifil hebreo.', 'Causative, like the Hebrew hiphil.'], a: ['afel', 'aphel', 'Causativa, como el hifil hebreo.', 'Causative, like the Hebrew hiphil.'],
  e: ['safel', 'shaphel', 'Causativa, menos frecuente.', 'Causative, less common.'], H: ['hofal', 'hophal', 'La pasiva de la forma causativa.', 'The passive of the causative form.'], v: ['istafel', 'ishtaphel', 'Forma rara, pasiva o reflexiva de la causativa.', 'A rare form, passive or reflexive of the causative.'],
}
const H_FORM: Record<string, Row> = {
  p: ['perfecto', 'perfect', 'Ve la acción completa. Suele traducirse en pasado: «hizo».', 'Views the action as complete. Usually translated as past: “did”.'],
  q: ['perfecto consecutivo', 'consecutive perfect', 'El perfecto unido a «y»: continúa lo anterior, casi siempre como futuro, mandato o costumbre.', 'The perfect joined to “and”: it carries on what came before, nearly always as future, command or custom.'],
  i: ['imperfecto', 'imperfect', 'Ve la acción sin completar: futura, habitual o posible.', 'Views the action as incomplete: future, habitual or possible.'],
  w: ['imperfecto consecutivo', 'consecutive imperfect', 'La forma típica del relato: «y entonces hizo…». Se traduce en pasado.', 'The typical storytelling form: “and then he did…”. Translated as past.'],
  u: ['imperfecto unido a «y»', 'imperfect joined to “and”', 'A menudo expresa propósito o deseo: «para que haga», «y que haga».', 'Often expresses purpose or wish: “so that he may do”, “and let him do”.'],
  h: ['cohortativo', 'cohortative', 'Quien habla expresa su voluntad o anima a otros: «haré», «hagamos».', 'The speaker expresses resolve or urges others: “I will do”, “let us do”.'],
  j: ['yusivo', 'jussive', 'Un deseo o un mandato suave: «que haga», «haya».', 'A wish or a mild command: “let him do”, “let there be”.'],
  v: ['imperativo', 'imperative', 'Un mandato, una petición o un ruego.', 'A command, a request or a plea.'],
  r: ['participio', 'participle', 'Describe a alguien por lo que hace («el que hace») o una acción en marcha.', 'Describes someone by what they do (“the one doing”) or an action under way.'],
  s: ['participio pasivo', 'passive participle', 'Describe algo por lo que ha recibido: «hecho», «escrito».', 'Describes something by what was done to it: “made”, “written”.'],
  a: ['infinitivo absoluto', 'infinitive absolute', 'Junto al mismo verbo lo refuerza: «ciertamente…». Solo, puede ser un mandato.', 'Next to the same verb it strengthens it: “surely…”. Alone, it can be a command.'],
  c: ['infinitivo constructo', 'infinitive construct', 'Nombra la acción: «hacer», «para hacer», «al hacer».', 'Names the action: “to do”, “in order to do”, “when doing”.'],
}
const COHORT = H_FORM.h!
const H_STATE: Record<string, Row> = {
  a: ['absoluto', 'absolute', 'La palabra se sostiene sola.', 'The word stands on its own.'],
  c: ['constructo', 'construct', 'Va unida a lo que sigue: «… de».', 'It is bound to what follows: “… of”.'],
  d: ['determinado', 'determined', 'En arameo, el artículo va al final de la palabra: «el», «la».', 'In Aramaic the article goes at the end of the word: “the”.'],
}
const H_NOUN: Record<string, Row> = { c: ['sustantivo', 'noun'], g: ['gentilicio', 'gentilic', 'Nombra a alguien por su pueblo o su lugar.', 'Names someone by their people or place.'], t: ['nombre o título', 'name or title'], p: ['nombre propio', 'proper noun'] }
const H_NAME: Record<string, Row> = { m: ['de hombre', 'of a man'], f: ['de mujer', 'of a woman'], l: ['de lugar', 'of a place'], t: ['', ''] }
const H_ADJ: Record<string, Row> = { a: ['adjetivo', 'adjective'], c: ['número', 'number'], o: ['número ordinal', 'ordinal number'] }
const H_ONE: Record<string, Row> = {
  C: ['conjunción «y»', 'conjunction “and”', 'Según el contexto: «y», «pero», «entonces», «para que».', 'Depending on context: “and”, “but”, “then”, “so that”.'],
  c: ['«y» narrativo', 'narrative “and”', 'Une cada hecho con el anterior y hace avanzar el relato.', 'Links each event to the one before and moves the story forward.'],
  R: ['preposición', 'preposition'], Rd: ['preposición con artículo', 'preposition with article'], D: ['adverbio', 'adverb'],
  Td: ['artículo', 'article', 'Señala algo concreto o ya conocido: «el», «la».', 'Points to something specific or already known: “the”.'], Ta: ['artículo arameo', 'Aramaic article', 'Va al final de la palabra: «el», «la».', 'Goes at the end of the word: “the”.'],
  To: ['marca del complemento directo', 'direct object marker', 'No se traduce: señala quién o qué recibe la acción.', 'Not translated: it marks who or what receives the action.'],
  Tc: ['conjunción', 'conjunction', 'Abre una razón, una condición o una consecuencia: «porque», «si», «que».', 'Opens a reason, a condition or a consequence: “because”, “if”, “that”.'], Ti: ['partícula interrogativa', 'interrogative particle', 'Convierte la frase en pregunta.', 'Turns the sentence into a question.'], Tj: ['interjección', 'interjection'], Tm: ['demostrativo', 'demonstrative'], Tn: ['negación', 'negative'], Tr: ['relativo', 'relative', '«Que», «el cual», «lo que».', '“That”, “which”, “who”.'],
  Pi: ['pronombre interrogativo', 'interrogative pronoun'],
  Sd: ['terminación de dirección', 'directional ending', 'Indica hacia dónde: «hacia…».', 'Shows direction: “toward…”.'], Sh: ['he final añadida', 'added final he', 'No cambia el sentido; puede dar énfasis.', 'Does not change the meaning; it may add emphasis.'], Sn: ['nun final añadida', 'added final nun', 'No cambia el sentido.', 'Does not change the meaning.'],
}
const SUFFIX: Record<string, [string, string]> = { '1s': ['mi, me', 'my, me'], '2s': ['tu, te', 'your, you'], '3sm': ['su, lo (de él)', 'his, him'], '3sf': ['su, la (de ella)', 'her'], '3s': ['su, lo', 'his, her'], '1p': ['nuestro, nos', 'our, us'], '2p': ['vuestro, os', 'your, you'], '3p': ['su, los (de ellos)', 'their, them'] }

const who = (p: string, g: string, n: string, code: string, i: 0 | 1) => `${need(PERSON, p, code)[i]}${p === '1' || /[cb]/.test(g) ? '' : ' ' + need(GENDER, g, code)[i]} ${need(NUMBER, n, code)[i]}`
function hebrewSeg(s: string, lang: string, l: Lang, code: string): Part[] {
  const i = l === 'es' ? 0 : 1, bad = () => new Error(`Gramática desconocida: ${s} en ${code}`)
  if (H_ONE[s]) return [at(H_ONE[s], l)]
  let m = s.match(/^S?([Pp])p?([123])([mfcb])([sp])$/)
  if (m && s[0] === 'S') { const x = SUFFIX[m[2]! + m[4] + (m[2] === '3' && m[4] === 's' && /[mf]/.test(m[3]!) ? m[3] : '')]!; return [{ t: `${i ? 'suffix' : 'sufijo'} «${x[i]}»`.replace(/«(.*)»/, i ? '“$1”' : '«$1»'), h: (i ? 'Pronoun attached to the word: ' : 'Pronombre pegado a la palabra: ') + who(m[2]!, m[3]!, m[4]!, code, i) + '.' }] }
  if (m) return [{ t: i ? 'personal pronoun' : 'pronombre personal', h: i ? 'A Hebrew verb already includes the person, so the pronoun often adds emphasis.' : 'El verbo hebreo ya incluye a la persona; por eso el pronombre suele dar énfasis.' }, { t: who(m[2]!, m[3]!, m[4]!, code, i) }]
  if ((m = s.match(/^Np([mflt])$/))) return [{ t: [H_NOUN.p![i], H_NAME[m[1]!]![i]].filter(Boolean).join(' ') }]
  if ((m = s.match(/^([NA])([a-z])([mfcb])([spd])([acd])$/))) return [at(need(m[1] === 'N' ? H_NOUN : H_ADJ, m[2], code), l), /[cb]/.test(m[3]!) ? at(need(NUMBER, m[4], code), l) : pair(m[3]!, m[4]!, code, l), at(need(H_STATE, m[5], code), l)]
  if ((m = s.match(/^V(\w)(\w)(\w*)$/))) {
    const verb = [at(G_POS.V!, l), at(need(lang === 'A' ? A_STEM : H_STEM, m[1], code), l)], x = m[3]!
    const f = m[2] === 'c' && x.length === 3 ? COHORT : need(H_FORM, m[2], code)
    let e: RegExpMatchArray | null
    if ((e = x.match(/^([123])([mfcb])([sp])$/))) return [...verb, at(f, l), { t: who(e[1]!, e[2]!, e[3]!, code, i) }]
    if ((e = x.match(/^([mfcb])([spd])([acd])$/))) return [...verb, at(f, l), pair(e[1]!, e[2]!, code, l), at(need(H_STATE, e[3], code), l)]
    if (/^[ac]?$/.test(x)) return [...verb, at(f, l)]
  }
  throw bad()
}
/** Qué parte de una palabra hebrea lleva su sentido principal: ni prefijos, ni sufijos, ni la segunda de dos palabras unidas. */
function mainAt(seg: string[]): number {
  const end = seg.indexOf(''), n = end > 0 ? end : seg.length
  let k = 0
  for (let i = 0; i < n; i++) if (seg[i] && seg[i]![0] !== 'S' && seg[i] !== 'Ta' && !(seg[i] === 'Ti' && i)) k = i
  return k
}
/** El código de la parte principal: «HC/Vqw3ms» → «HVqw3ms». El griego se queda igual. */
export function mainCode(code: string, nt: boolean): string {
  if (nt || !code) return code
  const seg = code.slice(1).split('/')
  return code[0]! + seg[mainAt(seg)]
}

export interface Grammar { main: Part[]; before: Part[]; after: Part[] }
export function parse(code: string, nt: boolean, l: Lang): Grammar {
  if (nt) { const [a, ...more] = code.split(' + ').map((x) => greek(x.replace(/^G[^=]*=/, ''), l)); return { main: a!, before: [], after: more.flat() } }
  const seg = code.slice(1).split('/'), k = mainAt(seg), one = (s: string[]) => s.filter(Boolean).flatMap((x) => hebrewSeg(x, code[0]!, l, code))
  return { main: hebrewSeg(seg[k]!, code[0]!, l, code), before: one(seg.slice(0, k)), after: one(seg.slice(k + 1)) }
}
/** Etiqueta para reunir formas parecidas en la concordancia: sin persona ni género. */
export function group(code: string, nt: boolean, l: Lang): string {
  const p = parse(mainCode(code, nt), nt, l).main.map((x) => x.t), i = l === 'es' ? 0 : 1
  if (nt) {
    const [pos, a] = code.split(' + ')[0]!.split('-')
    if (pos === 'V') return p.slice(1, 4).join(' · ')
    const m = a?.match(/([NGDAV])([SP])[MFN]?$/)
    return m && pos !== 'S' ? `${G_CASE[m[1]!]![i]} ${low(NUMBER, m[2]!, code)[i]}` : p[0]!
  }
  const s = mainCode(code, nt).slice(1)
  if (s[0] === 'V') return p.slice(1, 3).join(' · ')
  const m = s.match(/^[NA][a-z][mfcb]([spd])([acd])$/)
  return m ? `${NUMBER[m[1]!]![i]} ${H_STATE[m[2]!]![i]}` : p[0]!
}
