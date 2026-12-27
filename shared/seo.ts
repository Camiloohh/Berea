// Títulos y descripciones para los buscadores. Los usan la página estática (scripts/prerender.mjs) y la aplicación:
// si no coinciden, Google se queda con los de la aplicación.
import { b, type T } from './places'

export const TITLE: Record<string, T> = {
  '/comunidad': b('Comunidad bíblica: reflexiones, preguntas y testimonios', 'Bible community: reflections, questions and testimonies'),
  '/mapas': b('Mapa de la Biblia: lugares, viajes y recorridos', 'Bible map: places, journeys and routes'),
  '/arbol': b('Árbol genealógico de la Biblia: de Adán a Jesús', 'Bible family tree: from Adam to Jesus'),
  '/evangelios': b('Evangelios en paralelo: Mateo, Marcos, Lucas y Juan', 'Gospels in parallel: Matthew, Mark, Luke and John'),
  '/linea-de-tiempo': b('Línea de tiempo de la Biblia: reyes, profetas e imperios', 'Bible timeline: kings, prophets and empires'),
  '/apocalipsis': b('El Antiguo Testamento en Apocalipsis, capítulo a capítulo', 'The Old Testament in Revelation, chapter by chapter'),
  '/posturas': b('Amilenial, postmilenial, premilenial y preterista: comparación', 'Amillennial, postmillennial, premillennial and preterist views'),
  '/planes': b('Planes de lectura de la Biblia: en un año o a tu medida', 'Bible reading plans: in a year or at your own pace'),
  '/acerca': b('Acerca de Berea', 'About Berea'),
}
export const DESC: Record<string, T> = {
  '/comunidad': b('Enseñanzas, preguntas, testimonios y reflexiones sobre la Biblia, unidas al pasaje del que hablan. Lee, responde y comparte la tuya.', 'Teachings, questions, testimonies and reflections on the Bible, linked to the passage they speak about. Read, reply and share yours.'),
  '/mapas': b('Mapa interactivo de la Biblia: {n} lugares con sus versículos y los viajes de Abraham, Moisés, Jesús y Pablo paso a paso. Gratis y en español.', 'Interactive Bible map: {n} places with their verses, and the journeys of Abraham, Moses, Jesus and Paul step by step. Free.'),
  '/arbol': b('{n} personas de la Biblia en un árbol interactivo, desde Adán hasta Jesús: quién fue cada una, su familia y en qué versículos aparece.', '{n} people of the Bible in an interactive tree, from Adam to Jesus: who each one was, their family and the verses that name them.'),
  '/evangelios': b('Lee el mismo relato en Mateo, Marcos, Lucas y Juan, uno al lado del otro y en la versión que prefieras.', 'Read the same story in Matthew, Mark, Luke and John, side by side and in the version you prefer.'),
  '/linea-de-tiempo': b('De Abraham a la primera iglesia: reyes de Judá e Israel, profetas, imperios y profecías, con las fechas discutidas marcadas.', 'From Abraham to the first church: kings of Judah and Israel, prophets, empires and prophecies, with debated dates marked.'),
  '/apocalipsis': b('Cada alusión de Apocalipsis a Daniel, Ezequiel, Isaías, Zacarías y los demás, junto al pasaje de donde viene.', 'Every allusion in Revelation to Daniel, Ezekiel, Isaiah, Zechariah and the others, next to the passage it comes from.'),
  '/posturas': b('Cómo entiende cada postura los pasajes más discutidos sobre el fin de los tiempos, con sus razones y sus fuentes, sin tomar partido.', 'How each view understands the most debated passages about the end times, with its reasons and sources, without taking sides.'),
  '/planes': b('Lee la Biblia en un año, los Evangelios en un mes o un plan a tu medida, con tu avance y recordatorios, solo o en grupo.', 'Read the Bible in a year, the Gospels in a month or a plan of your own, with progress and reminders, alone or in a group.'),
  '/acerca': b('Qué es Berea, cómo cuida tu privacidad y de dónde salen sus textos bíblicos, con sus licencias.', 'What Berea is, how it cares for your privacy and where its Bible texts come from, with their licences.'),
}
/** Páginas que existen en los dos idiomas: en inglés, con «/en» delante. */
export const enPath = (p: string) => (Object.keys(TITLE).some((x) => p === x || p.startsWith(x + '/')) ? `/en${p}` : p)
