// El Antiguo Testamento en Apocalipsis. Tabla propia, revisada contra el texto y contra las referencias cruzadas de OpenBible.info.
// Apocalipsis no cita nunca con un «como está escrito»: alude. Por eso cada relación lleva su grado:
// «=» casi las mismas palabras · sin signo: alusión clara · «~» eco posible, que no todos los estudiosos aceptan.
import { findBook, vid } from './refs'

/** Título de cada capítulo de Apocalipsis. */
export const CHAPTERS: [es: string, en: string][] = [
  ['La visión del Hijo del Hombre', 'The vision of the Son of Man'], ['Cartas a Éfeso, Esmirna, Pérgamo y Tiatira', 'Letters to Ephesus, Smyrna, Pergamum and Thyatira'], ['Cartas a Sardis, Filadelfia y Laodicea', 'Letters to Sardis, Philadelphia and Laodicea'],
  ['El trono en el cielo', 'The throne in heaven'], ['El libro sellado y el Cordero', 'The sealed scroll and the Lamb'], ['Los seis primeros sellos', 'The first six seals'], ['Los sellados y la gran multitud', 'The sealed and the great multitude'],
  ['El séptimo sello y cuatro trompetas', 'The seventh seal and four trumpets'], ['La quinta y la sexta trompeta', 'The fifth and sixth trumpets'], ['El ángel y el librito', 'The angel and the little scroll'], ['Los dos testigos y la séptima trompeta', 'The two witnesses and the seventh trumpet'],
  ['La mujer y el dragón', 'The woman and the dragon'], ['Las dos bestias', 'The two beasts'], ['El Cordero en Sion y la cosecha', 'The Lamb on Zion and the harvest'], ['El cántico de Moisés y del Cordero', 'The song of Moses and of the Lamb'], ['Las siete copas', 'The seven bowls'],
  ['La mujer sobre la bestia', 'The woman on the beast'], ['La caída de Babilonia', 'The fall of Babylon'], ['Las bodas del Cordero y el jinete', 'The wedding of the Lamb and the rider'], ['Los mil años y el juicio', 'The thousand years and the judgment'], ['La nueva Jerusalén', 'The new Jerusalem'], ['El río de la vida y el final', 'The river of life and the ending'],
]
const TABLE = `
1:1 | Lo que debe suceder | What must take place | Dan 2:28-29
1:4 | El que es, el que era y el que ha de venir | Who is, who was and who is to come | Ex 3:14; Isa 41:4
1:4 | Los siete espíritus | The seven spirits | ~Isa 11:2; ~Zech 4:10
1:5 | Testigo fiel y primero entre los reyes | Faithful witness, first among kings | Ps 89:27; Ps 89:37
1:6 | Un reino de sacerdotes | A kingdom of priests | =Ex 19:6
1:7 | Viene con las nubes | He comes with the clouds | =Dan 7:13
1:7 | Mirarán al que traspasaron | They will look on the one they pierced | =Zech 12:10-12
1:12 | Los candeleros | The lampstands | Zech 4:2; Ex 25:31-37
1:13 | Uno como un hijo de hombre | One like a son of man | =Dan 7:13; Dan 10:5; ~Ezek 1:26
1:14 | Cabello blanco como la lana | Hair white like wool | =Dan 7:9
1:14-15 | Ojos de fuego y pies de bronce | Eyes of fire and feet of bronze | =Dan 10:6
1:15 | Voz como de muchas aguas | A voice like many waters | =Ezek 43:2; Ezek 1:24
1:16 | La espada de su boca | The sword from his mouth | Isa 49:2; Isa 11:4
1:16 | El rostro como el sol | A face like the sun | ~Judg 5:31
1:17 | Juan cae como muerto y lo levantan | John falls as though dead and is raised up | Dan 10:8-12; Dan 8:17-18
1:17 | El primero y el último | The first and the last | =Isa 44:6; =Isa 48:12
2:7 | El árbol de la vida | The tree of life | =Gen 2:9; Gen 3:22; ~Ezek 28:13
2:8 | El primero y el último | The first and the last | =Isa 44:6
2:10 | Una prueba de diez días | A test of ten days | Dan 1:12-14
2:14 | La enseñanza de Balaam | The teaching of Balaam | Num 31:16; Num 25:1-2
2:17 | El maná escondido | The hidden manna | Ex 16:32-34; Ps 78:24
2:17 | Un nombre nuevo | A new name | Isa 62:2; Isa 65:15
2:18 | Ojos de fuego y pies de bronce | Eyes of fire and feet of bronze | Dan 10:6
2:20 | Jezabel | Jezebel | 1 Kings 16:31; 1 Kings 21:25; 2 Kings 9:22
2:23 | El que examina la mente y el corazón | He who searches mind and heart | =Jer 17:10; Ps 7:9
2:26-27 | Regirá las naciones con vara de hierro | He will rule the nations with a rod of iron | =Ps 2:8-9
2:28 | La estrella de la mañana | The morning star | ~Num 24:17
3:5 | Borrar del libro de la vida | Blotted out of the book of life | Ex 32:32-33; Ps 69:28; Dan 12:1
3:7 | La llave de David | The key of David | =Isa 22:22
3:9 | Vendrán a postrarse a tus pies | They will come and bow at your feet | =Isa 60:14; Isa 49:23; Isa 43:4
3:12 | El nombre de la ciudad y un nombre nuevo | The city’s name and a new name | Isa 62:2; Ezek 48:35
3:14 | El Amén, principio de la creación | The Amen, the beginning of creation | Isa 65:16; Prov 8:22
3:17 | «Soy rico» | “I am rich” | Hos 12:8
3:19 | Reprende a los que ama | He reproves those he loves | =Prov 3:11-12
3:20 | A la puerta y llamando | At the door and knocking | ~Song 5:2
4:1 | El cielo abierto y la voz de trompeta | Heaven opened and a voice like a trumpet | Ezek 1:1; Ex 19:16-20
4:2 | Un trono y uno sentado en él | A throne with one seated on it | Isa 6:1; Ezek 1:26; 1 Kings 22:19; Dan 7:9
4:3 | El arco iris alrededor del trono | The rainbow around the throne | Ezek 1:27-28
4:4 | Los veinticuatro ancianos | The twenty-four elders | ~1 Chron 24:4-19; ~Isa 24:23
4:5 | Relámpagos, truenos y siete lámparas | Lightning, thunder and seven lamps | Ex 19:16; Ezek 1:13; Zech 4:2
4:6 | El mar de vidrio | The sea of glass | Ezek 1:22; Ex 24:10
4:6-7 | Los cuatro seres vivientes | The four living creatures | =Ezek 1:5-10; Ezek 10:14
4:8 | Seis alas y «Santo, santo, santo» | Six wings and “Holy, holy, holy” | =Isa 6:2-3; Ezek 10:12
4:9-10 | El que vive para siempre | He who lives forever | Dan 4:34; Dan 12:7
5:1 | Un libro escrito por dentro y por fuera | A scroll written inside and out | =Ezek 2:9-10
5:1 | Un libro sellado | A sealed scroll | Isa 29:11; Dan 12:4
5:5 | El León de Judá | The Lion of Judah | Gen 49:9-10
5:5 | La raíz de David | The root of David | Isa 11:1; Isa 11:10
5:6 | El Cordero como inmolado | The Lamb as though slain | Isa 53:7; Ex 12:5-6
5:6 | Siete ojos por toda la tierra | Seven eyes over all the earth | Zech 4:10; Zech 3:9
5:8 | El incienso son las oraciones | The incense is the prayers | Ps 141:2
5:9 | Un cántico nuevo | A new song | Ps 98:1; Ps 144:9
5:9-10 | De todo pueblo, reyes y sacerdotes | From every people, kings and priests | Ex 19:6; Dan 7:14
5:11 | Millones de millones | Thousands of thousands | =Dan 7:10
6:1-8 | Los caballos de colores | The colored horses | Zech 1:8-11; Zech 6:1-8
6:6 | El pan pesado y medido | Bread weighed and measured | Lev 26:26; Ezek 4:16
6:8 | Espada, hambre, peste y fieras | Sword, famine, plague and wild beasts | =Ezek 14:21; Hos 13:14
6:10 | «¿Hasta cuándo, Señor?» | “How long, Lord?” | Ps 79:5; Ps 79:10; Zech 1:12; Deut 32:43
6:12-13 | El sol se oscurece y caen las estrellas | The sun darkens and the stars fall | =Isa 34:4; =Joel 2:31; Isa 13:10; Ezek 32:7-8
6:14 | El cielo se enrolla como un libro | The sky rolls up like a scroll | =Isa 34:4
6:15-16 | Escondidos en cuevas: «Caigan sobre nosotros» | Hiding in caves: “Fall on us” | =Hos 10:8; Isa 2:19-21
6:17 | El gran día de la ira | The great day of wrath | Joel 2:11; Nah 1:6; Mal 3:2; Zeph 1:14-15
7:1 | Los cuatro vientos | The four winds | Jer 49:36; Dan 7:2; Ezek 37:9; Zech 6:5
7:2-3 | Un sello en la frente | A seal on the forehead | =Ezek 9:4-6
7:4-8 | El censo de las tribus | The census of the tribes | ~Num 1:20-43
7:9 | Una multitud que nadie puede contar | A multitude no one can count | ~Gen 15:5; ~Lev 23:40
7:14 | La gran tribulación | The great tribulation | =Dan 12:1
7:14 | Ropas lavadas en sangre | Robes washed in blood | ~Gen 49:11; ~Isa 1:18
7:15 | Dios habita con ellos | God dwells with them | Ezek 37:27; Lev 26:11
7:16-17 | Ni hambre ni sed: los guiará a las fuentes | No hunger or thirst: he will lead them to springs | =Isa 49:10; Ps 23:1-2; Ezek 34:23
7:17 | Dios enjugará toda lágrima | God will wipe away every tear | =Isa 25:8
8:1 | Silencio delante de Dios | Silence before God | Zeph 1:7; Zech 2:13; Hab 2:20
8:3-4 | El incienso y las oraciones | The incense and the prayers | Ps 141:2; Ex 30:1-7
8:5 | Fuego del altar arrojado a la tierra | Fire from the altar thrown to the earth | Ezek 10:2; Lev 16:12
8:6 | Siete trompetas | Seven trumpets | ~Josh 6:4-5; Joel 2:1
8:7 | Granizo y fuego | Hail and fire | =Ex 9:23-25; Ezek 38:22; Joel 2:30
8:8 | Un monte que arde | A burning mountain | ~Jer 51:25
8:8-9 | El mar se vuelve sangre | The sea turns to blood | =Ex 7:17-21
8:10 | La estrella que cae | The star that falls | ~Isa 14:12
8:11 | Aguas amargas como ajenjo | Waters bitter as wormwood | Jer 9:15; Jer 23:15
8:12 | Oscuridad en el cielo | Darkness in the sky | Ex 10:21-23; Ezek 32:7-8; Amos 8:9
9:2 | Humo como de un gran horno | Smoke like a great furnace | =Ex 19:18; Gen 19:28
9:3-4 | La plaga de langostas | The plague of locusts | Ex 10:12-15; Ezek 9:4
9:6 | Buscarán la muerte sin hallarla | They will seek death and not find it | =Job 3:21; Jer 8:3
9:7-9 | Como caballos de guerra, con dientes de león | Like war horses, with lions’ teeth | =Joel 1:6; =Joel 2:4-5
9:11 | Abadón | Abaddon | Job 26:6; Job 28:22; Prov 15:11
9:14 | El gran río Éufrates | The great river Euphrates | Gen 15:18; ~Isa 8:7
9:20 | Ídolos que no ven, ni oyen, ni andan | Idols that cannot see, hear or walk | =Dan 5:23; =Ps 115:4-7; Deut 32:17
10:1 | El arco iris y las columnas de fuego | The rainbow and the pillars of fire | ~Ezek 1:28; ~Ex 13:21
10:3 | Ruge como un león | He roars like a lion | Amos 3:8; Hos 11:10
10:4 | «Sella lo que oíste» | “Seal up what you heard” | Dan 12:4; Dan 8:26
10:5-6 | Alza la mano al cielo y jura | He raises his hand to heaven and swears | =Dan 12:7; Deut 32:40
10:7 | El misterio anunciado a los profetas | The mystery announced to the prophets | Amos 3:7
10:9-10 | Comer el libro, dulce como la miel | Eating the scroll, sweet as honey | =Ezek 3:1-3; Jer 15:16
10:11 | Profetizar sobre pueblos y reyes | To prophesy about peoples and kings | Jer 1:10
11:1 | Medir el templo | Measuring the temple | Ezek 40:3-5; Zech 2:1-2
11:2 | Las naciones pisotean la ciudad santa | The nations trample the holy city | Dan 8:11-14; Isa 63:18
11:2-3 | Tres años y medio | Three and a half years | =Dan 7:25; Dan 12:7
11:4 | Los dos olivos | The two olive trees | =Zech 4:3; Zech 4:11-14
11:5 | Fuego contra sus enemigos | Fire against their enemies | 2 Kings 1:10-12; Jer 5:14
11:6 | Cierran el cielo, como Elías | They shut the sky, like Elijah | 1 Kings 17:1
11:6 | Aguas en sangre, como Moisés | Water into blood, like Moses | Ex 7:17-20
11:7 | La bestia hace guerra y vence | The beast makes war and overcomes | =Dan 7:21; Dan 7:3
11:8 | La ciudad llamada Sodoma | The city called Sodom | Isa 1:9-10
11:9 | Cuerpos sin sepultura | Bodies left unburied | Ps 79:2-3
11:11 | El espíritu de vida entra en ellos | The breath of life enters them | =Ezek 37:5; =Ezek 37:10
11:12 | Suben al cielo | They go up to heaven | 2 Kings 2:11
11:15 | Reinará para siempre | He will reign forever | Dan 7:14; Dan 2:44; Ex 15:18; Ps 2:2
11:18 | Se airaron las naciones | The nations raged | Ps 2:1; Ps 99:1; Ps 2:5; Ps 115:13
11:19 | El arca del pacto | The ark of the covenant | 1 Kings 8:6; Ex 25:22
12:1 | El sol, la luna y las estrellas | The sun, the moon and the stars | Gen 37:9
12:2 | Dolores de parto | Labor pains | Isa 66:7; Isa 26:17; Mic 4:10
12:3 | El dragón de diez cuernos | The dragon with ten horns | Dan 7:7; Isa 27:1; Ps 74:13-14
12:4 | Estrellas arrojadas a la tierra | Stars thrown to the earth | =Dan 8:10
12:5 | El hijo que regirá con vara de hierro | The son who will rule with a rod of iron | =Ps 2:9; Isa 66:7
12:6 | Sustento en el desierto | Fed in the desert | ~1 Kings 17:4-6; ~Hos 2:14
12:7 | Miguel | Michael | Dan 10:13; Dan 10:21; Dan 12:1
12:9 | La serpiente antigua | The ancient serpent | Gen 3:1; Gen 3:13-15
12:10 | El acusador | The accuser | Job 1:9-11; Zech 3:1
12:12 | Alégrense, cielos | Rejoice, heavens | Isa 44:23; Isa 49:13; Ps 96:11
12:14 | Las alas del águila | The eagle’s wings | Ex 19:4; Deut 32:11
12:14 | Un tiempo, tiempos y medio tiempo | A time, times and half a time | =Dan 7:25; =Dan 12:7
12:16 | La tierra abre su boca | The earth opens its mouth | Num 16:30-32; Ex 15:12
12:17 | La descendencia de la mujer | The woman’s offspring | Gen 3:15; Dan 7:21
13:1-2 | La bestia que sale del mar | The beast from the sea | =Dan 7:3-7
13:4 | «¿Quién como la bestia?» | “Who is like the beast?” | Ex 15:11
13:5-6 | Una boca que habla con arrogancia | A mouth speaking arrogantly | =Dan 7:8; Dan 7:25; Dan 11:36
13:7 | Guerra contra los santos | War against the saints | =Dan 7:21
13:8 | El libro de la vida | The book of life | Dan 12:1; Ps 69:28
13:10 | A cautiverio, a espada | To captivity, to the sword | =Jer 15:2; Jer 43:11
13:11 | Dos cuernos como de cordero | Two horns like a lamb | ~Dan 8:3
13:13 | Fuego del cielo | Fire from heaven | 1 Kings 18:38; 2 Kings 1:10
13:13-14 | Señales que engañan | Signs that deceive | Deut 13:1-3
13:14-15 | Adorar la imagen o morir | Worship the image or die | Dan 3:1-6
13:16 | Una marca en la mano y en la frente | A mark on hand and forehead | ~Deut 6:8; ~Ex 13:9; Ezek 9:4
13:18 | Seiscientos sesenta y seis | Six hundred sixty-six | ~1 Kings 10:14
14:1 | El Cordero en el monte Sion | The Lamb on Mount Zion | Ps 2:6; Joel 2:32
14:2 | Voz como de muchas aguas | A voice like many waters | Ezek 43:2; Ezek 1:24
14:3 | Un cántico nuevo | A new song | Ps 96:1; Ps 144:9
14:4 | Primicias para Dios | Firstfruits for God | Jer 2:2-3
14:5 | En su boca no hay mentira | No lie in their mouth | =Zeph 3:13; Isa 53:9
14:7 | El que hizo el cielo, la tierra y el mar | He who made heaven, earth and sea | =Ex 20:11; Ps 146:6
14:8 | «Ha caído Babilonia» | “Fallen is Babylon” | =Isa 21:9; Jer 51:7-8; Dan 4:30
14:10 | La copa de la ira | The cup of wrath | =Jer 25:15; Ps 75:8; Isa 51:17
14:10-11 | Fuego y azufre, humo que no cesa | Fire and sulfur, smoke that never ends | =Isa 34:9-10; Gen 19:24
14:14 | Uno como un hijo de hombre en la nube | One like a son of man on the cloud | =Dan 7:13
14:15-19 | «Mete tu hoz» | “Put in your sickle” | =Joel 3:13
14:19-20 | El lagar de la ira | The winepress of wrath | =Isa 63:2-3
15:1 | Siete plagas más | Seven more plagues | Lev 26:21
15:3 | El cántico de Moisés | The song of Moses | Ex 15:1; Deut 32:4; Ps 111:2; Ps 145:17
15:4 | «¿Quién no te temerá?» | “Who will not fear you?” | =Jer 10:7; =Ps 86:9
15:5 | El tabernáculo del testimonio | The tent of the testimony | Ex 38:21; Num 1:50
15:6 | Vestidos de lino y cintos de oro | Linen robes and golden sashes | ~Dan 10:5; ~Ezek 9:2
15:8 | El templo se llena de humo | The temple fills with smoke | =Isa 6:4; Ex 40:34-35; 1 Kings 8:10-11; Ezek 10:4
16:1 | La voz desde el templo | The voice from the temple | Isa 66:6
16:1 | «Derramen la ira» | “Pour out the wrath” | Ps 69:24; Jer 10:25; Zeph 3:8
16:2 | Úlceras | Sores | Ex 9:9-11; Deut 28:35
16:3-4 | El agua se vuelve sangre | Water turns to blood | =Ex 7:17-21; Ps 78:44
16:5-7 | Justos son tus juicios | Your judgments are just | Ps 119:137; Ps 19:9
16:6 | Les da a beber sangre | He gives them blood to drink | Isa 49:26; Ps 79:3
16:10 | El reino en tinieblas | The kingdom in darkness | Ex 10:21-23
16:12 | El Éufrates se seca | The Euphrates dries up | Isa 11:15; Isa 44:27; Jer 50:38; Jer 51:36
16:12 | Reyes que vienen del oriente | Kings from the east | ~Isa 41:2; ~Isa 41:25
16:13 | Como ranas | Like frogs | Ex 8:2-6
16:14 | Reunidos para la batalla | Gathered for battle | Zech 14:2; Joel 3:2; Zeph 3:8
16:16 | Armagedón: Meguido | Armageddon: Megiddo | Judg 5:19; 2 Kings 23:29; Zech 12:11
16:18 | Como nunca lo hubo | Such as had never been | Dan 12:1; Ex 9:24
16:19 | La copa de su ira | The cup of his wrath | Jer 25:15; Isa 51:17
16:21 | Granizo enorme | Huge hail | Ex 9:23-24; Josh 10:11; Ezek 38:22
17:1 | Sentada sobre muchas aguas | Seated on many waters | =Jer 51:13
17:2 | Los reyes y su fornicación | The kings and their fornication | Isa 23:17; Nah 3:4
17:3 | La bestia de diez cuernos | The beast with ten horns | Dan 7:7
17:4 | La copa de oro que embriaga | The golden cup that makes drunk | =Jer 51:7
17:5 | «Babilonia la grande» | “Babylon the great” | =Dan 4:30
17:8 | La bestia que sube | The beast that rises | Dan 7:3
17:12 | Los diez cuernos son diez reyes | The ten horns are ten kings | =Dan 7:24; Dan 7:20
17:14 | Señor de señores | Lord of lords | =Deut 10:17; Dan 2:47
17:15 | Las aguas son pueblos | The waters are peoples | ~Isa 8:7; ~Jer 47:2
17:16 | La dejan desnuda y la queman | They strip her and burn her | Ezek 16:37-41; Ezek 23:25-29; Lev 21:9
18:1 | La tierra brilla con su gloria | The earth shines with his glory | =Ezek 43:2
18:2 | «Cayó, cayó Babilonia» | “Fallen, fallen is Babylon” | =Isa 21:9
18:2 | Guarida de aves y fieras | A haunt of birds and beasts | Isa 13:21-22; Isa 34:11-14; Jer 50:39; Jer 51:37
18:3 | Las naciones bebieron de su vino | The nations drank her wine | =Jer 51:7
18:4 | «Salgan de ella, pueblo mío» | “Come out of her, my people” | =Jer 51:45; Jer 51:6; Isa 48:20; Isa 52:11
18:5 | Sus pecados llegan al cielo | Her sins reach heaven | =Jer 51:9; Gen 18:20-21
18:6 | Páguenle como ella pagó | Pay her back as she has paid | =Jer 50:29; Ps 137:8; Jer 16:18
18:7-8 | «Soy reina, no soy viuda» | “I am a queen, I am no widow” | =Isa 47:7-9
18:9-10 | El lamento de los reyes | The lament of the kings | Ezek 26:16-18
18:11-13 | El lamento de los comerciantes | The lament of the merchants | Ezek 27:12-22; Ezek 27:36
18:17-19 | El lamento de los marineros | The lament of the sailors | =Ezek 27:28-33
18:20 | Alégrate, cielo | Rejoice, heaven | Jer 51:48; Deut 32:43
18:21 | La piedra lanzada al agua | The stone thrown into the water | =Jer 51:63-64; Ezek 26:21
18:22-23 | Ni música, ni molino, ni bodas | No music, no mill, no weddings | =Jer 25:10; Ezek 26:13; Isa 24:8
18:23 | Comerciantes que eran príncipes | Merchants who were princes | =Isa 23:8
18:24 | La sangre de los muertos | The blood of the slain | Jer 51:49
19:1 | «Aleluya» | “Hallelujah” | Ps 104:35; Ps 106:48
19:2 | Venga la sangre de sus siervos | He avenges the blood of his servants | =2 Kings 9:7; Deut 32:43; Ps 19:9
19:3 | El humo sube para siempre | The smoke rises forever | =Isa 34:10
19:5 | Alábenlo, pequeños y grandes | Praise him, small and great | Ps 135:1; Ps 115:13
19:6 | El Señor reina | The Lord reigns | Ps 93:1; Ps 97:1
19:6 | Como el ruido de una multitud | Like the sound of a multitude | Dan 10:6; Ezek 1:24
19:7-8 | La novia y su vestido | The bride and her dress | Isa 61:10; Hos 2:19-20; Isa 54:5
19:9 | El banquete | The banquet | ~Isa 25:6
19:11 | Juzga con justicia | He judges with justice | =Isa 11:4; Ps 96:13
19:13 | Ropa manchada de sangre | A robe stained with blood | Isa 63:1-3
19:15 | La espada, la vara y el lagar | The sword, the rod and the winepress | =Ps 2:9; Isa 11:4; Isa 49:2; Isa 63:3
19:16 | Rey de reyes y Señor de señores | King of kings and Lord of lords | Deut 10:17; Dan 2:47
19:17-18 | El banquete de las aves | The feast of the birds | =Ezek 39:17-20; Ezek 39:4
19:19 | Los reyes se reúnen contra él | The kings gather against him | Ps 2:2
19:20 | La bestia arrojada al fuego | The beast thrown into the fire | Dan 7:11; Isa 30:33
20:1-3 | Encerrados hasta el juicio | Locked up until the judgment | Isa 24:21-22
20:4 | Tronos y juicio para los santos | Thrones and judgment for the saints | =Dan 7:22; Dan 7:9; Dan 7:27
20:4-5 | Vuelven a vivir | They come to life | ~Ezek 37:10; Dan 12:2
20:6 | Sacerdotes de Dios | Priests of God | Ex 19:6; Isa 61:6
20:8 | Gog y Magog | Gog and Magog | =Ezek 38:2; Ezek 39:1
20:9 | Fuego que baja del cielo | Fire that comes down from heaven | Ezek 38:22; Ezek 39:6; 2 Kings 1:10
20:9 | La ciudad amada | The beloved city | Ps 87:2
20:11 | No se halló lugar para ellos | No place was found for them | =Dan 2:35; Isa 51:6
20:12 | Los libros abiertos | The opened books | =Dan 7:10; Dan 12:1
20:12 | Juzgados según sus obras | Judged by their works | Ps 62:12; Jer 17:10
20:13 | Los muertos se levantan | The dead rise | Dan 12:2; Isa 26:19
20:14 | El fin de la muerte | The end of death | Isa 25:8; Hos 13:14
21:1 | Cielo nuevo y tierra nueva | A new heaven and a new earth | =Isa 65:17; =Isa 66:22
21:2 | La ciudad santa, vestida de novia | The holy city, dressed as a bride | Isa 52:1; Isa 61:10; Isa 62:4-5
21:3 | Dios vive con su pueblo | God lives with his people | =Ezek 37:27; Lev 26:11-12; Zech 2:10-11
21:4 | No habrá más muerte ni llanto | No more death or crying | =Isa 25:8; Isa 35:10; Isa 65:19
21:5 | «Hago nuevas todas las cosas» | “I am making all things new” | Isa 43:19
21:6 | Agua de vida, gratis | Water of life, free | =Isa 55:1; Jer 2:13
21:7 | «Yo seré su Dios y él será mi hijo» | “I will be his God and he will be my son” | =2 Sam 7:14
21:8 | Fuego y azufre | Fire and sulfur | Gen 19:24; Isa 30:33
21:10 | Sobre un monte muy alto | On a very high mountain | =Ezek 40:2
21:11 | La gloria de Dios en la ciudad | The glory of God in the city | Isa 60:1-2; Ezek 43:2-5
21:12-13 | Doce puertas con los nombres de las tribus | Twelve gates with the names of the tribes | =Ezek 48:31-34
21:15-17 | La vara de medir | The measuring rod | Ezek 40:3-5; Zech 2:1-2
21:16 | Larga, ancha y alta por igual | Equal in length, width and height | 1 Kings 6:20; Ezek 48:20
21:18-21 | Las piedras preciosas | The precious stones | =Isa 54:11-12; Ex 28:17-20; Ezek 28:13
21:23 | Ya no hace falta el sol | The sun is no longer needed | =Isa 60:19-20; Isa 24:23
21:24-26 | Las naciones traen su riqueza | The nations bring their wealth | =Isa 60:3; =Isa 60:11; Ps 72:10-11
21:25 | No habrá noche | There will be no night | Zech 14:7
21:27 | Nada impuro entrará | Nothing unclean will enter | Isa 52:1; Isa 35:8; Ezek 44:9
22:1 | El río que sale del trono | The river from the throne | Ezek 47:1; Zech 14:8; Gen 2:10; Joel 3:18
22:2 | Fruto cada mes y hojas que sanan | Fruit each month and leaves that heal | =Ezek 47:12
22:2 | El árbol de la vida | The tree of life | Gen 2:9; Gen 3:22
22:3 | No habrá más maldición | No more curse | =Zech 14:11; Gen 3:17
22:4 | Verán su rostro | They will see his face | Ps 17:15; Ex 33:20
22:4 | Su nombre en la frente | His name on their foreheads | Ex 28:36-38
22:5 | El Señor es su luz | The Lord is their light | Isa 60:19; Zech 14:7
22:5 | Reinarán para siempre | They will reign forever | Dan 7:18; Dan 7:27
22:10 | «No selles las palabras» | “Do not seal up the words” | Dan 12:4; Dan 8:26
22:11 | El impuro siga impuro, y el santo, santo | Let the unclean stay unclean, and the holy, holy | Dan 12:10; Ezek 3:27
22:12 | «Traigo mi recompensa» | “My reward is with me” | =Isa 40:10; =Isa 62:11; Ps 62:12
22:13 | El primero y el último | The first and the last | =Isa 44:6; =Isa 48:12
22:14 | El derecho al árbol de la vida | The right to the tree of life | Gen 3:22-24
22:16 | La raíz de David | The root of David | Isa 11:1; Isa 11:10
22:16 | La estrella de la mañana | The morning star | ~Num 24:17
22:17 | El que tenga sed, venga | Let the thirsty come | =Isa 55:1
22:18-19 | No añadir ni quitar | Do not add or take away | =Deut 4:2; Deut 12:32; Prov 30:6
`
export type Degree = 0 | 1 | 2 // eco posible, alusión clara, casi las mismas palabras
export interface Echo { a: number; z: number; d: Degree }
export interface Allusion { id: number; c: number; a: number; z: number; es: string; en: string; ot: Echo[] }
export const REV = 66
export const ALLUSIONS: Allusion[] = TABLE.trim().split('\n').map((line, i) => {
  const [at, es, en, ot] = line.split('|').map((x) => x.trim()), m = at!.match(/^(\d+):(\d+)(?:-(\d+))?$/)!
  return {
    id: i + 1, c: +m[1]!, a: vid(REV, +m[1]!, +m[2]!), z: vid(REV, +m[1]!, +(m[3] ?? m[2]!)), es: es!, en: en!,
    ot: ot!.split(';').map((x): Echo => {
      const r = x.trim().match(/^([=~]?)(?:([123]) )?([A-Za-z]+) (\d+):(\d+)(?:-(\d+))?$/), b = r && findBook(r[2], r[3]!)
      if (!r || !b) throw new Error(`Cita mal escrita en ${at} «${es}»: ${x}`)
      return { d: r[1] === '=' ? 2 : r[1] ? 0 : 1, a: vid(b, +r[4]!, +r[5]!), z: vid(b, +r[4]!, +(r[6] ?? r[5]!)) }
    }),
  }
})
/** Las relaciones de un versículo: de Apocalipsis hacia el Antiguo Testamento o al revés. */
export const echoesOf = (id: number) => ALLUSIONS.filter((x) => (id >= REV * 1e6 ? x.a <= id && x.z >= id : x.ot.some((o) => o.a <= id && o.z >= id)))
