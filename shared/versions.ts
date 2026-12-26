// Catálogo de versiones. Lo usan la web y scripts/build-data.mjs.
// `lines`: su texto original casi no trae párrafos, así que se lee mejor con un versículo por línea.
export type Ver = string
export interface Version {
  id: Ver; lang: string; short: string; name: string; es: string; en: string
  lines?: 1; year?: string
  tr?: [string, string] // nombre y sigla en inglés, solo si se traducen
  by?: string // titular y licencia, si no es de dominio público
}
const SA = 'CC BY-SA 4.0'
export const VERSIONS: Version[] = [
  { id: 'orig', lang: 'orig', short: 'Original', name: 'Hebreo y griego', tr: ['Hebrew and Greek', 'Original'], es: 'Los idiomas en que se escribió', en: 'The languages it was written in', lines: 1, by: 'STEP Bible, Tyndale House, CC BY 4.0' },
  { id: 'roman', lang: 'roman', short: 'Romanizado', name: 'Original romanizado', tr: ['Romanized original', 'Romanized'], es: 'Hebreo y griego con letras latinas', en: 'Hebrew and Greek in Latin letters', lines: 1, by: 'STEP Bible, Tyndale House, CC BY 4.0' },
  { id: 'rv1909', lang: 'es', short: 'RV1909', name: 'Reina-Valera 1909', es: 'Español clásico', en: 'Classic Spanish', lines: 1 },
  { id: 'nbv', lang: 'es', short: 'NBV', name: 'Nueva Biblia Viva', es: 'Español actual, muy clara', en: 'Clear, modern Spanish', by: `© 2008 Biblica, Inc., ${SA}` },
  { id: 'vbl', lang: 'es', short: 'VBL', name: 'Versión Biblia Libre', es: 'Español actual, fácil de leer', en: 'Modern, easy Spanish', by: `© Jonathan Gallagher y Shelly Barrios de Avila, ${SA}` },
  { id: 'pdt', lang: 'es', short: 'PDPT', name: 'Palabra de Dios para ti', es: 'Español actual', en: 'Modern Spanish', by: '© 2020 Asociación Bíblica Latinoamericana, CC BY 4.0' },
  { id: 'sen', lang: 'es', short: 'BES', name: 'Biblia en Español Sencillo', es: 'Vocabulario sencillo', en: 'Simple vocabulary', lines: 1 },
  { id: 'bsb', lang: 'en', short: 'BSB', name: 'Berean Standard Bible', es: 'Inglés actual', en: 'Modern English' },
  { id: 'kjv', lang: 'en', short: 'KJV', name: 'King James Version', es: 'Inglés clásico', en: 'Classic English', lines: 1 },
  { id: 'web', lang: 'en', short: 'WEB', name: 'World English Bible', es: 'Inglés actual', en: 'Modern English' },
  { id: 'asv', lang: 'en', short: 'ASV', name: 'American Standard Version', es: 'Muy fiel al original', en: 'Very close to the original', year: '1901' },
  { id: 'ylt', lang: 'en', short: 'YLT', name: 'Young’s Literal Translation', es: 'Palabra por palabra', en: 'Word for word', year: '1898', lines: 1 },
  { id: 'gnv', lang: 'en', short: 'GNV', name: 'Geneva Bible', es: 'La Biblia de los reformadores', en: 'The Reformers’ Bible', year: '1599', lines: 1 },
  { id: 'blv', lang: 'pt', short: 'BLivre', name: 'Bíblia Livre', es: 'Portugués, fiel al original', en: 'Portuguese, close to the original', by: '© 2018 Diego Santos, Mario Sérgio y Marco Teles, CC BY 3.0 BR' },
  { id: 'nbp', lang: 'pt', short: 'NBV-P', name: 'Nova Bíblia Viva', es: 'Portugués actual', en: 'Modern Portuguese', by: `© 2007, 2010 Biblica, Inc., ${SA}` },
  { id: 'lsg', lang: 'fr', short: 'LSG', name: 'Louis Segond', es: 'La más leída en francés', en: 'The most read in French', year: '1910', lines: 1 },
  { id: 'lut', lang: 'de', short: 'LUT', name: 'Lutherbibel', es: 'La Biblia de Lutero', en: 'Luther’s Bible', year: '1912', lines: 1 },
  { id: 'riv', lang: 'it', short: 'RIV', name: 'Riveduta', es: 'Italiano clásico', en: 'Classic Italian', year: '1927', lines: 1 },
  { id: 'vul', lang: 'la', short: 'VUL', name: 'Vulgata Clementina', es: 'La Biblia latina de la Iglesia antigua', en: 'The Latin Bible of the early Church', year: '1598', lines: 1 },
  { id: 'nld', lang: 'nl', short: 'NLD', name: 'De Heilige Schrift', es: 'Neerlandés clásico', en: 'Classic Dutch', year: '1917', lines: 1 },
  { id: 'bkr', lang: 'cs', short: 'BKR', name: 'Bible kralická', es: 'La Biblia checa de la Reforma', en: 'The Czech Bible of the Reformation', year: '1613', lines: 1 },
  { id: 'syn', lang: 'ru', short: 'SYN', name: 'Синодальный перевод', es: 'Sinodal, la más usada en ruso', en: 'Synodal, the most used in Russian', year: '1876', lines: 1 },
  { id: 'ukr', lang: 'uk', short: 'UKR', name: 'Біблія Куліша', es: 'La primera Biblia completa en ucraniano', en: 'The first complete Bible in Ukrainian', year: '1871', lines: 1 },
  { id: 'cus', lang: 'zh-Hans', short: 'CUV 简', name: '和合本（简体）', es: 'Unión, la más usada en chino', en: 'Union, the most used in Chinese', year: '1919', lines: 1 },
  { id: 'cut', lang: 'zh-Hant', short: 'CUV 繁', name: '和合本（繁體）', es: 'Unión, en caracteres tradicionales', en: 'Union, in traditional characters', year: '1919', lines: 1 },
  { id: 'svd', lang: 'ar', short: 'SVD', name: 'فان دايك', es: 'Van Dyck, la más usada en árabe', en: 'Van Dyck, the most used in Arabic', year: '1865', lines: 1 },
  { id: 'heb', lang: 'he', short: 'HEB', name: 'תנ״ך וברית חדשה', es: 'Hebreo moderno', en: 'Modern Hebrew', lines: 1 },
  { id: 'opv', lang: 'fa', short: 'OPV', name: 'ترجمه قدیم', es: 'Persa clásico', en: 'Classic Persian', year: '1895', lines: 1 },
  { id: 'irv', lang: 'hi', short: 'IRV', name: 'इंडियन रिवाइज्ड वर्जन', es: 'Hindi actual', en: 'Modern Hindi', by: `© 2017-2019 Bridge Connectivity Solutions, ${SA}` },
  { id: 'vie', lang: 'vi', short: 'VI1934', name: 'Kinh Thánh', es: 'La más usada en vietnamita', en: 'The most used in Vietnamese', year: '1934', lines: 1 },
  { id: 'tgl', lang: 'tl', short: 'ULB', name: 'Ang Biblia', es: 'Tagalo actual', en: 'Modern Tagalog', by: `© 2018 Door43 World Missions Community, ${SA}` },
  { id: 'swa', lang: 'sw', short: 'NENO', name: 'Neno: Biblia Takatifu', es: 'Suajili actual', en: 'Modern Swahili', by: `© 1984, 1989, 2009, 2015 Biblica, Inc., ${SA}` },
  { id: 'hat', lang: 'ht', short: 'HAT', name: 'Bib La', es: 'Criollo haitiano', en: 'Haitian Creole', year: '1985', lines: 1 },
]
const byId = new Map(VERSIONS.map((v) => [v.id, v]))
export const version = (id: Ver): Version => byId.get(id) ?? byId.get('rv1909')!
export const verName = (v: Version, lang: string) => (lang === 'en' && v.tr?.[0]) || v.name
export const verShort = (v: Version, lang: string) => (lang === 'en' && v.tr?.[1]) || v.short
/** Idioma real del texto: el original cambia de hebreo a griego en Mateo. */
export const textLang = (id: Ver, b: number) => { const l = version(id).lang; return l === 'orig' ? (b < 40 ? 'he' : 'el') : l === 'roman' ? 'x-roman' : l }
export const textDir = (id: Ver, b: number): 'rtl' | 'ltr' => (/^(he|ar|fa)$/.test(textLang(id, b)) ? 'rtl' : 'ltr')
/** Capítulos por archivo en los textos sueltos (citas) y en la lectura palabra por palabra. */
export const PACK = 8, IL_PACK = 3
/** Una palabra con tantas apariciones tiene su propio archivo de concordancia. */
export const OWN_FILE = 1500
/** Capítulos por archivo de cada comentario clásico. */
export const COM_PACK = { jfb: 3, mhenry: 1 } as const
