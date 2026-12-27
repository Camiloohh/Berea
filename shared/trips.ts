// Página propia de cada recorrido del mapa: su dirección, su título para los buscadores y unas líneas de presentación.
import { b, type T } from './places'

export interface Trip { slug: string; title: T; intro: T }
const trip = (slug: string, title: T, intro: T): Trip => ({ slug, title, intro })
export const TRIPS: Record<string, Trip> = {
  abraham: trip('viajes-de-abraham', b('Viajes de Abraham en el mapa: de Ur a Canaán', 'Abraham’s journeys on the map: from Ur to Canaan'),
    b('De Ur de los caldeos a Harán, y de allí a Canaán y Egipto: el camino de Abraham después de que Dios le prometiera una tierra y una descendencia.', 'From Ur of the Chaldeans to Haran, and on to Canaan and Egypt: Abraham’s road after God promised him a land and descendants.')),
  jacob: trip('viajes-de-jacob', b('Viajes de Jacob en el mapa: de Betel a Harán y Egipto', 'Jacob’s journeys on the map: from Bethel to Haran and Egypt'),
    b('Jacob huye de Esaú, sueña en Betel, forma su familia en Harán y vuelve con otro nombre: Israel. Ya anciano, baja a Egipto con José.', 'Jacob flees from Esau, dreams at Bethel, starts his family in Haran and returns with a new name: Israel. As an old man he goes down to Egypt, to Joseph.')),
  exodo: trip('exodo', b('Mapa del Éxodo: la ruta de Moisés de Egipto a Canaán', 'Map of the Exodus: Moses’ route from Egypt to Canaan'),
    b('Israel sale de Egipto con Moisés, cruza el mar, recibe la Ley en el Sinaí y pasa cuarenta años en el desierto hasta llegar frente a Canaán.', 'Israel leaves Egypt with Moses, crosses the sea, receives the Law at Sinai and spends forty years in the wilderness before reaching Canaan.')),
  josue: trip('conquista-de-canaan', b('Mapa de la conquista de Canaán: las campañas de Josué', 'Map of the conquest of Canaan: Joshua’s campaigns'),
    b('Josué cruza el Jordán, toma Jericó y Hai, y sigue por el sur y por el norte hasta que el tabernáculo queda en Silo.', 'Joshua crosses the Jordan, takes Jericho and Ai, and goes on through the south and the north until the tabernacle is set up in Shiloh.')),
  david: trip('david-huye-de-saul', b('Mapa de David cuando huye de Saúl, hasta ser rey', 'Map of David’s flight from Saul, until he is king'),
    b('Desde que Samuel lo unge en Belén hasta que reina en Jerusalén: las cuevas, los desiertos y las ciudades donde David se escondió de Saúl.', 'From his anointing in Bethlehem until he reigns in Jerusalem: the caves, deserts and towns where David hid from Saul.')),
  elias: trip('viajes-de-elias', b('Viajes del profeta Elías en el mapa', 'The prophet Elijah’s journeys on the map'),
    b('Del arroyo de Querit al monte Carmelo, del desierto al monte Sinaí y de vuelta al Jordán: el camino de Elías en los días del rey Acab.', 'From the brook Cherith to Mount Carmel, from the desert to Mount Sinai and back to the Jordan: Elijah’s road in the days of King Ahab.')),
  destierro: trip('destierro-en-babilonia', b('Mapa del destierro en Babilonia y el regreso a Jerusalén', 'Map of the exile in Babylon and the return to Jerusalem'),
    b('Nabucodonosor destruye Jerusalén y lleva al pueblo a Babilonia. Con Ciro de Persia, los desterrados empiezan a volver y levantan de nuevo el templo.', 'Nebuchadnezzar destroys Jerusalem and takes the people to Babylon. Under Cyrus of Persia the exiles begin to return and rebuild the temple.')),
  jesus: trip('vida-de-jesus', b('Mapa de la vida de Jesús: los lugares donde estuvo', 'Map of the life of Jesus: the places where he was'),
    b('De Belén al monte de los Olivos: dónde nació Jesús, dónde creció, enseñó y sanó, dónde murió y dónde lo vieron resucitado.', 'From Bethlehem to the Mount of Olives: where Jesus was born, grew up, taught and healed, where he died and where he was seen risen.')),
  pablo: trip('viajes-de-pablo', b('Viajes de Pablo: mapa de los tres viajes misioneros y el de Roma', 'Paul’s missionary journeys: map of the three trips and Rome'),
    b('Pablo hizo tres viajes misioneros, hacia los años 47 a 57, y un cuarto como preso hasta Roma. Aquí están los cuatro juntos, según el libro de los Hechos.', 'Paul made three missionary journeys, around the years 47 to 57, and a fourth as a prisoner to Rome. Here are all four together, following the book of Acts.')),
  'pablo-1': trip('primer-viaje-de-pablo', b('Primer viaje de Pablo: mapa y ciudades, paso a paso', 'Paul’s first journey: map and cities, step by step'),
    b('Pablo y Bernabé salen de Antioquía de Siria, cruzan Chipre y anuncian el evangelio en las ciudades del sur de la actual Turquía.', 'Paul and Barnabas set out from Antioch in Syria, cross Cyprus and announce the gospel in the cities of what is now southern Turkey.')),
  'pablo-2': trip('segundo-viaje-de-pablo', b('Segundo viaje de Pablo: mapa y ciudades, paso a paso', 'Paul’s second journey: map and cities, step by step'),
    b('Pablo sale con Silas, pasa a Europa y llega a Filipos, Tesalónica, Berea, Atenas y Corinto, donde se queda un año y medio.', 'Paul sets out with Silas, crosses into Europe and reaches Philippi, Thessalonica, Berea, Athens and Corinth, where he stays a year and a half.')),
  'pablo-3': trip('tercer-viaje-de-pablo', b('Tercer viaje de Pablo: mapa y ciudades, paso a paso', 'Paul’s third journey: map and cities, step by step'),
    b('Pablo enseña más de dos años en Éfeso, vuelve a visitar las iglesias de Macedonia y Grecia y sube a Jerusalén, donde sabe que lo esperan cadenas.', 'Paul teaches for more than two years in Ephesus, visits the churches of Macedonia and Greece again and goes up to Jerusalem, knowing that chains await him.')),
  roma: trip('viaje-de-pablo-a-roma', b('El viaje de Pablo a Roma: mapa del naufragio y las paradas', 'Paul’s voyage to Rome: map of the shipwreck and the stops'),
    b('Pablo apela a César y lo llevan preso por mar. Tras una tormenta de catorce días naufraga en Malta, y al fin llega a Roma.', 'Paul appeals to Caesar and is taken by sea as a prisoner. After a fourteen-day storm he is shipwrecked on Malta, and at last reaches Rome.')),
  'siete-iglesias': trip('siete-iglesias-de-apocalipsis', b('Mapa de las siete iglesias de Apocalipsis', 'Map of the seven churches of Revelation'),
    b('Desde la isla de Patmos, Juan escribe a siete iglesias de la provincia de Asia, en el oeste de la actual Turquía. Qué le dice Jesús a cada una.', 'From the island of Patmos, John writes to seven churches in the province of Asia, in the west of what is now Turkey. What Jesus says to each one.')),
}
/** Los cuatro viajes de Pablo, juntos en un mismo mapa. */
export const PAUL = { id: 'pablo', of: ['pablo-1', 'pablo-2', 'pablo-3', 'roma'], ...b('Viajes de Pablo', 'Paul’s journeys') }
export const tripPath = (id: string) => `/mapas/${TRIPS[id]!.slug}`
export const tripAt = (slug: string) => Object.keys(TRIPS).find((id) => TRIPS[id]!.slug === slug)
