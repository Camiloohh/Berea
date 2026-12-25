// Catálogo de los 66 libros. El índice (1-66) es el número de libro usado en
// toda la app y en la base de datos.
export interface Book {
  n: number
  code: string // USFM
  osis: string
  es: string
  en: string
  ch: number // cantidad de capítulos
  group: Group
  alias: string[]
}
export type Group = 'law' | 'history' | 'poetry' | 'major' | 'minor' | 'gospels' | 'acts' | 'paul' | 'general' | 'rev'

type Row = [string, string, string, string, number, Group, string]
// code, osis, español, inglés, capítulos, grupo, abreviaturas (es y en)
const rows: Row[] = [
  ['GEN', 'Gen', 'Génesis', 'Genesis', 50, 'law', 'gn gen ge'],
  ['EXO', 'Exod', 'Éxodo', 'Exodus', 40, 'law', 'ex exo exod'],
  ['LEV', 'Lev', 'Levítico', 'Leviticus', 27, 'law', 'lv lev'],
  ['NUM', 'Num', 'Números', 'Numbers', 36, 'law', 'nm num nu'],
  ['DEU', 'Deut', 'Deuteronomio', 'Deuteronomy', 34, 'law', 'dt deu deut'],
  ['JOS', 'Josh', 'Josué', 'Joshua', 24, 'history', 'jos josh'],
  ['JDG', 'Judg', 'Jueces', 'Judges', 21, 'history', 'jue jc jdg judg'],
  ['RUT', 'Ruth', 'Rut', 'Ruth', 4, 'history', 'rt rut ruth'],
  ['1SA', '1Sam', '1 Samuel', '1 Samuel', 31, 'history', '1s 1sa 1sam 1sm'],
  ['2SA', '2Sam', '2 Samuel', '2 Samuel', 24, 'history', '2s 2sa 2sam 2sm'],
  ['1KI', '1Kgs', '1 Reyes', '1 Kings', 22, 'history', '1r 1re 1rey 1ki 1kgs 1kin'],
  ['2KI', '2Kgs', '2 Reyes', '2 Kings', 25, 'history', '2r 2re 2rey 2ki 2kgs 2kin'],
  ['1CH', '1Chr', '1 Crónicas', '1 Chronicles', 29, 'history', '1cr 1cro 1cron 1ch 1chr 1chron'],
  ['2CH', '2Chr', '2 Crónicas', '2 Chronicles', 36, 'history', '2cr 2cro 2cron 2ch 2chr 2chron'],
  ['EZR', 'Ezra', 'Esdras', 'Ezra', 10, 'history', 'esd ezr ezra'],
  ['NEH', 'Neh', 'Nehemías', 'Nehemiah', 13, 'history', 'neh ne'],
  ['EST', 'Esth', 'Ester', 'Esther', 10, 'history', 'est esth'],
  ['JOB', 'Job', 'Job', 'Job', 42, 'poetry', 'jb job'],
  ['PSA', 'Ps', 'Salmos', 'Psalms', 150, 'poetry', 'sal salmo sl ps psa psalm'],
  ['PRO', 'Prov', 'Proverbios', 'Proverbs', 31, 'poetry', 'pr pro prov proverbio proverb'],
  ['ECC', 'Eccl', 'Eclesiastés', 'Ecclesiastes', 12, 'poetry', 'ec ecl ecc eccl eccles'],
  ['SNG', 'Song', 'Cantares', 'Song of Solomon', 8, 'poetry', 'cnt cant cantar sng song cantarescantares songofsongs cantardeloscantares'],
  ['ISA', 'Isa', 'Isaías', 'Isaiah', 66, 'major', 'is isa'],
  ['JER', 'Jer', 'Jeremías', 'Jeremiah', 52, 'major', 'jr jer'],
  ['LAM', 'Lam', 'Lamentaciones', 'Lamentations', 5, 'major', 'lm lam'],
  ['EZK', 'Ezek', 'Ezequiel', 'Ezekiel', 48, 'major', 'ez eze ezek ezk ezq'],
  ['DAN', 'Dan', 'Daniel', 'Daniel', 12, 'major', 'dn dan'],
  ['HOS', 'Hos', 'Oseas', 'Hosea', 14, 'minor', 'os ose hos'],
  ['JOL', 'Joel', 'Joel', 'Joel', 3, 'minor', 'jl joe jol joel'],
  ['AMO', 'Amos', 'Amós', 'Amos', 9, 'minor', 'am amo amos'],
  ['OBA', 'Obad', 'Abdías', 'Obadiah', 1, 'minor', 'abd ab oba obad'],
  ['JON', 'Jonah', 'Jonás', 'Jonah', 4, 'minor', 'jon jonah'],
  ['MIC', 'Mic', 'Miqueas', 'Micah', 7, 'minor', 'mi miq mic'],
  ['NAM', 'Nah', 'Nahúm', 'Nahum', 3, 'minor', 'nah na nam'],
  ['HAB', 'Hab', 'Habacuc', 'Habakkuk', 3, 'minor', 'hab'],
  ['ZEP', 'Zeph', 'Sofonías', 'Zephaniah', 3, 'minor', 'sof zep zeph'],
  ['HAG', 'Hag', 'Hageo', 'Haggai', 2, 'minor', 'hag ag'],
  ['ZEC', 'Zech', 'Zacarías', 'Zechariah', 14, 'minor', 'zac zec zech'],
  ['MAL', 'Mal', 'Malaquías', 'Malachi', 4, 'minor', 'mal ml'],
  ['MAT', 'Matt', 'Mateo', 'Matthew', 28, 'gospels', 'mt mat matt'],
  ['MRK', 'Mark', 'Marcos', 'Mark', 16, 'gospels', 'mr mc mar mrk mk'],
  ['LUK', 'Luke', 'Lucas', 'Luke', 24, 'gospels', 'lc luc lk luk'],
  ['JHN', 'John', 'Juan', 'John', 21, 'gospels', 'jn jua jhn joh'],
  ['ACT', 'Acts', 'Hechos', 'Acts', 28, 'acts', 'hch hec hech act'],
  ['ROM', 'Rom', 'Romanos', 'Romans', 16, 'paul', 'ro rom rm'],
  ['1CO', '1Cor', '1 Corintios', '1 Corinthians', 16, 'paul', '1co 1cor'],
  ['2CO', '2Cor', '2 Corintios', '2 Corinthians', 13, 'paul', '2co 2cor'],
  ['GAL', 'Gal', 'Gálatas', 'Galatians', 6, 'paul', 'gl gal ga'],
  ['EPH', 'Eph', 'Efesios', 'Ephesians', 6, 'paul', 'ef efe eph'],
  ['PHP', 'Phil', 'Filipenses', 'Philippians', 4, 'paul', 'fil flp fili php phil'],
  ['COL', 'Col', 'Colosenses', 'Colossians', 4, 'paul', 'col'],
  ['1TH', '1Thess', '1 Tesalonicenses', '1 Thessalonians', 5, 'paul', '1ts 1tes 1th 1thess'],
  ['2TH', '2Thess', '2 Tesalonicenses', '2 Thessalonians', 3, 'paul', '2ts 2tes 2th 2thess'],
  ['1TI', '1Tim', '1 Timoteo', '1 Timothy', 6, 'paul', '1ti 1tim'],
  ['2TI', '2Tim', '2 Timoteo', '2 Timothy', 4, 'paul', '2ti 2tim'],
  ['TIT', 'Titus', 'Tito', 'Titus', 3, 'paul', 'tit tt'],
  ['PHM', 'Phlm', 'Filemón', 'Philemon', 1, 'paul', 'flm film phm phlm'],
  ['HEB', 'Heb', 'Hebreos', 'Hebrews', 13, 'general', 'he heb'],
  ['JAS', 'Jas', 'Santiago', 'James', 5, 'general', 'stg sant st jas jam'],
  ['1PE', '1Pet', '1 Pedro', '1 Peter', 5, 'general', '1p 1pe 1ped 1pet 1pt'],
  ['2PE', '2Pet', '2 Pedro', '2 Peter', 3, 'general', '2p 2pe 2ped 2pet 2pt'],
  ['1JN', '1John', '1 Juan', '1 John', 5, 'general', '1jn 1jua 1joh'],
  ['2JN', '2John', '2 Juan', '2 John', 1, 'general', '2jn 2jua 2joh'],
  ['3JN', '3John', '3 Juan', '3 John', 1, 'general', '3jn 3jua 3joh'],
  ['JUD', 'Jude', 'Judas', 'Jude', 1, 'general', 'jud jds jude'],
  ['REV', 'Rev', 'Apocalipsis', 'Revelation', 22, 'rev', 'ap apo apoc rev re revelations'],
]

export const BOOKS: Book[] = rows.map(([code, osis, es, en, ch, group, a], i) => ({
  n: i + 1, code, osis, es, en, ch, group, alias: a.split(' '),
}))

export const book = (n: number): Book => BOOKS[n - 1]!
