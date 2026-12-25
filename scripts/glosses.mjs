// Las traducciones palabra por palabra de STEP al español son muy literales y usan el vocabulario
// de una tradición concreta. Aquí se llevan a los términos comunes de las biblias en español.
const TERMS = {
  5485: [[/bondad inmerecida/gi, 'gracia']], 5483: [[/ ?(?:por|en|de) (?:bondad inmerecida|gracia)/gi, '']], 5487: [[/bondad inmerecida/gi, 'gracia']],
  4716: [[/madero de ejecución/gi, 'cruz']],
  1577: [[/congregación/gi, 'iglesia'], [/congregaciones/gi, 'iglesias']],
  652: [[/enviados como emisarios/gi, 'apóstoles'], [/enviado como emisario/gi, 'apóstol']],
  5547: [[/Ungido/g, 'Cristo']], 32: [[/mensajero/g, 'ángel'], [/Mensajero/g, 'Ángel'], [/ángels/gi, 'ángeles']],
  908: [[/sumergimiento/gi, 'bautismo']], 910: [[/sumergidor|el que sumerge|bautizador/gi, 'Bautista']],
  4245: [[/hombres (?:de mayor edad|más antiguos)/gi, 'ancianos'], [/hombre (?:de mayor edad|más antiguo)/gi, 'anciano']],
  2098: [[/buenas noticias|buena noticia/gi, 'evangelio']], 3952: [[/presencia/gi, 'venida']], 3875: [[/consolador-ayudante/gi, 'consolador']],
  86: [[/sepulcro/gi, 'Hades']], 165: [[/edades/gi, 'siglos'], [/edad/gi, 'siglo']],
}
const crucify = [[/fijad/g, 'crucificad'], [/fijando/g, 'crucificando'], [/fijaron/g, 'crucificaron'], [/fijarán/g, 'crucificarán'], [/fijar/g, 'crucificar'], [/fijó/g, 'crucificó'], [/fijen/g, 'crucifiquen'], [/fijemos/g, 'crucifiquemos'], [/Fija/g, 'Crucifica'], [/fija/g, 'crucifica'], [/fijé/g, 'crucifiqué'], [/ ?(?:juntamente )?e[nm] madero de ejecución/gi, '']]
const baptize = [[/sumergiendo/gi, 'bautizando'], [/sumergid/gi, 'bautizad'], [/sumergió/gi, 'bautizó'], [/sumergieron/gi, 'bautizaron'], [/sumergiré/gi, 'bautizaré'], [/sumergirá/gi, 'bautizará'], [/sumergir/gi, 'bautizar'], [/sumergí/gi, 'bauticé'], [/sumergen/gi, 'bautizan'], [/sumerge/gi, 'bautiza']]
const BE = { estaba: 'era', estaban: 'eran', estábamos: 'éramos', estando: 'siendo', está: 'es', están: 'son', esté: 'sea', estén: 'sean', estar: 'ser', estoy: 'soy', estás: 'eres', estamos: 'somos', están: 'son' }

export function spanishGloss(es, s, en) {
  if (!es || /[GH]\d{3,}|[=@]/.test(es)) return '' // fila mal formada en el original
  es = es.replace(/\s+/g, ' ').replace(/ --$/, '').replace(/[.,;:]+$/, '').trim()
  for (const [a, b] of TERMS[s] ?? (s === 4717 || s === 4957 ? crucify : s === 907 ? baptize : [])) es = es.replace(a, b)
  // «estaba siendo» → «era»; «estando amando» → «amando»
  es = es.replace(/\b(est[a-záéíóú]+) siendo\b/gi, (m, x) => { const y = BE[x.toLowerCase()]; return y ? (x[0] === x[0].toUpperCase() ? y[0].toUpperCase() + y.slice(1) : y) : m })
    .replace(/\bestando ((?:\p{L}+)(?:ando|endo|ándo\p{L}+|éndo\p{L}+))(?!\p{L})/giu, '$1')
  // Dios y Espíritu llevan mayúscula cuando el texto habla de Dios
  if (s === 2316 && /\bGod/.test(en)) es = es.replace(/\bdios\b/g, 'Dios')
  if (s === 4151 && /\bSpirit/.test(en)) es = es.replace(/\bespíritu\b/g, 'Espíritu')
  return es
}
/** data/gloss-es.txt: «H559=decir|H1961=ser» */
export const readGlosses = (txt) => new Map(txt.split('\n').filter((l) => l && l[0] !== '#').flatMap((l) => l.trim().split('|')).map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]))
