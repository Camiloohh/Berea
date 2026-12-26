// Cómo leen las distintas escuelas cristianas los pasajes más discutidos sobre el fin. Berea no toma partido:
// las posturas van siempre en orden alfabético, cada una con sus argumentos, la pregunta que le hacen las demás y dónde leerla.
// Los resúmenes son propios. De los autores antiguos se ha comprobado el lugar citado; de los modernos, que la obra exista con ese autor y año.
import { b, PLACES, type Place, type T } from './places'

export type ViewId = 'a' | 'p' | 'm' | 'r'

export interface School { id: ViewId; name: T; says: T; order: T[]; note: T }
export const SCHOOLS: School[] = [
  {
    id: 'a', name: b('Amilenial', 'Amillennial'),
    says: b('Los mil años son un símbolo del tiempo entre la primera venida de Cristo y su regreso. Él ya reina desde el cielo.', 'The thousand years are a symbol of the time between Christ’s first coming and his return. He already reigns from heaven.'),
    order: [b('Cristo reina: los mil años', 'Christ reigns: the thousand years'), b('Regreso de Cristo', 'Christ’s return'), b('Resurrección y juicio', 'Resurrection and judgment'), b('Creación nueva', 'New creation')],
    note: b('Lo común desde Agustín (siglo V) en la Iglesia católica y en buena parte de las iglesias luteranas y reformadas.', 'Common since Augustine (5th century) in the Catholic Church and in much of the Lutheran and Reformed churches.'),
  },
  {
    id: 'p', name: b('Postmilenial', 'Postmillennial'),
    says: b('El evangelio irá transformando a las naciones hasta un largo tiempo de paz y justicia. Cristo vuelve después.', 'The gospel will go on transforming the nations until a long time of peace and justice. Christ returns afterwards.'),
    order: [b('El evangelio avanza', 'The gospel advances'), b('Los mil años de bendición', 'The thousand years of blessing'), b('Regreso de Cristo', 'Christ’s return'), b('Resurrección y juicio', 'Resurrection and judgment'), b('Creación nueva', 'New creation')],
    note: b('Muy extendida entre los protestantes de habla inglesa en los siglos XVIII y XIX.', 'Very widespread among English-speaking Protestants in the 18th and 19th centuries.'),
  },
  {
    id: 'm', name: b('Premilenial', 'Premillennial'),
    says: b('Cristo vuelve antes de los mil años y reina en la tierra. Después vienen el juicio final y la creación nueva.', 'Christ returns before the thousand years and reigns on earth. Then come the final judgment and the new creation.'),
    order: [b('Tiempo de la iglesia', 'The age of the church'), b('Gran tribulación', 'Great tribulation'), b('Regreso de Cristo', 'Christ’s return'), b('Los mil años', 'The thousand years'), b('Juicio final', 'Final judgment'), b('Creación nueva', 'New creation')],
    note: b('Tiene dos ramas. La histórica viene de los primeros siglos y ve un solo pueblo de Dios. La dispensacional, del siglo XIX, distingue a Israel de la iglesia y suele poner el arrebatamiento antes de la tribulación.', 'It has two branches. The historic one goes back to the first centuries and sees one people of God. The dispensational one, from the 19th century, distinguishes Israel from the church and usually places the rapture before the tribulation.'),
  },
  {
    id: 'r', name: b('Preterista', 'Preterist'),
    says: b('Buena parte de las profecías del Nuevo Testamento se cumplió en el siglo I, sobre todo con la caída de Jerusalén en el año 70.', 'Many New Testament prophecies were fulfilled in the 1st century, above all with the fall of Jerusalem in the year 70.'),
    order: [b('Año 70: juicio sobre Jerusalén', 'Year 70: judgment on Jerusalem'), b('Tiempo de la iglesia', 'The age of the church'), b('Regreso de Cristo y juicio', 'Christ’s return and judgment'), b('Creación nueva', 'New creation')],
    note: b('Responde a otra pregunta: cuándo se cumple la profecía. Por eso muchos preteristas son a la vez amileniales o postmileniales. Aquí hablamos del preterismo parcial, que sigue esperando el regreso de Cristo. El completo dice que ya ocurrió todo, también la resurrección, y casi todas las iglesias lo rechazan.', 'It answers a different question: when prophecy is fulfilled. That is why many preterists are also amillennial or postmillennial. Here we mean partial preterism, which still awaits Christ’s return. Full preterism says everything has already happened, the resurrection included, and nearly all churches reject it.'),
  },
]

export interface Source { by: string; t: T; y: string; url?: string; com?: 'jfb' | 'mhenry' }
const S = (by: string, title: string | T, y: string, more: Partial<Source> = {}): Source => ({ by, t: typeof title === 'string' ? b(title, title) : title, y, ...more })
const NA = 'https://www.newadvent.org/fathers/'
export const SOURCES = {
  justino: S('Justino Mártir|Justin Martyr', b('Diálogo con Trifón', 'Dialogue with Trypho'), 'siglo II|2nd century', { url: NA + '01286.htm' }),
  ireneo: S('Ireneo de Lyon|Irenaeus of Lyons', b('Contra las herejías', 'Against Heresies'), 'siglo II|2nd century', { url: NA + '0103.htm' }),
  hipolito: S('Hipólito de Roma|Hippolytus of Rome', b('Sobre Cristo y el Anticristo', 'On Christ and Antichrist'), 'siglo III|3rd century', { url: NA + '0516.htm' }),
  eusebio: S('Eusebio de Cesarea|Eusebius of Caesarea', b('Historia eclesiástica', 'Church History'), 'siglo IV|4th century', { url: NA + '2501.htm' }),
  agustin: S('Agustín de Hipona|Augustine of Hippo', b('La ciudad de Dios', 'The City of God'), 'siglo V|5th century', { url: NA + '1201.htm' }),
  josefo: S('Flavio Josefo|Flavius Josephus', b('La guerra de los judíos', 'The Jewish War'), 'siglo I|1st century', { url: 'https://www.gutenberg.org/ebooks/2850' }),
  mhenry: S('Matthew Henry', b('Comentario de toda la Biblia', 'Commentary on the Whole Bible'), '1706-1714', { com: 'mhenry' }),
  jfb: S('Jamieson, Fausset & Brown', b('Comentario crítico y explicativo', 'Commentary Critical and Explanatory'), '1871', { com: 'jfb' }),
  edwards: S('Jonathan Edwards', 'A History of the Work of Redemption', '1774'),
  stuart: S('Moses Stuart', 'A Commentary on the Apocalypse', '1845'),
  seiss: S('J. A. Seiss', 'The Apocalypse', '1865'),
  hodge: S('Charles Hodge', 'Systematic Theology', '1871-1873'),
  russell: S('J. Stuart Russell', 'The Parousia', '1878'),
  anderson: S('Robert Anderson', 'The Coming Prince', '1881'),
  terry: S('Milton S. Terry', 'Biblical Apocalyptics', '1898'),
  warfield: S('B. B. Warfield', 'Biblical Doctrines', '1929'),
  vos: S('Geerhardus Vos', 'The Pauline Eschatology', '1930'),
  hendriksen: S('William Hendriksen', 'More Than Conquerors', '1940'),
  allis: S('Oswald T. Allis', 'Prophecy and the Church', '1945'),
  young: S('Edward J. Young', 'The Prophecy of Daniel', '1949'),
  ladd_hope: S('George E. Ladd', 'The Blessed Hope', '1956'),
  boettner: S('Loraine Boettner', 'The Millennium', '1957'),
  pentecost: S('J. Dwight Pentecost', 'Things to Come', '1958'),
  walvoord_mk: S('John F. Walvoord', 'The Millennial Kingdom', '1959'),
  walvoord_rev: S('John F. Walvoord', 'The Revelation of Jesus Christ', '1966'),
  walvoord_dan: S('John F. Walvoord', 'Daniel: The Key to Prophetic Revelation', '1971'),
  murray: S('Iain H. Murray', 'The Puritan Hope', '1971'),
  ladd_rev: S('George E. Ladd', 'A Commentary on the Revelation of John', '1972'),
  clouse: S('Robert G. Clouse (ed.)', 'The Meaning of the Millennium: Four Views', '1977'),
  hoekema: S('Anthony A. Hoekema', 'The Bible and the Future', '1979'),
  chilton: S('David Chilton', 'The Days of Vengeance', '1987'),
  gentry_fell: S('Kenneth L. Gentry', 'Before Jerusalem Fell', '1989'),
  wright_cov: S('N. T. Wright', 'The Climax of the Covenant', '1991'),
  gentry_dom: S('Kenneth L. Gentry', 'He Shall Have Dominion', '1992'),
  bauckham: S('Richard Bauckham', 'The Climax of Prophecy', '1993'),
  wright: S('N. T. Wright', 'Jesus and the Victory of God', '1996'),
  sproul: S('R. C. Sproul', 'The Last Days According to Jesus', '1998'),
  pate: S('C. Marvin Pate (ed.)', 'Four Views on the Book of Revelation', '1998'),
  beale: S('G. K. Beale', 'The Book of Revelation', '1999'),
  mathison: S('Keith A. Mathison', 'Postmillennialism: An Eschatology of Hope', '1999'),
  venema: S('Cornelis P. Venema', 'The Promise of the Future', '2000'),
  riddlebarger: S('Kim Riddlebarger', 'A Case for Amillennialism', '2003'),
  riddle_sin: S('Kim Riddlebarger', 'The Man of Sin', '2006'),
} satisfies Record<string, Source>
export type SourceId = keyof typeof SOURCES
/** Obras donde varias posturas dialogan entre sí. */
export const DEBATES: SourceId[] = ['clouse', 'pate']

export interface Reading { say: T; why: T[]; ask: T; src: [SourceId, string?][] }
export interface Passage extends Place { same: T; v: Record<ViewId, Reading> }
const BODY: Pick<Passage, 'same' | 'v'>[] = [
  {
    same: b('Cristo ya venció a Satanás en la cruz, y al final el diablo será juzgado para siempre.', 'Christ already defeated Satan at the cross, and in the end the devil will be judged forever.'),
    v: {
      a: {
        say: b('Es un número simbólico: todo el tiempo entre la primera venida de Cristo y su regreso. Satanás está limitado para que no impida que el evangelio llegue a las naciones, y los creyentes que murieron ya reinan con Cristo en el cielo.', 'It is a symbolic number: the whole time between Christ’s first coming and his return. Satan is restrained so that he cannot keep the gospel from the nations, and believers who have died already reign with Christ in heaven.'),
        why: [b('Jesús dijo que ya había atado al «hombre fuerte» (Mateo 12:29) y que el príncipe de este mundo sería echado fuera (Juan 12:31).', 'Jesus said he had already bound the “strong man” (Matthew 12:29) and that the ruler of this world would be cast out (John 12:31).'), b('Juan ve «almas», y Jesús habla de una sola hora en la que resucitan todos (Juan 5:28-29).', 'John sees “souls”, and Jesus speaks of one single hour in which all are raised (John 5:28-29).'), b('Apocalipsis cuenta varias veces la misma historia. Las batallas de Apocalipsis 19:17-21 y Apocalipsis 20:7-10 serían la misma, porque las dos evocan Ezequiel 38 y 39.', 'Revelation tells the same story several times. The battles of Revelation 19:17-21 and Revelation 20:7-10 would be the same one, since both echo Ezekiel 38 and 39.')],
        ask: b('Si Satanás está atado, ¿cómo es que anda como león rugiente (1 Pedro 5:8)? ¿Y por qué «vivieron» significaría dos cosas distintas en Apocalipsis 20:4 y Apocalipsis 20:5?', 'If Satan is bound, how does he prowl like a roaring lion (1 Peter 5:8)? And why would “came to life” mean two different things in Revelation 20:4 and Revelation 20:5?'),
        src: [['agustin', '20.7-9'], ['hendriksen'], ['hoekema'], ['beale']],
      },
      p: {
        say: b('Es una época de gran bendición en la que el evangelio alcanza a las naciones antes de que Cristo vuelva. Para unos abarca todo el tiempo de la iglesia; para otros, solo su último tramo.', 'It is an age of great blessing in which the gospel reaches the nations before Christ returns. For some it covers the whole age of the church; for others, only its last stretch.'),
        why: [b('El reino crece como la semilla de mostaza y la levadura (Mateo 13:31-33).', 'The kingdom grows like the mustard seed and the yeast (Matthew 13:31-33).'), b('Los salmos anuncian que todas las naciones servirán al Rey (Salmo 72:8-11; Salmo 22:27), y Jesús envía con toda autoridad (Mateo 28:18-20).', 'The psalms announce that all nations will serve the King (Psalm 72:8-11; Psalm 22:27), and Jesus sends with all authority (Matthew 28:18-20).'), b('El jinete de Apocalipsis 19:15 vence con la espada que sale de su boca: la palabra predicada.', 'The rider of Revelation 19:15 conquers with the sword that comes from his mouth: the preached word.')],
        ask: b('¿Cómo encaja con los anuncios de que la maldad aumentará (Mateo 24:9-14; 2 Timoteo 3:1-5)?', 'How does it fit with the warnings that evil will increase (Matthew 24:9-14; 2 Timothy 3:1-5)?'),
        src: [['boettner'], ['warfield', 'The Millennium and the Apocalypse'], ['gentry_dom'], ['mathison']],
      },
      m: {
        say: b('Cristo vuelve (Apocalipsis 19) y después reina en la tierra antes del juicio final. Los creyentes resucitan al comienzo de ese reinado y los demás al final. Unos toman los mil años al pie de la letra y otros como un tiempo largo.', 'Christ returns (Revelation 19) and then reigns on earth before the final judgment. Believers are raised at the start of that reign and the rest at its end. Some take the thousand years literally, others as a long time.'),
        why: [b('Es el orden en que lo cuenta Juan: primero el jinete, luego los mil años, después el juicio.', 'It is the order in which John tells it: first the rider, then the thousand years, then the judgment.'), b('En Apocalipsis 20:4-5 se usa el mismo verbo, «vivieron», para los dos grupos. Si el segundo resucita corporalmente, el primero también.', 'Revelation 20:4-5 uses the same verb, “came to life”, for both groups. If the second rises bodily, so does the first.'), b('Así lo entendieron varios autores muy antiguos, como Justino e Ireneo. El propio Justino reconoce que otros buenos cristianos no lo veían así.', 'Several very early authors, such as Justin and Irenaeus, understood it this way. Justin himself admits that other good Christians did not.')],
        ask: b('¿Por qué ningún otro pasaje habla de esos mil años? ¿Y cómo puede haber muerte y rebelión después del regreso de Cristo?', 'Why does no other passage speak of those thousand years? And how can there be death and rebellion after Christ’s return?'),
        src: [['justino', '80-81'], ['ireneo', '5.32-36'], ['jfb', 'Ap 20:4-6'], ['ladd_rev'], ['walvoord_mk']],
      },
      r: {
        say: b('Los mil años empiezan en el siglo I y llegan hasta el final de la historia. En este punto casi todos los preteristas son amileniales o postmileniales.', 'The thousand years begin in the 1st century and run to the end of history. On this point nearly all preterists are amillennial or postmillennial.'),
        why: [b('Los decapitados por no adorar a la bestia (Apocalipsis 20:4) serían los mártires de la persecución de Nerón.', 'Those beheaded for not worshiping the beast (Revelation 20:4) would be the martyrs of Nero’s persecution.'), b('Es la excepción que el mismo libro señala: casi todo debía suceder «pronto» (Apocalipsis 1:1), pero esto dura mil años.', 'It is the exception the book itself points out: nearly everything was to happen “soon” (Revelation 1:1), but this lasts a thousand years.')],
        ask: b('Si el libro habla de lo que iba a pasar pronto, ¿con qué criterio se deja esta parte fuera?', 'If the book speaks of what was about to happen, on what grounds is this part left out?'),
        src: [['russell'], ['chilton'], ['gentry_dom']],
      },
    },
  },
  {
    same: b('El libro se escribió para dar ánimo a iglesias reales que sufrían, y termina con la victoria de Cristo.', 'The book was written to encourage real churches that were suffering, and it ends with the victory of Christ.'),
    v: {
      a: {
        say: b('Durante todo el tiempo de la iglesia. Las visiones muestran, una y otra vez y desde distintos ángulos, la misma lucha y el mismo final.', 'Throughout the whole age of the church. The visions show, again and again and from different angles, the same struggle and the same ending.'),
        why: [b('Los sellos, las trompetas y las copas terminan cada uno en el juicio final (Apocalipsis 6:12-17; Apocalipsis 11:15-18; Apocalipsis 16:17-21).', 'The seals, the trumpets and the bowls each end in the final judgment (Revelation 6:12-17; Revelation 11:15-18; Revelation 16:17-21).'), b('Los «últimos días» empezaron con Cristo (Hechos 2:16-17; Hebreos 1:2).', 'The “last days” began with Christ (Acts 2:16-17; Hebrews 1:2).')],
        ask: b('Si los símbolos valen para cualquier época, ¿qué anunciaban en concreto a aquellas siete iglesias?', 'If the symbols apply to any age, what did they announce in particular to those seven churches?'),
        src: [['hendriksen'], ['hoekema'], ['beale']],
      },
      p: {
        say: b('No hay una sola respuesta. Los más antiguos leían el libro como un mapa de la historia de la iglesia; muchos de los actuales, como un anuncio del siglo I seguido del avance del reino.', 'There is no single answer. Earlier ones read the book as a map of church history; many today read it as an announcement about the 1st century followed by the advance of the kingdom.'),
        why: [b('El centro del libro es que el reino del mundo pasa a ser de Cristo (Apocalipsis 11:15).', 'The heart of the book is that the kingdom of the world becomes Christ’s (Revelation 11:15).'), b('Los juicios contra las potencias enemigas abren paso a que las naciones caminen a su luz (Apocalipsis 21:24).', 'The judgments on the hostile powers make way for the nations to walk by its light (Revelation 21:24).')],
        ask: b('Quienes leían la historia en Apocalipsis cambiaban de personajes en cada generación. ¿Cómo saber cuál acierta?', 'Those who read history into Revelation changed the characters in each generation. How do we know which one is right?'),
        src: [['edwards'], ['gentry_dom'], ['mathison']],
      },
      m: {
        say: b('Sobre todo al final de los tiempos. Desde el capítulo 4 (o el 6) se describen los años anteriores al regreso de Cristo.', 'Above all at the end of time. From chapter 4 (or 6) it describes the years before Christ’s return.'),
        why: [b('Juan divide su libro: lo que has visto, lo que es y lo que ha de ser después (Apocalipsis 1:19; Apocalipsis 4:1).', 'John divides his book: what you have seen, what is, and what will be afterwards (Revelation 1:19; Revelation 4:1).'), b('Todavía no ha ocurrido nada de la magnitud de las copas (Apocalipsis 16:18-21).', 'Nothing on the scale of the bowls has happened yet (Revelation 16:18-21).'), b('Ireneo sitúa la visión hacia el final del reinado de Domiciano, unos 25 años después de caer Jerusalén.', 'Irenaeus places the vision near the end of Domitian’s reign, some 25 years after Jerusalem fell.')],
        ask: b('¿Qué significaría entonces «el tiempo está cerca» (Apocalipsis 1:3) para quienes lo oyeron primero?', 'What then would “the time is near” (Revelation 1:3) mean for those who first heard it?'),
        src: [['ireneo', '5.30.3'], ['seiss'], ['walvoord_rev'], ['ladd_rev']],
      },
      r: {
        say: b('En su mayor parte, en el siglo I: la persecución de Nerón, la guerra contra Roma y la caída de Jerusalén. El regreso de Cristo y la creación nueva siguen por delante.', 'For the most part, in the 1st century: Nero’s persecution, the war against Rome and the fall of Jerusalem. Christ’s return and the new creation still lie ahead.'),
        why: [b('El libro empieza y termina diciendo «pronto» (Apocalipsis 1:1; Apocalipsis 22:6), y a Juan se le manda no sellarlo (Apocalipsis 22:10), al contrario que a Daniel (Daniel 12:4).', 'The book begins and ends by saying “soon” (Revelation 1:1; Revelation 22:6), and John is told not to seal it (Revelation 22:10), unlike Daniel (Daniel 12:4).'), b('Se manda medir el templo como si siguiera en pie (Apocalipsis 11:1-2).', 'The temple is to be measured as if it were still standing (Revelation 11:1-2).'), b('El sexto rey «es» en ese momento (Apocalipsis 17:10), y Nerón encaja en la cuenta.', 'The sixth king “is” at that moment (Revelation 17:10), and Nero fits the count.')],
        ask: b('Depende de que se escribiera antes del año 70, y el testimonio más antiguo, el de Ireneo, apunta a unos 25 años después.', 'It depends on the book being written before the year 70, and the oldest testimony, that of Irenaeus, points to some 25 years later.'),
        src: [['stuart'], ['terry'], ['gentry_fell'], ['chilton']],
      },
    },
  },
  {
    same: b('Lo que Jesús dijo del templo (Mateo 24:2) se cumplió en el año 70, y del día de su regreso nadie sabe la fecha (Mateo 24:36).', 'What Jesus said about the temple (Matthew 24:2) came true in the year 70, and no one knows the date of his return (Matthew 24:36).'),
    v: {
      a: {
        say: b('De ambos. La caída de Jerusalén es la primera muestra de lo que ocurrirá al final, y Jesús habla de las dos cosas juntas, como solían hacer los profetas.', 'Of both. The fall of Jerusalem is a first sample of what will happen at the end, and Jesus speaks of the two together, as the prophets often did.'),
        why: [b('Los discípulos preguntan dos cosas: cuándo caerá el templo y qué señal habrá del fin (Mateo 24:3).', 'The disciples ask two things: when the temple will fall and what sign there will be of the end (Matthew 24:3).'), b('Guerras, engaños y persecución describen todo el tiempo de la iglesia, no solo sus últimos años.', 'Wars, deception and persecution describe the whole age of the church, not only its last years.')],
        ask: b('¿Dónde termina un tema y empieza el otro? Quienes lo leen así no se ponen de acuerdo.', 'Where does one subject end and the other begin? Those who read it this way do not agree.'),
        src: [['hoekema'], ['venema'], ['riddlebarger']],
      },
      p: {
        say: b('Muchos leen hasta el versículo 35 como la caída de Jerusalén, y desde el 36 como el regreso de Cristo. En medio, el evangelio llega a todas las naciones.', 'Many read up to verse 35 as the fall of Jerusalem, and from 36 on as Christ’s return. In between, the gospel reaches all nations.'),
        why: [b('Jesús pone un plazo: «no pasará esta generación» (Mateo 24:34).', 'Jesus sets a limit: “this generation will not pass away” (Matthew 24:34).'), b('En Daniel 7:13 el Hijo del Hombre va con las nubes hacia Dios para recibir el reino, no hacia la tierra.', 'In Daniel 7:13 the Son of Man goes with the clouds toward God to receive the kingdom, not toward the earth.')],
        ask: b('La trompeta y los ángeles que reúnen a los elegidos (Mateo 24:31) se parecen mucho al regreso de 1 Tesalonicenses 4:16.', 'The trumpet and the angels gathering the elect (Matthew 24:31) look very much like the return in 1 Thessalonians 4:16.'),
        src: [['gentry_dom'], ['mathison']],
      },
      m: {
        say: b('Sobre todo del final: la gran tribulación y el regreso visible de Cristo. El año 70 fue un anticipo.', 'Mostly of the end: the great tribulation and Christ’s visible return. The year 70 was a foretaste.'),
        why: [b('Habrá una tribulación como no la ha habido ni la habrá (Mateo 24:21; Daniel 12:1).', 'There will be a tribulation such as has never been nor ever will be (Matthew 24:21; Daniel 12:1).'), b('Cristo viene «inmediatamente después» de ella (Mateo 24:29-30), y todas las tribus lo ven.', 'Christ comes “immediately after” it (Matthew 24:29-30), and all the tribes see him.'), b('Lucas 21:20-24 describe el año 70 con ejércitos alrededor de la ciudad; Mateo habla además de la abominación en el lugar santo (Mateo 24:15).', 'Luke 21:20-24 describes the year 70, with armies around the city; Matthew speaks besides of the abomination in the holy place (Matthew 24:15).')],
        ask: b('¿Qué significa «esta generación» (Mateo 24:34), si a los discípulos se les dice «cuando vean» estas cosas?', 'What does “this generation” mean (Matthew 24:34), if the disciples are told “when you see” these things?'),
        src: [['ireneo', '5.25'], ['ladd_hope'], ['pentecost']],
      },
      r: {
        say: b('Hasta el versículo 35, del año 70: la venida del Hijo del Hombre es su juicio sobre Jerusalén. Muchos dejan para el futuro lo que sigue.', 'Up to verse 35, of the year 70: the coming of the Son of Man is his judgment on Jerusalem. Many leave what follows for the future.'),
        why: [b('«Esta generación» significa la de entonces, como en Mateo 23:36.', '“This generation” means the one living then, as in Matthew 23:36.'), b('Los profetas usaban el sol oscurecido y las estrellas que caen para hablar de la ruina de naciones (Isaías 13:10; Isaías 34:4; Ezequiel 32:7).', 'The prophets used a darkened sun and falling stars to speak of the ruin of nations (Isaiah 13:10; Isaiah 34:4; Ezekiel 32:7).'), b('Eusebio cuenta que los cristianos huyeron de Jerusalén a Pella y ve cumplida ahí la abominación de Daniel.', 'Eusebius tells that the Christians fled from Jerusalem to Pella and sees Daniel’s abomination fulfilled there.')],
        ask: b('¿Fue aquello visible para todos como el relámpago (Mateo 24:27), con todas las tribus de la tierra lamentándose (Mateo 24:30)?', 'Was that visible to all like lightning (Matthew 24:27), with all the tribes of the earth mourning (Matthew 24:30)?'),
        src: [['josefo', '6'], ['eusebio', '3.5-7'], ['russell'], ['wright'], ['sproul']],
      },
    },
  },
  {
    same: b('Las «semanas» se cuentan casi siempre como grupos de siete años y conducen al Mesías. Aparte de estas cuatro posturas, muchos estudiosos aplican el final a Antíoco IV, que profanó el templo en 167 a. C.', 'The “weeks” are nearly always counted as groups of seven years and lead to the Messiah. Apart from these four views, many scholars apply the ending to Antiochus IV, who desecrated the temple in 167 BC.'),
    v: {
      a: {
        say: b('De Cristo. Él confirma el pacto con muchos y, al morir, pone fin a los sacrificios. La semana setenta sigue sin interrupción a las anteriores.', 'Of Christ. He confirms the covenant with many and, by dying, puts an end to the sacrifices. The seventieth week follows the others without a break.'),
        why: [b('Las metas de Daniel 9:24, como expiar la iniquidad, se cumplen en la cruz (Hebreos 9:26; Hebreos 10:12-14).', 'The aims of Daniel 9:24, such as atoning for iniquity, are fulfilled at the cross (Hebrews 9:26; Hebrews 10:12-14).'), b('El texto no menciona ninguna pausa entre la semana 69 y la 70.', 'The text mentions no pause between week 69 and week 70.')],
        ask: b('Si Cristo murió a mitad de la semana, ¿qué marcó su final tres años y medio después? El texto no lo dice.', 'If Christ died in the middle of the week, what marked its end three and a half years later? The text does not say.'),
        src: [['jfb', 'Dn 9:27'], ['allis'], ['young'], ['riddlebarger']],
      },
      p: {
        say: b('De Cristo, igual que en la postura amilenial. Con su obra llega la justicia que se irá extendiendo, y la ruina de Jerusalén es la consecuencia de haberlo rechazado.', 'Of Christ, as in the amillennial view. With his work comes the righteousness that will go on spreading, and the ruin of Jerusalem is the consequence of rejecting him.'),
        why: [b('Traer «la justicia de los siglos» (Daniel 9:24) describe lo que Cristo ya inauguró.', 'Bringing in “everlasting righteousness” (Daniel 9:24) describes what Christ has already inaugurated.'), b('El «pacto con muchos» recuerda las palabras de la última cena (Mateo 26:28).', 'The “covenant with many” recalls the words of the last supper (Matthew 26:28).')],
        ask: b('La destrucción de la ciudad (Daniel 9:26) ocurrió unos 40 años después: queda fuera de los 490 años.', 'The destruction of the city (Daniel 9:26) happened some 40 years later: it falls outside the 490 years.'),
        src: [['gentry_dom'], ['mathison']],
      },
      m: {
        say: b('Del Anticristo, según la rama dispensacional y varios autores antiguos. Las 69 semanas llegan hasta Cristo, y la última son siete años que todavía faltan. Entre los premileniales históricos hay más variedad.', 'Of the Antichrist, according to the dispensational branch and several early authors. The 69 weeks reach to Christ, and the last is seven years still to come. Historic premillennialists vary more.'),
        why: [b('Daniel 9:26 pone la muerte del Mesías y la ruina de la ciudad después de la semana 69 y antes de hablar de la 70.', 'Daniel 9:26 places the Messiah’s death and the ruin of the city after week 69 and before speaking of week 70.'), b('Jesús habla de la abominación como algo futuro (Mateo 24:15), y media semana equivale a los 42 meses de Apocalipsis 13:5.', 'Jesus speaks of the abomination as something future (Matthew 24:15), and half a week equals the 42 months of Revelation 13:5.'), b('Hipólito ya reservaba la última semana para el fin del mundo.', 'Hippolytus already kept the last week for the end of the world.')],
        ask: b('¿Dónde anuncia el texto una pausa que ya dura casi dos mil años?', 'Where does the text announce a pause that has already lasted nearly two thousand years?'),
        src: [['ireneo', '5.25'], ['hipolito', '43'], ['anderson'], ['walvoord_dan']],
      },
      r: {
        say: b('De Cristo y de la caída de Jerusalén. Todo queda cumplido en el siglo I.', 'Of Christ and the fall of Jerusalem. All of it is fulfilled in the 1st century.'),
        why: [b('Daniel 9:26 anuncia que un pueblo destruirá la ciudad y el santuario, como hizo Roma en el año 70.', 'Daniel 9:26 announces that a people will destroy the city and the sanctuary, as Rome did in the year 70.'), b('Jesús une la abominación de Daniel con su propia generación (Mateo 24:15; Mateo 24:34).', 'Jesus ties Daniel’s abomination to his own generation (Matthew 24:15; Matthew 24:34).')],
        ask: b('Como a la postura anterior: ¿cómo entra el año 70 en una cuenta que termina hacia el 34?', 'As with the previous view: how does the year 70 fit a count that ends around 34?'),
        src: [['eusebio', '3.5'], ['gentry_dom']],
      },
    },
  },
  {
    same: b('La piedra es el reino de Dios, que ningún hombre levanta y que no tendrá fin. Lo habitual es ver en la estatua a Babilonia, Persia, Grecia y Roma, aunque algunos terminan en Grecia.', 'The stone is the kingdom of God, which no man sets up and which will have no end. The statue is usually read as Babylon, Persia, Greece and Rome, though some end with Greece.'),
    v: {
      a: {
        say: b('Llegó con Jesús, en tiempos de Roma. Hoy es un reino que no se ve como los de este mundo, y se verá del todo cuando él vuelva.', 'It came with Jesus, in Roman times. Today it is a kingdom not seen like those of this world, and it will be fully seen when he returns.'),
        why: [b('Jesús anuncia que el reino se ha acercado (Marcos 1:15) y que no viene con señales visibles (Lucas 17:20-21).', 'Jesus announces that the kingdom has come near (Mark 1:15) and that it does not come with visible signs (Luke 17:20-21).'), b('Los creyentes ya han sido trasladados a su reino (Colosenses 1:13).', 'Believers have already been brought into his kingdom (Colossians 1:13).')],
        ask: b('La piedra pulveriza de golpe la estatua entera (Daniel 2:34-35), y los reinos del mundo siguen ahí.', 'The stone shatters the whole statue at one blow (Daniel 2:34-35), and the kingdoms of the world are still here.'),
        src: [['young'], ['hoekema']],
      },
      p: {
        say: b('Llegó con Jesús y va creciendo en la historia hasta llenar la tierra.', 'It came with Jesus and goes on growing in history until it fills the earth.'),
        why: [b('La piedra se convierte en un gran monte que llena toda la tierra (Daniel 2:35).', 'The stone becomes a great mountain that fills the whole earth (Daniel 2:35).'), b('Lo dilatado de su imperio no tendrá límite (Isaías 9:7), y el reino crece poco a poco (Mateo 13:31-33).', 'The increase of his rule will have no end (Isaiah 9:7), and the kingdom grows little by little (Matthew 13:31-33).')],
        ask: b('En el sueño primero hay un golpe repentino y después el crecimiento. ¿Cuál fue ese golpe?', 'In the dream there is first a sudden blow and then the growth. What was that blow?'),
        src: [['boettner'], ['gentry_dom'], ['mathison']],
      },
      m: {
        say: b('Llegará cuando Cristo vuelva y acabe con los reinos humanos. Los pies y sus dedos serían una última etapa, todavía futura, del cuarto reino.', 'It will arrive when Christ returns and ends human kingdoms. The feet and toes would be a last stage, still future, of the fourth kingdom.'),
        why: [b('La piedra golpea los pies, no las piernas (Daniel 2:34), y los dedos recuerdan a los diez reyes de Daniel 7:24 y Apocalipsis 17:12.', 'The stone strikes the feet, not the legs (Daniel 2:34), and the toes recall the ten kings of Daniel 7:24 and Revelation 17:12.'), b('La iglesia no derribó al Imperio romano cuando nació.', 'The church did not bring down the Roman Empire when it was born.'), b('Ireneo ya une los diez dedos con diez reyes del final.', 'Irenaeus already links the ten toes with ten kings of the end.')],
        ask: b('Supone un gran salto de tiempo entre las piernas y los pies que el sueño no menciona.', 'It assumes a great gap in time between the legs and the feet that the dream does not mention.'),
        src: [['ireneo', '5.26'], ['jfb', 'Dn 2:44'], ['walvoord_dan']],
      },
      r: {
        say: b('Quedó establecido en el siglo I, y la caída de Jerusalén mostró que el reino había pasado a un pueblo nuevo.', 'It was established in the 1st century, and the fall of Jerusalem showed that the kingdom had passed to a new people.'),
        why: [b('Jesús se aplica la imagen de la piedra que deshace a quien le cae encima (Mateo 21:42-44).', 'Jesus applies to himself the image of the stone that crushes whomever it falls on (Matthew 21:42-44).'), b('Anunció que algunos de los presentes verían venir el reino (Mateo 16:28).', 'He announced that some of those present would see the kingdom come (Matthew 16:28).')],
        ask: b('La estatua representa imperios. En el año 70 cayó Jerusalén, no Roma.', 'The statue stands for empires. In the year 70 it was Jerusalem that fell, not Rome.'),
        src: [['russell'], ['terry']],
      },
    },
  },
  {
    same: b('Cristo volverá, los que murieron en él resucitarán y estaremos siempre con el Señor. Pablo lo escribe para consolar.', 'Christ will return, those who died in him will rise and we will be with the Lord forever. Paul writes it to comfort.'),
    v: {
      a: {
        say: b('En su único regreso, al final de la historia. Ese mismo día resucitan todos y llega el juicio.', 'At his one return, at the end of history. That same day all are raised and judgment comes.'),
        why: [b('Salir a «recibir» al Señor es lo que se hacía con un visitante importante para acompañarlo en su llegada (Hechos 28:15; Mateo 25:6).', 'Going out to “meet” the Lord is what was done with an important visitor, to escort him in (Acts 28:15; Matthew 25:6).'), b('Ocurre con la última trompeta (1 Corintios 15:52), y Pablo sigue hablando del mismo día en 1 Tesalonicenses 5:1-4.', 'It happens at the last trumpet (1 Corinthians 15:52), and Paul goes on to speak of the same day in 1 Thessalonians 5:1-4.')],
        ask: b('¿Cómo esperarlo en cualquier momento si antes deben ocurrir ciertas señales (2 Tesalonicenses 2:3)?', 'How can he be expected at any moment if certain signs must come first (2 Thessalonians 2:3)?'),
        src: [['agustin', '20.20'], ['vos'], ['hoekema']],
      },
      p: {
        say: b('También en un único regreso, que llega después del largo tiempo de bendición del evangelio.', 'Also at one single return, which comes after the long time of gospel blessing.'),
        why: [b('Cristo permanece en el cielo hasta la restauración de todas las cosas (Hechos 3:21).', 'Christ remains in heaven until the restoration of all things (Acts 3:21).'), b('Con su venida llega el fin, cuando sus enemigos ya están vencidos (1 Corintios 15:23-26).', 'With his coming comes the end, when his enemies are already defeated (1 Corinthians 15:23-26).')],
        ask: b('Pablo escribe «nosotros, los que vivimos» y pide velar. ¿Esperaba que antes pasara una larga época?', 'Paul writes “we who are alive” and calls to keep watch. Did he expect a long age to pass first?'),
        src: [['hodge'], ['boettner'], ['mathison']],
      },
      m: {
        say: b('Aquí se dividen. Los históricos lo ponen después de la tribulación: los creyentes reciben a Cristo y bajan con él a reinar. Los dispensacionales, antes: la iglesia es llevada al cielo y Cristo vuelve a la tierra unos siete años más tarde.', 'Here they divide. Historic premillennialists place it after the tribulation: believers meet Christ and come down with him to reign. Dispensationalists, before it: the church is taken to heaven and Christ returns to earth some seven years later.'),
        why: [b('Antes: Dios no nos ha destinado para ira (1 Tesalonicenses 5:9) y promete guardar de la hora de la prueba (Apocalipsis 3:10).', 'Before: God has not destined us for wrath (1 Thessalonians 5:9) and promises to keep from the hour of trial (Revelation 3:10).'), b('Después: los elegidos son reunidos tras la tribulación, al son de trompeta (Mateo 24:29-31).', 'After: the elect are gathered following the tribulation, at the sound of a trumpet (Matthew 24:29-31).')],
        ask: b('¿Dice algún pasaje con claridad que el regreso tenga dos etapas? Ladd, también premilenial, responde que no.', 'Does any passage clearly say that the return has two stages? Ladd, himself premillennial, answers no.'),
        src: [['ladd_hope'], ['pentecost'], ['walvoord_mk']],
      },
      r: {
        say: b('En el futuro, en el regreso final de Cristo. El preterismo parcial no aplica este pasaje al año 70; el completo sí.', 'In the future, at Christ’s final return. Partial preterism does not apply this passage to the year 70; full preterism does.'),
        why: [b('Habla de la resurrección de los muertos, y no menciona a Jerusalén ni su templo.', 'It speaks of the resurrection of the dead, and does not mention Jerusalem or its temple.'), b('El completo se apoya en que Pablo parece incluirse entre los que estarán vivos (1 Tesalonicenses 4:15).', 'Full preterism leans on the fact that Paul seems to include himself among those alive then (1 Thessalonians 4:15).')],
        ask: b('Si la trompeta y las nubes de Mateo 24:30-31 hablan del año 70, ¿por qué las de aquí no?', 'If the trumpet and clouds of Matthew 24:30-31 speak of the year 70, why not those here?'),
        src: [['sproul'], ['russell']],
      },
    },
  },
  {
    same: b('Alguien se opone a Dios y engaña a muchos, algo lo detiene por un tiempo y Cristo lo vence. Agustín confesaba no saber qué era lo que lo detenía.', 'Someone opposes God and deceives many, something holds him back for a time, and Christ defeats him. Augustine confessed he did not know what was holding him back.'),
    v: {
      a: {
        say: b('Un último enemigo que aparecerá poco antes de que vuelva Cristo. Su espíritu ya actúa hoy. El templo sería la iglesia o una imagen de quien ocupa el lugar de Dios.', 'A last enemy who will appear shortly before Christ returns. His spirit is already at work today. The temple would be the church, or an image of one who takes God’s place.'),
        why: [b('El misterio de la maldad ya está en acción, pero al personaje lo destruye la venida de Cristo (2 Tesalonicenses 2:7-8).', 'The mystery of lawlessness is already at work, but the person is destroyed by Christ’s coming (2 Thessalonians 2:7-8).'), b('Pablo suele llamar «templo de Dios» a la iglesia (1 Corintios 3:16; 2 Corintios 6:16).', 'Paul usually calls the church “God’s temple” (1 Corinthians 3:16; 2 Corinthians 6:16).')],
        ask: b('Cuando Pablo escribió, el templo de Jerusalén seguía en pie. ¿No pensarían en él sus lectores?', 'When Paul wrote, the temple in Jerusalem was still standing. Would his readers not think of it?'),
        src: [['agustin', '20.19'], ['vos'], ['hoekema'], ['riddle_sin']],
      },
      p: {
        say: b('Para algunos, los emperadores romanos; para otros, un poder dentro de la propia iglesia. Pocos lo dejan para el final.', 'For some, the Roman emperors; for others, a power within the church itself. Few leave it for the end.'),
        why: [b('Los tesalonicenses ya sabían qué lo detenía (2 Tesalonicenses 2:6): era algo de su tiempo.', 'The Thessalonians already knew what was holding him back (2 Thessalonians 2:6): it was something of their own time.'), b('Los emperadores se hacían llamar dioses, como dice 2 Tesalonicenses 2:4.', 'The emperors called themselves gods, as 2 Thessalonians 2:4 says.')],
        ask: b('¿Qué emperador fue destruido por la venida de Cristo (2 Tesalonicenses 2:8)?', 'Which emperor was destroyed by the coming of Christ (2 Thessalonians 2:8)?'),
        src: [['warfield', 'The Prophecies of St. Paul'], ['gentry_dom'], ['mathison']],
      },
      m: {
        say: b('El Anticristo: un gobernante del final que exigirá ser adorado. Muchos esperan que lo haga en un templo reconstruido en Jerusalén.', 'The Antichrist: a ruler of the end who will demand worship. Many expect him to do so in a rebuilt temple in Jerusalem.'),
        why: [b('Coincide con el rey que se engrandece sobre todo dios (Daniel 11:36) y con la bestia de Apocalipsis 13:5-8.', 'He matches the king who exalts himself above every god (Daniel 11:36) and the beast of Revelation 13:5-8.'), b('Lo destruye Cristo en persona (2 Tesalonicenses 2:8; Apocalipsis 19:20).', 'Christ destroys him in person (2 Thessalonians 2:8; Revelation 19:20).'), b('Ireneo ya lo leía así en el siglo II.', 'Irenaeus already read it this way in the 2nd century.')],
        ask: b('El pasaje no dice que el templo vaya a reconstruirse. ¿Hace falta suponerlo?', 'The passage does not say the temple will be rebuilt. Must we assume it?'),
        src: [['ireneo', '5.25'], ['jfb', '2 Ts 2:3-4'], ['pentecost']],
      },
      r: {
        say: b('Alguien del siglo I: Nerón para muchos, o un jefe de la revuelta en Jerusalén para otros.', 'Someone of the 1st century: Nero for many, or a leader of the revolt in Jerusalem for others.'),
        why: [b('El templo del que habla Pablo existía entonces (2 Tesalonicenses 2:4).', 'The temple Paul speaks of existed then (2 Thessalonians 2:4).'), b('«Ya está en acción» (2 Tesalonicenses 2:7). Agustín cuenta que algunos veían ahí una alusión a Nerón.', '“Already at work” (2 Thessalonians 2:7). Augustine reports that some saw an allusion to Nero there.')],
        ask: b('Nerón no se sentó en el templo de Jerusalén y murió en el 68, antes de que cayera la ciudad.', 'Nero never sat in the temple of Jerusalem and died in 68, before the city fell.'),
        src: [['agustin', '20.19'], ['russell'], ['warfield', 'The Prophecies of St. Paul'], ['sproul']],
      },
    },
  },
  {
    same: b('Dios no ha rechazado a su pueblo (Romanos 11:1), y nadie se salva sin Cristo. Pablo escribe para que los cristianos de otras naciones no se crean superiores (Romanos 11:18).', 'God has not rejected his people (Romans 11:1), and no one is saved apart from Christ. Paul writes so that Christians from other nations do not think themselves superior (Romans 11:18).'),
    v: {
      a: {
        say: b('Para unos, todos los judíos que van creyendo a lo largo de la historia; para otros, el conjunto del pueblo de Dios, judío y no judío. También hay amileniales que esperan una gran conversión de judíos al final.', 'For some, all the Jews who come to faith throughout history; for others, the whole people of God, Jewish and not. There are also amillennialists who expect a great conversion of Jews at the end.'),
        why: [b('Pablo dice «así», de esta manera, no «entonces» (Romanos 11:26).', 'Paul says “in this way”, not “then” (Romans 11:26).'), b('Antes explicó que no todos los que descienden de Israel son Israel (Romanos 9:6), y habla de un resto «en este tiempo» (Romanos 11:5).', 'Earlier he explained that not all who descend from Israel are Israel (Romans 9:6), and he speaks of a remnant “at the present time” (Romans 11:5).')],
        ask: b('En Romanos 11:25 «Israel» es el pueblo judío. ¿Por qué cambiaría de sentido una línea después?', 'In Romans 11:25 “Israel” is the Jewish people. Why would it change meaning one line later?'),
        src: [['agustin', '20.29'], ['vos'], ['hoekema'], ['riddlebarger']],
      },
      p: {
        say: b('El pueblo judío como conjunto, que un día creerá en Cristo dentro de la historia. Eso traerá una bendición aún mayor al mundo.', 'The Jewish people as a whole, who will one day believe in Christ within history. That will bring even greater blessing to the world.'),
        why: [b('Si su tropiezo fue riqueza para el mundo, su plenitud lo será mucho más (Romanos 11:12; Romanos 11:15).', 'If their stumbling meant riches for the world, their fullness will mean much more (Romans 11:12; Romans 11:15).'), b('«Todo Israel» se opone al «resto» de Romanos 11:5: tiene que ser mucho más que unos pocos.', '“All Israel” stands against the “remnant” of Romans 11:5: it must be far more than a few.')],
        ask: b('¿Dice Pablo que después de eso quede todavía una larga época antes del regreso de Cristo?', 'Does Paul say that a long age still remains after that, before Christ’s return?'),
        src: [['edwards'], ['jfb', 'Ro 11:26'], ['hodge'], ['murray']],
      },
      m: {
        say: b('El pueblo judío, que se volverá a Cristo en torno a su regreso. Para los dispensacionales recibirá además la tierra y el reino prometidos.', 'The Jewish people, who will turn to Christ around the time of his return. For dispensationalists they will also receive the promised land and kingdom.'),
        why: [b('El Libertador que viene de Sion (Romanos 11:26) sería Cristo cuando vuelva, y Zacarías 12:10 describe a Israel mirándolo.', 'The Deliverer who comes from Zion (Romans 11:26) would be Christ at his return, and Zechariah 12:10 describes Israel looking on him.'), b('Los dones y el llamado de Dios no se retiran (Romanos 11:29).', 'God’s gifts and calling are not withdrawn (Romans 11:29).')],
        ask: b('Pablo no menciona aquí ni la tierra ni un reino en Jerusalén.', 'Paul mentions neither the land nor a kingdom in Jerusalem here.'),
        src: [['ladd_hope'], ['pentecost'], ['walvoord_mk']],
      },
      r: {
        say: b('No hay una respuesta común. Algunos lo ven cumpliéndose desde el siglo I, con los judíos y los de otras naciones que entran en el pueblo del Mesías. Otros esperan una conversión futura, como los postmileniales.', 'There is no common answer. Some see it being fulfilled since the 1st century, as Jews and people of other nations enter the Messiah’s people. Others expect a future conversion, like postmillennialists.'),
        why: [b('Pablo habla de «ahora»: ahora ellos también alcanzan misericordia (Romanos 11:31).', 'Paul speaks of “now”: now they too receive mercy (Romans 11:31).'), b('Isaías 59:20, que Pablo cita, puede referirse a la primera venida de Cristo.', 'Isaiah 59:20, which Paul quotes, can refer to Christ’s first coming.')],
        ask: b('Si el año 70 fue un juicio sobre Jerusalén, ¿en qué sentido fue salvo «todo Israel»?', 'If the year 70 was a judgment on Jerusalem, in what sense was “all Israel” saved?'),
        src: [['wright_cov'], ['mathison']],
      },
    },
  },
  {
    same: b('Dios conoce a los suyos y los guarda en medio de la prueba.', 'God knows his own and keeps them through trial.'),
    v: {
      a: {
        say: b('Todo el pueblo de Dios, contado como un ejército. Es la misma multitud de Apocalipsis 7:9 vista de otra manera.', 'The whole people of God, counted like an army. It is the same multitude as in Revelation 7:9 seen in another way.'),
        why: [b('Juan oye el número y ve la multitud (Apocalipsis 7:4; Apocalipsis 7:9), igual que antes oyó «León» y vio un Cordero (Apocalipsis 5:5-6).', 'John hears the number and sees the multitude (Revelation 7:4; Revelation 7:9), just as before he heard “Lion” and saw a Lamb (Revelation 5:5-6).'), b('Doce por doce por mil habla de un pueblo completo, y la lista de tribus no es la habitual: falta Dan y están José y Manasés.', 'Twelve times twelve times a thousand speaks of a complete people, and the list of tribes is not the usual one: Dan is missing, and both Joseph and Manasseh are there.')],
        ask: b('¿Por qué nombrar tribu por tribu, y luego hablar de otra gente «de todas las naciones»?', 'Why name tribe by tribe, and then speak of other people “from every nation”?'),
        src: [['jfb', 'Ap 7:4'], ['hendriksen'], ['bauckham'], ['beale']],
      },
      p: {
        say: b('El pueblo de Dios en símbolo o, para otros, los primeros creyentes judíos, a los que sigue la cosecha de todas las naciones.', 'The people of God in symbol or, for others, the first Jewish believers, followed by the harvest from all nations.'),
        why: [b('Se les llama primicias (Apocalipsis 14:4): la primera parte de una cosecha mayor.', 'They are called firstfruits (Revelation 14:4): the first part of a greater harvest.'), b('La multitud que nadie puede contar (Apocalipsis 7:9) anticipa el alcance del evangelio.', 'The multitude no one can count (Revelation 7:9) anticipates the reach of the gospel.')],
        ask: b('La multitud viene de la gran tribulación (Apocalipsis 7:14), no de un tiempo de paz.', 'The multitude comes out of the great tribulation (Revelation 7:14), not out of a time of peace.'),
        src: [['chilton'], ['gentry_dom']],
      },
      m: {
        say: b('Para los dispensacionales, judíos que creerán durante la tribulación. Los históricos, como Ladd, suelen ver a la iglesia, el Israel espiritual.', 'For dispensationalists, Jews who will believe during the tribulation. Historic premillennialists, such as Ladd, tend to see the church, the spiritual Israel.'),
        why: [b('El texto dice «de todas las tribus de los hijos de Israel» y las nombra (Apocalipsis 7:4-8).', 'The text says “from every tribe of the sons of Israel” and names them (Revelation 7:4-8).'), b('Se distinguen de la multitud de todas las naciones (Apocalipsis 7:9), y Pablo espera la salvación de Israel (Romanos 11:26).', 'They are distinct from the multitude from every nation (Revelation 7:9), and Paul expects Israel’s salvation (Romans 11:26).')],
        ask: b('Si la lista es literal, ¿por qué falta Dan? Además, hace siglos que casi nadie sabe de qué tribu es.', 'If the list is literal, why is Dan missing? Besides, for centuries almost no one has known their tribe.'),
        src: [['seiss'], ['walvoord_rev'], ['ladd_rev']],
      },
      r: {
        say: b('Los cristianos judíos de Judea, guardados antes de la destrucción del año 70.', 'The Jewish Christians of Judea, kept safe before the destruction of the year 70.'),
        why: [b('En Ezequiel 9:4 la marca en la frente se pone justo antes de que caiga Jerusalén.', 'In Ezekiel 9:4 the mark on the forehead is given just before Jerusalem falls.'), b('Eusebio cuenta que la iglesia de Jerusalén salió a tiempo hacia Pella. Matthew Henry menciona esta lectura entre las de su época.', 'Eusebius tells that the church of Jerusalem left in time for Pella. Matthew Henry mentions this reading among those of his day.')],
        ask: b('El pasaje habla de toda la tierra (Apocalipsis 7:1-3) y no menciona a Judea.', 'The passage speaks of the whole earth (Revelation 7:1-3) and does not mention Judea.'),
        src: [['eusebio', '3.5'], ['mhenry', 'Ap 7:4'], ['stuart'], ['chilton']],
      },
    },
  },
  {
    same: b('Actúan como Moisés y Elías, dan testimonio hasta la muerte y Dios les devuelve la vida.', 'They act like Moses and Elijah, bear witness unto death, and God gives them back their life.'),
    v: {
      a: {
        say: b('La iglesia que da testimonio durante toda su historia, perseguida y al final levantada por Dios.', 'The church bearing witness throughout its history, persecuted and in the end raised up by God.'),
        why: [b('Se les llama candeleros (Apocalipsis 11:4), y en Apocalipsis 1:20 los candeleros son iglesias.', 'They are called lampstands (Revelation 11:4), and in Revelation 1:20 the lampstands are churches.'), b('Son dos porque un testimonio válido pide dos testigos (Deuteronomio 19:15).', 'They are two because valid testimony requires two witnesses (Deuteronomy 19:15).'), b('La bestia les hace guerra igual que a los santos (Apocalipsis 11:7; Apocalipsis 13:7).', 'The beast makes war on them just as on the saints (Revelation 11:7; Revelation 13:7).')],
        ask: b('Se les describe como dos profetas, con su ropa, su muerte y sus cuerpos en la calle.', 'They are described as two prophets, with their clothing, their death and their bodies in the street.'),
        src: [['hendriksen'], ['bauckham'], ['beale']],
      },
      p: {
        say: b('El testimonio de la ley y los profetas, o el de la iglesia. Vencido por un momento, termina en que el reino es de Cristo.', 'The testimony of the law and the prophets, or that of the church. Defeated for a moment, it ends with the kingdom being Christ’s.'),
        why: [b('Justo después se anuncia que el reino del mundo ha pasado a ser del Señor (Apocalipsis 11:15).', 'Right afterwards it is announced that the kingdom of the world has become the Lord’s (Revelation 11:15).'), b('Al ver lo ocurrido, los demás dan gloria a Dios (Apocalipsis 11:13).', 'On seeing what happened, the rest give glory to God (Revelation 11:13).')],
        ask: b('Ese final llega después de una derrota pública. ¿Encaja con un avance continuo?', 'That ending comes after a public defeat. Does it fit a steady advance?'),
        src: [['chilton'], ['gentry_dom']],
      },
      m: {
        say: b('Dos personas que predicarán en Jerusalén al final. Muchos piensan en Elías, con Moisés o con Enoc.', 'Two people who will preach in Jerusalem at the end. Many think of Elijah, with Moses or with Enoch.'),
        why: [b('Malaquías 4:5 anuncia a Elías antes del gran día, y las señales de Apocalipsis 11:6 son las de Elías y Moisés.', 'Malachi 4:5 announces Elijah before the great day, and the signs of Revelation 11:6 are those of Elijah and Moses.'), b('Su tiempo se cuenta en días, 1.260 (Apocalipsis 11:3). Hipólito ya esperaba a Enoc y Elías.', 'Their time is counted in days, 1,260 (Revelation 11:3). Hippolytus already expected Enoch and Elijah.')],
        ask: b('¿Hay que tomar también al pie de la letra el fuego que sale de su boca (Apocalipsis 11:5)?', 'Must the fire from their mouths (Revelation 11:5) be taken literally too?'),
        src: [['hipolito', '43-47'], ['seiss'], ['walvoord_rev']],
      },
      r: {
        say: b('El testimonio cristiano en Jerusalén antes de que cayera la ciudad.', 'The Christian witness in Jerusalem before the city fell.'),
        why: [b('Ocurre donde «su Señor fue crucificado» (Apocalipsis 11:8), y el templo sigue en pie (Apocalipsis 11:1).', 'It happens where “their Lord was crucified” (Revelation 11:8), and the temple is still standing (Revelation 11:1).'), b('Los 42 meses (Apocalipsis 11:2) se parecen a lo que duró la guerra hasta el año 70.', 'The 42 months (Revelation 11:2) are close to how long the war lasted until the year 70.')],
        ask: b('Ningún autor antiguo que cuente aquella guerra habla de dos testigos así.', 'No ancient author who tells of that war mentions two such witnesses.'),
        src: [['stuart'], ['russell'], ['terry']],
      },
    },
  },
  {
    same: b('La bestia reúne las cuatro de Daniel 7 y exige la adoración que solo es de Dios. Los primeros lectores vivían bajo Roma y sus emperadores.', 'The beast combines the four of Daniel 7 and demands the worship that belongs to God alone. The first readers lived under Rome and its emperors.'),
    v: {
      a: {
        say: b('Todo poder que se pone en el lugar de Dios y persigue a su pueblo. Fue Roma, han sido otros después, y puede tener una última forma al final.', 'Every power that takes God’s place and persecutes his people. It was Rome, it has been others since, and it may take a last form at the end.'),
        why: [b('Junta en una sola las bestias de Daniel 7:3-7, que eran imperios distintos.', 'It joins in one the beasts of Daniel 7:3-7, which were different empires.'), b('Seiscientos sesenta y seis es «número de hombre» (Apocalipsis 13:18): se queda siempre corto del siete, el número de lo completo.', 'Six hundred sixty-six is “the number of a man” (Revelation 13:18): it always falls short of seven, the number of completeness.')],
        ask: b('Juan pide calcular el número (Apocalipsis 13:18). ¿No apunta eso a un nombre concreto?', 'John asks for the number to be calculated (Revelation 13:18). Does that not point to a specific name?'),
        src: [['hendriksen'], ['hoekema'], ['beale']],
      },
      p: {
        say: b('Muchos de los actuales ven a Roma y a Nerón, como los preteristas. Los más antiguos veían un poder religioso corrompido dentro de la cristiandad.', 'Many today see Rome and Nero, as preterists do. Earlier ones saw a corrupted religious power within Christendom.'),
        why: [b('La bestia es vencida (Apocalipsis 19:20) y eso abre un tiempo de libertad para el evangelio.', 'The beast is defeated (Revelation 19:20) and that opens a time of freedom for the gospel.')],
        ask: b('Las identificaciones han cambiado mucho de una época a otra.', 'The identifications have changed a great deal from one age to another.'),
        src: [['edwards'], ['chilton'], ['gentry_dom']],
      },
      m: {
        say: b('El Anticristo: un gobernante mundial del final, al que Cristo derrotará en su regreso.', 'The Antichrist: a world ruler of the end, whom Christ will defeat at his return.'),
        why: [b('Se le da autoridad sobre toda tribu, pueblo y nación (Apocalipsis 13:7), algo que nadie ha tenido.', 'He is given authority over every tribe, people and nation (Revelation 13:7), something no one has ever had.'), b('Es capturado cuando aparece Cristo (Apocalipsis 19:20; 2 Tesalonicenses 2:8).', 'He is captured when Christ appears (Revelation 19:20; 2 Thessalonians 2:8).'), b('Ireneo propuso varios nombres para el 666, pero aconsejó esperar a que se cumpla antes que adivinar.', 'Irenaeus proposed several names for 666, but advised waiting for its fulfillment rather than guessing.')],
        ask: b('Si es alguien tan lejano, ¿cómo podían calcular su número los primeros lectores?', 'If he is someone so far off, how could the first readers calculate his number?'),
        src: [['ireneo', '5.28-30'], ['jfb', 'Ap 13:18'], ['walvoord_rev'], ['ladd_rev']],
      },
      r: {
        say: b('El Imperio romano, y en particular Nerón.', 'The Roman Empire, and Nero in particular.'),
        why: [b('«Nerón César» escrito con letras hebreas suma 666. Algunos manuscritos antiguos dicen 616, que corresponde a la forma latina del nombre.', '“Nero Caesar” written in Hebrew letters adds up to 666. Some ancient manuscripts read 616, which matches the Latin form of the name.'), b('Las siete cabezas son siete montes y siete reyes (Apocalipsis 17:9-10), y Roma se conocía por sus siete colinas.', 'The seven heads are seven hills and seven kings (Revelation 17:9-10), and Rome was known for its seven hills.'), b('Los 42 meses (Apocalipsis 13:5) se acercan a lo que duró la persecución de Nerón.', 'The 42 months (Revelation 13:5) are close to the length of Nero’s persecution.')],
        ask: b('Hay que hacer la cuenta en hebreo, aunque los lectores hablaban griego. Ireneo, un siglo después, no menciona a Nerón.', 'The sum must be done in Hebrew, though the readers spoke Greek. Irenaeus, a century later, does not mention Nero.'),
        src: [['stuart'], ['gentry_fell'], ['bauckham']],
      },
    },
  },
  {
    same: b('Dios promete renovar la creación y vivir con su pueblo en alegría y paz.', 'God promises to renew creation and to live with his people in joy and peace.'),
    v: {
      a: {
        say: b('De la eternidad, descrita con imágenes que Israel podía entender: larga vida, casas propias, viñas.', 'Of eternity, described in images Israel could understand: long life, homes of their own, vineyards.'),
        why: [b('Apocalipsis 21:1 y 2 Pedro 3:13 usan esas mismas palabras para la creación definitiva.', 'Revelation 21:1 and 2 Peter 3:13 use those same words for the final creation.'), b('Ya no se oirá llanto (Isaías 65:19), como en Apocalipsis 21:4.', 'Weeping will no longer be heard (Isaiah 65:19), as in Revelation 21:4.')],
        ask: b('Isaías 65:20 habla todavía de quien muere a los cien años y de pecadores.', 'Isaiah 65:20 still speaks of someone dying at a hundred and of sinners.'),
        src: [['agustin', '20.21'], ['hoekema'], ['venema']],
      },
      p: {
        say: b('Del tiempo del evangelio en su mayor plenitud, antes de que Cristo vuelva.', 'Of the gospel age at its fullest, before Christ returns.'),
        why: [b('Todavía hay muerte (Isaías 65:20), así que no puede ser la eternidad.', 'There is still death (Isaiah 65:20), so it cannot be eternity.'), b('Quien está en Cristo ya es creación nueva (2 Corintios 5:17).', 'Whoever is in Christ is already a new creation (2 Corinthians 5:17).')],
        ask: b('Pedro y Juan aplican la frase a lo que viene después del juicio (2 Pedro 3:13; Apocalipsis 21:1).', 'Peter and John apply the phrase to what comes after the judgment (2 Peter 3:13; Revelation 21:1).'),
        src: [['mhenry', 'Is 65:17'], ['boettner'], ['mathison']],
      },
      m: {
        say: b('Del reinado de mil años: una tierra muy bendecida, pero donde aún se muere.', 'Of the thousand-year reign: a greatly blessed earth, but one where people still die.'),
        why: [b('No encaja con hoy, porque nadie vive así, ni con la eternidad, porque hay muerte (Isaías 65:20).', 'It fits neither today, since no one lives like that, nor eternity, since there is death (Isaiah 65:20).'), b('El lobo y el cordero juntos (Isaías 65:25) aparecen también en el reino del Mesías (Isaías 11:6-9). Justino ya lo unía a los mil años.', 'The wolf and the lamb together (Isaiah 65:25) also appear in the Messiah’s kingdom (Isaiah 11:6-9). Justin already tied it to the thousand years.')],
        ask: b('Apocalipsis pone el cielo nuevo y la tierra nueva después de los mil años, no durante ellos.', 'Revelation places the new heaven and new earth after the thousand years, not during them.'),
        src: [['justino', '81'], ['ireneo', '5.33-35'], ['jfb', 'Is 65:20'], ['walvoord_mk']],
      },
      r: {
        say: b('Del orden nuevo que trajo el nuevo pacto, cuando el antiguo desapareció con el templo.', 'Of the new order brought by the new covenant, when the old one passed away with the temple.'),
        why: [b('El pasaje empieza con un juicio y un nombre nuevo para los siervos de Dios (Isaías 65:13-15).', 'The passage begins with a judgment and a new name for God’s servants (Isaiah 65:13-15).'), b('Isaías 51:15-16 usa «cielos y tierra» al hablar de la formación del pueblo de Dios.', 'Isaiah 51:15-16 uses “heavens and earth” when speaking of the forming of God’s people.')],
        ask: b('Muchos preteristas parciales reconocen que la promesa completa sigue siendo futura (Romanos 8:19-23).', 'Many partial preterists grant that the full promise is still future (Romans 8:19-23).'),
        src: [['russell'], ['chilton']],
      },
    },
  },
  {
    same: b('Cristo resucitó, los suyos resucitarán y la muerte será el último enemigo vencido.', 'Christ has risen, his own will rise, and death will be the last enemy defeated.'),
    v: {
      a: {
        say: b('Reina ahora. Cuando vuelva, vencerá a la muerte y entregará el reino al Padre.', 'He reigns now. When he returns, he will defeat death and hand the kingdom to the Father.'),
        why: [b('Está sentado a la derecha de Dios hasta que sus enemigos queden bajo sus pies (Salmo 110:1; Hechos 2:33-35).', 'He is seated at God’s right hand until his enemies are under his feet (Psalm 110:1; Acts 2:33-35).'), b('La muerte es vencida cuando resucitan los suyos (1 Corintios 15:54): no queda sitio para mil años más de muerte.', 'Death is defeated when his own are raised (1 Corinthians 15:54): there is no room for a thousand more years of death.')],
        ask: b('Pablo escribe «luego el fin» (1 Corintios 15:24). ¿No podría haber un intervalo, como lo hay entre la resurrección de Cristo y la nuestra?', 'Paul writes “then the end” (1 Corinthians 15:24). Could there not be an interval, as there is between Christ’s resurrection and ours?'),
        src: [['vos'], ['hoekema'], ['riddlebarger']],
      },
      p: {
        say: b('Reina ahora y va sometiendo a sus enemigos dentro de la historia. Cuando vuelva solo quedará la muerte.', 'He reigns now and goes on subduing his enemies within history. When he returns only death will remain.'),
        why: [b('Debe reinar «hasta que» los haya puesto a todos bajo sus pies (1 Corintios 15:25): la victoria es anterior a su regreso.', 'He must reign “until” he has put them all under his feet (1 Corinthians 15:25): the victory comes before his return.')],
        ask: b('Todavía no vemos que todo le esté sujeto (Hebreos 2:8).', 'We do not yet see everything subject to him (Hebrews 2:8).'),
        src: [['warfield', 'The Prophecies of St. Paul'], ['boettner'], ['mathison']],
      },
      m: {
        say: b('Entre su venida (1 Corintios 15:23) y el fin (1 Corintios 15:24) queda sitio para su reinado en la tierra.', 'Between his coming (1 Corinthians 15:23) and the end (1 Corinthians 15:24) there is room for his reign on earth.'),
        why: [b('Pablo cuenta etapas: Cristo, luego los suyos, luego el fin. Entre las dos primeras ya han pasado siglos.', 'Paul counts stages: Christ, then his own, then the end. Between the first two, centuries have already passed.'), b('Apocalipsis 20:4-5 habla también de dos momentos de resurrección.', 'Revelation 20:4-5 also speaks of two moments of resurrection.')],
        ask: b('Pablo no menciona ese reinado, y dice que la muerte es vencida cuando los creyentes resucitan (1 Corintios 15:54).', 'Paul does not mention that reign, and he says death is defeated when believers rise (1 Corinthians 15:54).'),
        src: [['ladd_rev'], ['pentecost'], ['walvoord_mk']],
      },
      r: {
        say: b('Reina desde el siglo I, y la resurrección sigue por delante. Solo el preterismo completo la da por ocurrida.', 'He has reigned since the 1st century, and the resurrection still lies ahead. Only full preterism considers it past.'),
        why: [b('Cristo es la primicia (1 Corintios 15:20): la cosecha será como él, con cuerpo.', 'Christ is the firstfruits (1 Corinthians 15:20): the harvest will be like him, with a body.'), b('Pablo corrige a quienes decían que la resurrección ya había pasado (2 Timoteo 2:17-18).', 'Paul corrects those who said the resurrection had already taken place (2 Timothy 2:17-18).')],
        ask: b('¿Por qué leer aquí la venida de Cristo como futura, y en Mateo 24:30 como pasada?', 'Why read Christ’s coming as future here, and as past in Matthew 24:30?'),
        src: [['sproul'], ['gentry_dom']],
      },
    },
  },
]
export const PASSAGES: Passage[] = PLACES.map((p, i) => ({ ...p, ...BODY[i]! }))
