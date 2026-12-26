// Línea de tiempo de la Biblia. Años negativos: antes de Cristo.
// Reyes de Judá e Israel: cronología de E. R. Thiele, la más usada; otras difieren en unos pocos años.
// En la fecha: «~» aproximada, «?» discutida (y la nota dice por qué). Cuando un rey gobernó junto a su padre, se cuenta desde ese momento.
import { findBook, vid, type Lang } from './refs'

export type Lane = 'e' | 'f' | 'u' | 'j' | 'i' | 'p' | 's'
/** e imperios · f gobernantes de otros pueblos · u el reino unido · j Judá · i Israel · p profetas · s sucesos */
// En el orden en que se ven
export const LANES: Record<Lane, Record<Lang, string>> = {
  u: { es: 'Reyes de todo Israel', en: 'Kings of all Israel' }, j: { es: 'Reyes de Judá', en: 'Kings of Judah' }, i: { es: 'Reyes de Israel', en: 'Kings of Israel' }, p: { es: 'Profetas', en: 'Prophets' }, s: { es: 'Sucesos', en: 'Events' }, f: { es: 'Gobernantes de otros pueblos', en: 'Rulers of other peoples' }, e: { es: 'Imperios', en: 'Empires' },
}
export interface Period { id: string; from: number; to: number; px: number; es: string; en: string }
/** px: cuántos píxeles ocupa un año, según lo llena que esté cada época. */
export const PERIODS: Period[] = [
  { id: 'patriarcas', from: -2200, to: -1052, px: 0.9, es: 'De Abraham a los jueces', en: 'From Abraham to the judges' },
  { id: 'reino-unido', from: -1060, to: -925, px: 6, es: 'El reino unido', en: 'The united kingdom' },
  { id: 'dos-reinos', from: -931, to: -720, px: 9, es: 'Israel y Judá', en: 'Israel and Judah' },
  { id: 'judea-y-exilio', from: -725, to: -536, px: 8, es: 'Judá sola y el exilio', en: 'Judah alone and the exile' },
  { id: 'regreso', from: -540, to: -400, px: 7, es: 'El regreso', en: 'The return' },
  { id: 'entre-testamentos', from: -400, to: -1, px: 3, es: 'Entre los dos Testamentos', en: 'Between the Testaments' },
  { id: 'jesus-y-la-iglesia', from: -10, to: 100, px: 13, es: 'Jesús y la primera iglesia', en: 'Jesus and the first church' },
]
// carril | desde | hasta | es | en | citas | nota es | nota en
const TABLE = `
e | -2112~ | -2004~ | Ur (Sumeria) | Ur (Sumer) | Gen 11:31 | |
e | -1550~ | -1070~ | Egipto, Imperio Nuevo | Egypt, New Kingdom | Ex 1:8-11 | |
e | -911 | -609 | Asiria | Assyria | 2 Kings 17:5-6; Isa 10:5 | Nínive cayó en 612 a. C. y el último ejército asirio, en 609. | Nineveh fell in 612 BC and the last Assyrian army in 609.
e | -626 | -539 | Babilonia | Babylon | 2 Kings 25:1; Dan 1:1 | |
e | -539 | -331 | Persia | Persia | Ezra 1:1; Esth 1:1 | |
e | -332 | -323 | Alejandro Magno | Alexander the Great | Dan 8:21 | |
e | -301 | -198 | Los Tolomeos (Egipto) | The Ptolemies (Egypt) | Dan 11:5 | Descendientes de un general de Alejandro. Gobernaron Judea desde Egipto. | Descendants of one of Alexander’s generals. They ruled Judea from Egypt.
e | -198 | -142 | Los Seléucidas (Siria) | The Seleucids (Syria) | Dan 11:15-16 | Descendientes de otro general de Alejandro. | Descendants of another of Alexander’s generals.
e | -142 | -63 | Judea independiente (asmoneos) | Independent Judea (Hasmoneans) | | La familia de los Macabeos gobierna tras expulsar a los seléucidas. | The Maccabean family rules after driving out the Seleucids.
e | -63 | 100 | Roma | Rome | Luke 2:1; John 11:48 | |
f | -745 | -727 | Tiglat-pileser III (Asiria) | Tiglath-pileser III (Assyria) | 2 Kings 15:29; 2 Kings 16:7 | La Biblia lo llama también Pul. | The Bible also calls him Pul.
f | -727 | -722 | Salmanasar V (Asiria) | Shalmaneser V (Assyria) | 2 Kings 17:3-6 | |
f | -722 | -705 | Sargón II (Asiria) | Sargon II (Assyria) | Isa 20:1 | |
f | -705 | -681 | Senaquerib (Asiria) | Sennacherib (Assyria) | 2 Kings 18:13; 2 Kings 19:36-37 | |
f | -681 | -669 | Esar-hadón (Asiria) | Esarhaddon (Assyria) | 2 Kings 19:37; Ezra 4:2 | |
f | -669 | -631~ | Asurbanipal (Asiria) | Ashurbanipal (Assyria) | Ezra 4:10 | Suele identificarse con el Asnapar de Esdras. | Usually identified with the Osnappar of Ezra.
f | -610 | -595 | Faraón Necao II | Pharaoh Neco II | 2 Kings 23:29 | |
f | -605 | -562 | Nabucodonosor II (Babilonia) | Nebuchadnezzar II (Babylon) | 2 Kings 24:1; Dan 2:1 | |
f | -562 | -560 | Evil-merodac (Babilonia) | Evil-merodach (Babylon) | 2 Kings 25:27-30 | |
f | -556 | -539 | Nabonido y Belsasar (Babilonia) | Nabonidus and Belshazzar (Babylon) | Dan 5:1 | Nabonido era el rey; Belsasar, su hijo, gobernaba en Babilonia en su ausencia. | Nabonidus was the king; Belshazzar, his son, ruled in Babylon in his absence.
f | -539 | -530 | Ciro (Persia) | Cyrus (Persia) | Ezra 1:1-4; Isa 45:1 | Ya reinaba en Persia; en 539 a. C. toma Babilonia. | He already ruled Persia; in 539 BC he takes Babylon.
f | -522 | -486 | Darío I (Persia) | Darius I (Persia) | Ezra 6:1; Hag 1:1 | |
f | -486 | -465 | Jerjes I, Asuero (Persia) | Xerxes I, Ahasuerus (Persia) | Esth 1:1; Ezra 4:6 | |
f | -465 | -424 | Artajerjes I (Persia) | Artaxerxes I (Persia) | Ezra 7:1; Neh 2:1 | |
f | -175 | -164 | Antíoco IV Epífanes | Antiochus IV Epiphanes | Dan 11:31 | Prohibió la ley de Moisés y profanó el templo. | He banned the law of Moses and desecrated the temple.
f | -37 | -4 | Herodes el Grande | Herod the Great | Matt 2:1; Luke 1:5 | |
f | -27 | 14 | Augusto (Roma) | Augustus (Rome) | Luke 2:1 | |
f | -4 | 39 | Herodes Antipas | Herod Antipas | Mark 6:14; Luke 23:7 | Gobernó Galilea en tiempos de Jesús. | He ruled Galilee in the time of Jesus.
f | 14 | 37 | Tiberio (Roma) | Tiberius (Rome) | Luke 3:1 | |
f | 26 | 36 | Poncio Pilato | Pontius Pilate | Luke 3:1; John 18:29 | |
f | 41 | 44 | Herodes Agripa I | Herod Agrippa I | Acts 12:1; Acts 12:23 | |
f | 41 | 54 | Claudio (Roma) | Claudius (Rome) | Acts 11:28; Acts 18:2 | |
f | 54 | 68 | Nerón (Roma) | Nero (Rome) | Acts 25:11 | Es el César a quien apela Pablo. | He is the Caesar to whom Paul appeals.
f | 69 | 79 | Vespasiano (Roma) | Vespasian (Rome) | | Dirigió la guerra contra los judíos; su hijo Tito tomó Jerusalén. | He led the war against the Jews; his son Titus took Jerusalem.
f | 81 | 96 | Domiciano (Roma) | Domitian (Rome) | | |
u | -1050?~ | -1010 | Saúl | Saul | 1 Sam 10:1; 1 Sam 31:6 | El hebreo de 1 Samuel 13:1 no conserva bien la cifra de su reinado. Hechos 13:21 habla de cuarenta años. | The Hebrew of 1 Samuel 13:1 does not preserve the length of his reign well. Acts 13:21 speaks of forty years.
u | -1010 | -970 | David | David | 2 Sam 5:4-5; 1 Kings 2:11 | |
u | -970 | -930 | Salomón | Solomon | 1 Kings 1:39; 1 Kings 11:42 | |
j | -930 | -913 | Roboam | Rehoboam | 1 Kings 14:21-31 | |
j | -913 | -910 | Abiam | Abijam | 1 Kings 15:1-8 | |
j | -910 | -869 | Asa | Asa | 1 Kings 15:9-24 | |
j | -872 | -848 | Josafat | Jehoshaphat | 1 Kings 22:41-50 | |
j | -853 | -841 | Joram | Jehoram | 2 Kings 8:16-24 | |
j | -841 | -841 | Ocozías | Ahaziah | 2 Kings 8:25-29 | |
j | -841 | -835 | Atalía, reina | Athaliah, queen | 2 Kings 11:1-16 | |
j | -835 | -796 | Joás | Joash | 2 Kings 12:1-21 | |
j | -796 | -767 | Amasías | Amaziah | 2 Kings 14:1-20 | |
j | -792 | -740 | Uzías (Azarías) | Uzziah (Azariah) | 2 Kings 15:1-7; Isa 6:1 | |
j | -750 | -732 | Jotam | Jotham | 2 Kings 15:32-38 | |
j | -735 | -715 | Acaz | Ahaz | 2 Kings 16:1-20; Isa 7:1 | |
j | -715? | -686 | Ezequías | Hezekiah | 2 Kings 18:1-8 | 2 Reyes 18:1 lo hace rey en tiempos de Oseas de Israel, hacia 729 a. C.; 2 Reyes 18:13 lleva a 715. Muchos piensan que primero gobernó junto a su padre. | 2 Kings 18:1 makes him king in the days of Hoshea of Israel, about 729 BC; 2 Kings 18:13 points to 715. Many think he first ruled alongside his father.
j | -697 | -642 | Manasés | Manasseh | 2 Kings 21:1-18 | |
j | -642 | -640 | Amón | Amon | 2 Kings 21:19-26 | |
j | -640 | -609 | Josías | Josiah | 2 Kings 22:1-2; 2 Kings 23:25 | |
j | -609 | -609 | Joacaz | Jehoahaz | 2 Kings 23:31-34 | |
j | -609 | -598 | Joacim | Jehoiakim | 2 Kings 23:36-37; Jer 36:23 | |
j | -598 | -597 | Joaquín | Jehoiachin | 2 Kings 24:8-16 | |
j | -597 | -586 | Sedequías | Zedekiah | 2 Kings 24:18-20; 2 Kings 25:6-7 | |
i | -930 | -909 | Jeroboam I | Jeroboam I | 1 Kings 12:20; 1 Kings 14:20 | |
i | -909 | -908 | Nadab | Nadab | 1 Kings 15:25-31 | |
i | -908 | -886 | Baasa | Baasha | 1 Kings 15:33-34 | |
i | -886 | -885 | Ela | Elah | 1 Kings 16:8-14 | |
i | -885 | -885 | Zimri | Zimri | 1 Kings 16:15-20 | Reinó siete días. | He reigned seven days.
i | -885 | -880 | Tibni, rival de Omri | Tibni, Omri’s rival | 1 Kings 16:21-22 | |
i | -885 | -874 | Omri | Omri | 1 Kings 16:23-28 | |
i | -874 | -853 | Acab | Ahab | 1 Kings 16:29-34 | |
i | -853 | -852 | Ocozías | Ahaziah | 1 Kings 22:51-53 | |
i | -852 | -841 | Joram | Joram | 2 Kings 3:1-3 | |
i | -841 | -814 | Jehú | Jehu | 2 Kings 10:28-36 | |
i | -814 | -798 | Joacaz | Jehoahaz | 2 Kings 13:1-9 | |
i | -798 | -782 | Joás | Jehoash | 2 Kings 13:10-13 | |
i | -793 | -753 | Jeroboam II | Jeroboam II | 2 Kings 14:23-29 | |
i | -753 | -752 | Zacarías | Zechariah | 2 Kings 15:8-12 | |
i | -752 | -752 | Salum | Shallum | 2 Kings 15:13-15 | Reinó un mes. | He reigned one month.
i | -752 | -742 | Manahem | Menahem | 2 Kings 15:16-22 | |
i | -742 | -740 | Pekaía | Pekahiah | 2 Kings 15:23-26 | |
i | -752? | -732 | Peka | Pekah | 2 Kings 15:27-31 | La Biblia le da veinte años. Para que quepan, Thiele supone que empezó como rival de Manahem en otra parte del país; otros lo hacen reinar solo desde 740 a. C. | The Bible gives him twenty years. To fit them, Thiele supposes he began as Menahem’s rival elsewhere in the country; others have him reign only from 740 BC.
i | -732 | -722 | Oseas | Hoshea | 2 Kings 17:1-6 | |
p | -1080~ | -1015~ | Samuel | Samuel | 1 Sam 3:20; 1 Sam 25:1 | |
p | -1005~ | -970~ | Natán | Nathan | 2 Sam 7:2-4; 2 Sam 12:1 | |
p | -930~ | -910~ | Ahías | Ahijah | 1 Kings 11:29-31; 1 Kings 14:2 | |
p | -870~ | -850~ | Elías | Elijah | 1 Kings 17:1; 2 Kings 2:11 | |
p | -850~ | -797~ | Eliseo | Elisha | 2 Kings 2:15; 2 Kings 13:14 | |
p | -785~ | -760~ | Jonás | Jonah | 2 Kings 14:25; Jonah 1:1 | |
p | -760~ | -750~ | Amós | Amos | Amos 1:1 | |
p | -750~ | -722~ | Oseas | Hosea | Hos 1:1 | |
p | -740 | -686?~ | Isaías | Isaiah | Isa 1:1; Isa 6:1 | Su ministerio va de Uzías a Ezequías. Muchos estudiosos atribuyen los capítulos 40-66 a discípulos suyos del exilio y después; otros defienden un solo autor. | His ministry runs from Uzziah to Hezekiah. Many scholars attribute chapters 40-66 to later disciples during and after the exile; others defend a single author.
p | -735~ | -700~ | Miqueas | Micah | Mic 1:1; Jer 26:18 | |
p | -663~ | -612~ | Nahúm | Nahum | Nah 3:8 | Conoce la caída de Tebas (663 a. C.) y anuncia la de Nínive (612). | He knows of the fall of Thebes (663 BC) and announces that of Nineveh (612).
p | -640~ | -622~ | Sofonías | Zephaniah | Zeph 1:1 | |
p | -627 | -580~ | Jeremías | Jeremiah | Jer 1:1-3 | |
p | -610~ | -598~ | Habacuc | Habakkuk | Hab 1:6 | |
p | -605 | -536? | Daniel | Daniel | Dan 1:1; Dan 10:1 | Son las fechas que da el libro. Se discute cuándo se escribió: en el siglo VI a. C., como se ha leído tradicionalmente, o hacia 165 a. C., como piensa la mayoría de los estudiosos críticos. | These are the dates the book gives. When it was written is debated: in the 6th century BC, as traditionally read, or about 165 BC, as most critical scholars think.
p | -593 | -571 | Ezequiel | Ezekiel | Ezek 1:2; Ezek 29:17 | |
p | -586?~ | -550?~ | Abdías | Obadiah | Obad 1:11 | Lo más aceptado es que habla de la caída de Jerusalén en 586 a. C.; algunos lo sitúan en el siglo IX. | Most think he speaks of the fall of Jerusalem in 586 BC; some place him in the 9th century.
p | -520 | -520 | Hageo | Haggai | Hag 1:1 | |
p | -520 | -518 | Zacarías | Zechariah | Zech 1:1; Zech 7:1 | Es lo que fecha el libro. Los capítulos 9-14 no llevan fecha y se discute de cuándo son. | This is what the book dates. Chapters 9-14 carry no date and their time is debated.
p | -500?~ | -400?~ | Joel | Joel | Joel 1:1 | El libro no da fecha. Las propuestas van del siglo IX al IV a. C. | The book gives no date. Proposals range from the 9th to the 4th century BC.
p | -460~ | -430~ | Malaquías | Malachi | Mal 1:1 | |
p | 28~ | 30~ | Juan el Bautista | John the Baptist | Luke 3:1-3; Matt 11:13-14 | |
s | -2091?~ | -2091?~ | Dios llama a Abraham | God calls Abraham | Gen 12:1-4 | Sumando los años que da el texto hebreo sale hacia 2091 a. C. Muchos estudiosos lo ponen algunos siglos después, y otros piensan que no se puede fechar. | Adding up the years in the Hebrew text gives about 2091 BC. Many scholars place him some centuries later, and others think he cannot be dated.
s | -1876?~ | -1876?~ | Jacob baja a Egipto | Jacob goes down to Egypt | Gen 46:5-7 | Depende de la fecha del éxodo y de si los 430 años de Éxodo 12:40 se cuentan solo en Egipto o desde Abraham (Gálatas 3:17). | It depends on the date of the exodus and on whether the 430 years of Exodus 12:40 are counted in Egypt only or from Abraham (Galatians 3:17).
s | -1446? | -1446? | El éxodo, fecha temprana | The exodus, early date | Ex 12:40-41; 1 Kings 6:1 | 1 Reyes 6:1 cuenta 480 años hasta el templo de Salomón: 1446 a. C. | 1 Kings 6:1 counts 480 years to Solomon’s temple: 1446 BC.
s | -1406? | -1406? | Entrada en Canaán, fecha temprana | Entry into Canaan, early date | Josh 3:17; Judg 11:26 | Cuarenta años después de la fecha temprana del éxodo. | Forty years after the early date of the exodus.
s | -1260?~ | -1260?~ | El éxodo, fecha tardía | The exodus, late date | Ex 1:11 | Se apoya en la ciudad de Ramesés (Éxodo 1:11), del siglo XIII a. C. Los 480 años de 1 Reyes 6:1 serían entonces un número redondo de doce generaciones. | It rests on the city of Rameses (Exodus 1:11), from the 13th century BC. The 480 years of 1 Kings 6:1 would then be a round number for twelve generations.
s | -1208 | -1208 | Primera mención de Israel fuera de la Biblia | First mention of Israel outside the Bible | | La estela del faraón Merneptah nombra a Israel entre los pueblos de Canaán. | The stele of Pharaoh Merneptah names Israel among the peoples of Canaan.
s | -1375?~ | -1050~ | Los jueces | The judges | Judg 2:16-19 | Su comienzo depende de la fecha del éxodo. | Its beginning depends on the date of the exodus.
s | -1003~ | -1003~ | David toma Jerusalén | David takes Jerusalem | 2 Sam 5:6-9 | |
s | -966 | -959 | Se construye el templo | The temple is built | 1 Kings 6:1; 1 Kings 6:37-38 | |
s | -930 | -930 | El reino se divide | The kingdom divides | 1 Kings 12:16-20 | |
s | -925 | -925 | Sisac de Egipto saquea Jerusalén | Shishak of Egypt plunders Jerusalem | 1 Kings 14:25-26 | |
s | -853 | -853 | Batalla de Qarqar | Battle of Qarqar | | Un documento asirio nombra a Acab entre los reyes que lucharon. Es una de las fechas que sostienen toda la cronología. | An Assyrian document names Ahab among the kings who fought. It is one of the dates that hold up the whole chronology.
s | -841 | -841 | Jehú paga tributo a Asiria | Jehu pays tribute to Assyria | | Aparece en el Obelisco Negro de Salmanasar III. | It appears on the Black Obelisk of Shalmaneser III.
s | -760~ | -760~ | El gran terremoto | The great earthquake | Amos 1:1; Zech 14:5 | |
s | -722 | -722 | Cae Samaria: fin de Israel | Samaria falls: the end of Israel | 2 Kings 17:5-6 | |
s | -701 | -701 | Senaquerib sitia Jerusalén | Sennacherib besieges Jerusalem | 2 Kings 18:13; 2 Kings 19:35 | |
s | -622 | -622 | Se halla el libro de la ley | The book of the law is found | 2 Kings 22:8 | |
s | -612 | -612 | Cae Nínive | Nineveh falls | Nah 3:7 | |
s | -605 | -605 | Batalla de Carquemis y primeros deportados | Battle of Carchemish and first deportees | Jer 46:2; Dan 1:1-4 | |
s | -597 | -597 | Segunda deportación | Second deportation | 2 Kings 24:12-16 | |
s | -586? | -586? | Cae Jerusalén y arde el templo | Jerusalem falls and the temple burns | 2 Kings 25:8-10 | Unos la fechan en 587 a. C. y otros en 586, según cómo se cuente el primer año de cada rey. | Some date it to 587 BC and others to 586, depending on how each king’s first year is counted.
s | -539 | -539 | Cae Babilonia | Babylon falls | Dan 5:30-31 | |
s | -538 | -538 | Ciro deja volver a los judíos | Cyrus lets the Jews return | Ezra 1:1-4 | |
s | -520 | -515 | Se reconstruye el templo | The temple is rebuilt | Ezra 5:1-2; Ezra 6:15 | |
s | -479 | -473 | Ester, reina | Esther, queen | Esth 2:16-17; Esth 9:1 | |
s | -458? | -458? | Esdras llega a Jerusalén | Ezra arrives in Jerusalem | Ezra 7:7-8 | Año séptimo de Artajerjes. Si fuera Artajerjes II, sería en 398 a. C. | Seventh year of Artaxerxes. If it were Artaxerxes II, it would be 398 BC.
s | -445 | -445 | Nehemías reconstruye la muralla | Nehemiah rebuilds the wall | Neh 2:1; Neh 6:15 | |
s | -332 | -332 | Alejandro pasa por Judea | Alexander passes through Judea | Dan 8:5-7 | |
s | -250~ | -250~ | La ley se traduce al griego | The law is translated into Greek | | Es el comienzo de la Septuaginta, la Biblia que más cita el Nuevo Testamento. | It is the beginning of the Septuagint, the Bible the New Testament quotes most.
s | -167 | -167 | Antíoco IV profana el templo | Antiochus IV desecrates the temple | Dan 11:31 | |
s | -164 | -164 | Se purifica el templo | The temple is cleansed | John 10:22 | Es el origen de la fiesta de la Dedicación, Janucá. | This is the origin of the Feast of Dedication, Hanukkah.
s | -63 | -63 | Pompeyo toma Jerusalén | Pompey takes Jerusalem | | |
s | -20~ | -20~ | Herodes empieza a ampliar el templo | Herod begins to enlarge the temple | John 2:20 | |
s | -5?~ | -5?~ | Nace Jesús | Jesus is born | Matt 2:1; Luke 2:1-7 | Fue antes de morir Herodes, que la mayoría fecha en 4 a. C. Lo usual es situarlo entre 7 y 4 a. C. | It was before Herod died, which most date to 4 BC. It is usually placed between 7 and 4 BC.
s | 27?~ | 30?~ | Jesús enseña y sana | Jesus teaches and heals | Luke 3:1; Luke 3:23 | Empieza hacia el año quince de Tiberio, que puede ser 27, 28 o 29, y dura entre uno y tres años y medio. | It begins around the fifteenth year of Tiberius, which may be 27, 28 or 29, and lasts between one and three and a half years.
s | 30? | 30? | Muerte y resurrección de Jesús | Death and resurrection of Jesus | Luke 23:33; Luke 24:6 | Las dos fechas más defendidas son el año 30 y el 33. | The two most defended dates are the years 30 and 33.
s | 34~ | 34~ | Conversión de Pablo | Conversion of Paul | Acts 9:3-6; Gal 1:15-18 | |
s | 44 | 44 | Muere Jacobo, hermano de Juan | James, brother of John, is killed | Acts 12:1-2 | |
s | 47~ | 57~ | Viajes de Pablo | Paul’s journeys | Acts 13:2-3; Acts 21:17 | |
s | 49~ | 49~ | Concilio de Jerusalén | Council of Jerusalem | Acts 15:6 | |
s | 60~ | 62~ | Pablo, preso en Roma | Paul, prisoner in Rome | Acts 28:16; Acts 28:30 | |
s | 64 | 68 | Nerón persigue a los cristianos | Nero persecutes the Christians | | La tradición antigua sitúa en estos años la muerte de Pedro y la de Pablo. | Ancient tradition places the deaths of Peter and Paul in these years.
s | 66 | 73 | Guerra de los judíos contra Roma | The Jewish war against Rome | Luke 21:20 | |
s | 70 | 70 | Cae Jerusalén y arde el templo | Jerusalem falls and the temple burns | Matt 24:2 | |
s | 95?~ | 95?~ | Juan escribe Apocalipsis | John writes Revelation | Rev 1:9-11 | Ireneo, en el siglo II, lo sitúa al final del reinado de Domiciano. Otros defienden una fecha anterior al año 70. | Irenaeus, in the 2nd century, places it at the end of Domitian’s reign. Others defend a date before the year 70.
`
export interface When { y: number; about: boolean; disputed: boolean }
export interface Fact { id: number; lane: Lane; from: When; to: When; es: string; en: string; refs: [number, number][]; note?: Record<Lang, string> }
const when = (s: string): When => {
  const m = s.match(/^(-?\d+)([?~]*)$/); if (!m || !+m[1]!) throw new Error('Fecha mal escrita: ' + s)
  return { y: +m[1]!, disputed: m[2]!.includes('?'), about: m[2]!.includes('~') }
}
const refsOf = (s: string): [number, number][] => s.split(';').filter((x) => x.trim()).map((x) => {
  const r = x.trim().match(/^(?:([123]) )?([A-Za-z]+) (\d+):(\d+)(?:-(\d+))?$/), b = r && findBook(r[1], r[2]!)
  if (!r || !b) throw new Error('Cita mal escrita: ' + x)
  return [vid(b, +r[3]!, +r[4]!), vid(b, +r[3]!, +(r[5] ?? r[4]!))]
})
export const FACTS: Fact[] = TABLE.trim().split('\n').map((line, i) => {
  const [lane, a, z, es, en, refs, nes, nen] = line.split('|').map((x) => x.trim())
  return { id: i, lane: lane as Lane, from: when(a!), to: when(z!), es: es!, en: en!, refs: refsOf(refs!), ...(nes ? { note: { es: nes, en: nen! } } : {}) }
})
/** Pasar del año 1 a. C. al 1 d. C. es un solo paso: no hubo año cero. */
export const pos = (y: number) => (y < 0 ? y : y - 1)
/** Un reinado que solo asoma un año en la época no cuenta; un suceso, sí. */
export const inPeriod = (f: Fact, p: Period) => pos(f.from.y) <= pos(p.to) && pos(f.to.y) >= pos(p.from) + (f.to.y === f.from.y ? 0 : 2)

const PROPHECY = `
Gen 15:13-14 | Ex 12:40-41 | b | Descendencia oprimida en tierra ajena, y liberada | Descendants oppressed in a foreign land, then freed | |
Josh 6:26 | 1 Kings 16:34 | b | Quien reconstruya Jericó perderá a sus hijos | Whoever rebuilds Jericho will lose his sons | |
2 Sam 7:12-16 | Luke 1:32-33 | n | Un trono para siempre en la casa de David | A throne forever in the house of David | |
1 Kings 13:2 | 2 Kings 23:15-16 | b | Un rey llamado Josías profanará el altar de Betel | A king named Josiah will defile the altar at Bethel | Entre los dos pasajes hay unos trescientos años. | Some three hundred years lie between the two passages.
Isa 7:14 | Matt 1:22-23 | n | Emanuel | Immanuel | Se discute si Isaías hablaba también de un niño nacido en los días de Acaz. | It is debated whether Isaiah also spoke of a child born in the days of Ahaz.
Mic 5:2 | Matt 2:4-6 | n | El que gobernará saldrá de Belén | The ruler will come from Bethlehem | |
Isa 44:28 | Ezra 1:1-4 | b | Ciro mandará reconstruir Jerusalén | Cyrus will order Jerusalem rebuilt | Quienes leen Isaías 40-66 como obra del exilio lo ven escrito en vida de Ciro; quienes defienden un solo autor, unos ciento cincuenta años antes. | Those who read Isaiah 40-66 as a work of the exile see it as written in Cyrus’s lifetime; those who defend a single author, some hundred and fifty years earlier.
Isa 53:7-8 | Acts 8:32-35 | n | El siervo que sufre por los demás | The servant who suffers for others | La lectura judía más extendida ve en el siervo al pueblo de Israel. | The most widespread Jewish reading sees the servant as the people of Israel.
Nah 3:7 | - | h | Nínive será arrasada | Nineveh will be laid waste | La ciudad cayó en 612 a. C. ante babilonios y medos. | The city fell in 612 BC to the Babylonians and Medes.
Jer 25:11-12 | 2 Chron 36:20-23 | b | Setenta años bajo Babilonia | Seventy years under Babylon | Según se cuente, son los años de 605 a 538 a. C., los de 586 a 515 (de templo a templo) o un número redondo. | Depending on the count, they are the years from 605 to 538 BC, those from 586 to 515 (temple to temple) or a round number.
Jer 31:31-34 | Heb 8:6-13 | n | Un pacto nuevo | A new covenant | |
Ezek 26:3-14 | - | d | La ruina de Tiro | The ruin of Tyre | Nabucodonosor la sitió trece años y Alejandro la tomó en 332 a. C. El propio Ezequiel 29:17-18 reconoce que el primero no obtuvo botín, y se discute hasta qué punto se cumplió cada detalle. | Nebuchadnezzar besieged it for thirteen years and Alexander took it in 332 BC. Ezekiel 29:17-18 itself admits the former got no plunder, and how far each detail was fulfilled is debated.
Dan 5:26-28 | Dan 5:30-31 | b | El reino de Babilonia pasa a medos y persas | Babylon’s kingdom passes to the Medes and Persians | |
Dan 8:20-22 | - | h | De Persia a Grecia, y un imperio roto en cuatro | From Persia to Greece, and an empire broken in four | Al morir Alejandro, sus generales se repartieron el imperio. Se discute si el libro se escribió antes o después de aquello. | When Alexander died, his generals divided the empire. Whether the book was written before or after that is debated.
Dan 2:31-45 | - | v | Cuatro reinos y una piedra | Four kingdoms and a stone | |
Dan 9:24-27 | - | v | Las setenta semanas | The seventy weeks | |
Joel 2:28-32 | Acts 2:16-21 | n | El Espíritu sobre toda carne | The Spirit on all flesh | |
Zech 9:9 | Matt 21:4-5 | n | El rey que llega sobre un asno | The king who comes on a donkey | |
Zech 12:10 | John 19:36-37 | n | Mirarán al que traspasaron | They will look on the one they pierced | Apocalipsis 1:7 lo aplica también al regreso de Cristo. | Revelation 1:7 also applies it to Christ’s return.
Mal 4:5-6 | Matt 17:10-13 | n | Elías vendrá antes del gran día | Elijah will come before the great day | |
Ps 22:16-18 | John 19:23-24 | n | Se reparten sus vestidos | They divide his garments | |
Matt 24:2 | - | h | No quedará piedra sobre piedra del templo | Not one stone of the temple will be left on another | Los romanos lo destruyeron en el año 70. | The Romans destroyed it in the year 70.
Rom 11:25-27 | - | v | «Todo Israel será salvo» | “All Israel will be saved” | |
1 Thess 4:16-17 | - | v | El regreso de Cristo y la resurrección | Christ’s return and the resurrection | |
Rev 20:1-6 | - | v | Los mil años | The thousand years | |
Isa 65:17-25 | - | v | Cielos nuevos y tierra nueva | New heavens and a new earth | |
`
/** b: la Biblia cuenta el cumplimiento · n: el Nuevo Testamento lo da por cumplido en Jesús y la iglesia · h: lo muestra la historia · d: se discute · v: hay varias posturas */
export type Kind = 'b' | 'n' | 'h' | 'd' | 'v'
export interface Prophecy { said: [number, number]; done?: [number, number]; kind: Kind; es: string; en: string; note?: Record<Lang, string> }
export const PROPHECIES: Prophecy[] = PROPHECY.trim().split('\n').map((line) => {
  const [a, z, kind, es, en, nes, nen] = line.split('|').map((x) => x.trim())
  return { said: refsOf(a!)[0]!, ...(z !== '-' ? { done: refsOf(z!)[0]! } : {}), kind: kind as Kind, es: es!, en: en!, ...(nes ? { note: { es: nes, en: nen! } } : {}) }
})
/** Coloca las barras de un carril en el menor número de filas sin que se pisen. `w`: ancho que ocupa cada una con su nombre. */
export function rows<X>(items: X[], at: (x: X) => [number, number]): X[][] {
  const out: { end: number; xs: X[] }[] = []
  for (const x of [...items].sort((p, q) => at(p)[0] - at(q)[0])) {
    const [a, z] = at(x), r = out.find((o) => o.end <= a)
    if (r) { r.xs.push(x); r.end = z } else out.push({ end: z, xs: [x] })
  }
  return out.map((o) => o.xs)
}
