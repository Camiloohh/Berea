// Recorridos bíblicos sobre el mapa. Cada parada es un lugar de scripts/places.tsv; con «@lon,lat» se fija el punto exacto
// cuando el lugar es largo (un río) o es un país entero. «~» añade puntos de paso, para que la línea no cruce por donde no es.
import { spansOf } from './refs'
import { b, type T } from './places'

export interface Stop extends T { place: string; at?: [number, number]; refs: [number, number][]; via: [number, number][] }
export interface Journey extends T { id: string; note?: T; stops: Stop[] }
const TABLE = `
# abraham | Viajes de Abraham | Abraham’s journeys | |
ur-1 | Gen 11:31 | Sale de Ur con su padre Taré | Leaves Ur with his father Terah
~ 44.4,32.6; 40.9,34.5; 38.6,35.9
haran | Gen 12:1-5 | Dios lo llama y le promete una tierra | God calls him and promises a land
~ 37.2,36.2; 36.4,33.6
shechem | Gen 12:6-7 | Levanta su primer altar en Canaán | Builds his first altar in Canaan
bethel-1 | Gen 12:8 | Invoca el nombre del Señor | Calls on the name of the LORD
~ 34.8,31.1; 33.4,30.8
egypt | Gen 12:10-20 | Baja por el hambre | Goes down because of the famine
~ 33.4,30.7; 34.8,31.0
bethel-1 | Gen 13:3-12 | Se separa de Lot | Parts from Lot
hebron | Gen 13:14-18 | Vive en el encinar de Mamre | Lives by the oaks of Mamre
dan | Gen 14:14-16 | Persigue a los reyes y rescata a Lot | Pursues the kings and rescues Lot
jerusalem | Gen 14:18-20 | Melquisedec, rey de Salem, lo bendice | Melchizedek, king of Salem, blesses him
hebron | Gen 18:1-15 | Tres visitantes anuncian el nacimiento de Isaac | Three visitors announce Isaac’s birth
gerar | Gen 20:1-18 | Dios protege a Sara de Abimelec | God protects Sarah from Abimelech
beersheba-1 | Gen 21:22-34 | Hace un pacto junto al pozo | Makes a covenant by the well
mount-moriah | Gen 22:1-14 | Dios provee el carnero en lugar de Isaac | God provides the ram in Isaac’s place
hebron | Gen 23:1-20 | Entierra a Sara en la cueva de Macpela | Buries Sarah in the cave of Machpelah

# jacob | Viajes de Jacob | Jacob’s journeys | |
beersheba-1 | Gen 28:10 | Huye de su hermano Esaú | Flees from his brother Esau
bethel-1 | Gen 28:11-22 | Sueña con la escalera que llega al cielo | Dreams of the stairway to heaven
~ 35.6,32.7; 36.4,33.6; 37.2,36.2
haran | Gen 29:1-30 | Trabaja para Labán y se casa con Lea y Raquel | Works for Laban and marries Leah and Rachel
~ 37.4,35.9; 36.5,33.4; 35.9,32.5
mahanaim | Gen 32:1-2 | Le salen al encuentro ángeles de Dios | Angels of God meet him
penuel | Gen 32:22-32 | Lucha hasta el amanecer y recibe el nombre de Israel | Wrestles until daybreak and is named Israel
succoth-1 | Gen 33:17 | Hace cabañas para el ganado | Builds shelters for his livestock
shechem | Gen 33:18-20 | Compra un campo y levanta un altar | Buys a field and sets up an altar
bethel-1 | Gen 35:1-15 | Dios le confirma la promesa | God confirms the promise to him
bethlehem-1 | Gen 35:16-20 | Nace Benjamín y muere Raquel | Benjamin is born and Rachel dies
hebron | Gen 35:27-29 | Llega a tiempo de ver a su padre Isaac | Comes home to his father Isaac
beersheba-1 | Gen 46:1-7 | Dios le dice que no tema bajar a Egipto | God tells him not to fear going to Egypt
~ 33.4,30.8
goshen-1 | Gen 46:28-34 | Vuelve a ver a José | Sees Joseph again

# exodo | El Éxodo | The Exodus | La ruta exacta se discute: el punto del cruce del mar, el monte Sinaí y muchos campamentos solo se conocen por tradición o por aproximación. | The exact route is debated: where the sea was crossed, Mount Sinai and many camps are known only by tradition or approximation.
rameses | Ex 12:31-42 | Israel sale de Egipto de noche | Israel leaves Egypt by night
succoth-2 | Ex 13:17-20 | Llevan consigo los huesos de José | They carry Joseph’s bones with them
etham | Ex 13:20-22 | Los guían la nube y el fuego | The cloud and the fire lead them
pi-hahiroth | Ex 14:1-31 | El mar se abre y pasan en seco | The sea opens and they cross on dry ground
~ 32.62,30.3
marah | Ex 15:22-26 | El agua amarga se vuelve dulce | The bitter water turns sweet
elim | Ex 15:27 | Doce fuentes y setenta palmeras | Twelve springs and seventy palm trees
sin | Ex 16:1-15 | Dios envía el maná | God sends the manna
rephidim | Ex 17:1-13 | Agua de la roca y batalla contra Amalec | Water from the rock and the battle with Amalek
mount-sinai | Ex 19:1-6; Ex 20:1-17 | Dios da su Ley a Israel | God gives Israel his Law
kibroth-hattaavah | Num 11:4-34 | Piden carne y llegan las codornices | They crave meat and the quail come
hazeroth | Num 12:1-16 | María y Aarón hablan contra Moisés | Miriam and Aaron speak against Moses
~ 34.7,29.6
kadesh-barnea | Num 13:26-33; Num 14:26-35 | Los espías desaniman al pueblo: cuarenta años en el desierto | The spies dishearten the people: forty years in the wilderness
ezion-geber | Num 33:35 | Acampan junto al mar Rojo | They camp by the Red Sea
kadesh-barnea | Num 20:1-13 | Muere María; Moisés golpea la roca | Miriam dies; Moses strikes the rock
mount-hor-1 | Num 20:22-29 | Muere Aarón | Aaron dies
~ 35.2,30.4
punon | Num 33:42 | Rodean la tierra de Edom | They go around the land of Edom
oboth | Num 21:10 | Siguen hacia Moab | They move on toward Moab
iye-abarim | Num 21:11 | Acampan en la frontera de Moab | They camp on the border of Moab
dibon-1 | Num 33:45 | Entran en la tierra al norte del Arnón | They enter the land north of the Arnon
shittim | Num 25:1-9 | Israel cae ante el dios de Moab | Israel falls for the god of Moab
mount-nebo | Deut 34:1-6 | Moisés ve la tierra prometida y muere | Moses sees the promised land and dies

# josue | Josué entra en Canaán | Joshua enters Canaan | |
shittim | Josh 2:1 | Envía dos espías a Jericó | Sends two spies to Jericho
gilgal-1 | Josh 4:19-24 | Doce piedras recuerdan el paso del Jordán | Twelve stones recall the crossing of the Jordan
jericho-1 | Josh 6:1-21 | Caen los muros | The walls fall
ai-1 | Josh 8:1-29 | Toma la ciudad tras una primera derrota | Takes the city after a first defeat
mount-ebal | Josh 8:30-35 | Lee toda la Ley ante el pueblo | Reads the whole Law to the people
gibeon | Josh 10:1-14 | El sol se detiene | The sun stands still
beth-horon | Josh 10:10-11 | Cae granizo sobre los reyes que huyen | Hail falls on the fleeing kings
makkedah | Josh 10:16-28 | Los cinco reyes se esconden en una cueva | The five kings hide in a cave
libnah-1 | Josh 10:29-30 | Toma Libna | Takes Libnah
lachish | Josh 10:31-33 | Toma Laquis | Takes Lachish
eglon | Josh 10:34-35 | Toma Eglón | Takes Eglon
hebron | Josh 10:36-37 | Toma Hebrón | Takes Hebron
debir-1 | Josh 10:38-39 | Toma Debir | Takes Debir
gilgal-1 | Josh 10:43 | Vuelve al campamento | Returns to the camp
waters-of-merom | Josh 11:1-9 | Vence a los reyes del norte | Defeats the northern kings
hazor-1 | Josh 11:10-13 | Quema Hazor | Burns Hazor
shiloh | Josh 18:1 | Se levanta allí el tabernáculo | The tabernacle is set up there

# david | David huye de Saúl | David flees from Saul | |
bethlehem-1 | 1 Sam 16:1-13 | Samuel lo unge | Samuel anoints him
gibeah-1 | 1 Sam 19:9-12 | Escapa de la lanza de Saúl | Escapes Saul’s spear
ramah-1 | 1 Sam 19:18-24 | Se refugia con Samuel | Takes refuge with Samuel
nob | 1 Sam 21:1-9 | Recibe el pan consagrado y la espada de Goliat | Receives the holy bread and Goliath’s sword
gath-1 | 1 Sam 21:10-15 | Se finge loco ante el rey Aquis | Pretends to be mad before King Achish
adullam | 1 Sam 22:1-2 | Se le unen unos cuatrocientos hombres | About four hundred men join him
moab-1 | 1 Sam 22:3-4 | Deja a sus padres a salvo | Leaves his parents in safety
hereth | 1 Sam 22:5 | El profeta Gad le dice que vuelva a Judá | The prophet Gad tells him to return to Judah
keilah | 1 Sam 23:1-13 | Libra la ciudad de los filisteos | Saves the town from the Philistines
ziph-1 | 1 Sam 23:14-18 | Jonatán lo anima en Dios | Jonathan strengthens him in God
maon | 1 Sam 23:24-28 | Saúl está a punto de alcanzarlo | Saul almost catches him
engedi | 1 Sam 24:1-22 | Perdona la vida a Saúl en la cueva | Spares Saul’s life in the cave
carmel-1 | 1 Sam 25:2-42 | Abigail evita que se vengue de Nabal | Abigail keeps him from avenging himself on Nabal
hachilah | 1 Sam 26:1-25 | Vuelve a perdonar a Saúl | Spares Saul again
gath-1 | 1 Sam 27:1-4 | Se refugia con los filisteos | Takes refuge with the Philistines
ziklag | 1 Sam 27:5-7 | Vive allí un año y cuatro meses | Lives there a year and four months
hebron | 2 Sam 2:1-4 | Judá lo unge rey | Judah anoints him king
jerusalem | 2 Sam 5:1-10 | Rey de todo Israel, toma Jerusalén | King of all Israel, he takes Jerusalem

# elias | El profeta Elías | The prophet Elijah | |
cherith | 1 Kings 17:1-7 | Los cuervos le llevan comida | The ravens bring him food
~ 35.3,32.95
zarephath | 1 Kings 17:8-24 | No se acaban la harina ni el aceite | The flour and the oil do not run out
mount-carmel | 1 Kings 18:17-40 | Cae fuego del cielo ante los profetas de Baal | Fire falls from heaven before the prophets of Baal
jezreel-2 | 1 Kings 18:41-46 | Vuelve la lluvia | The rain returns
beersheba-1 | 1 Kings 19:1-8 | Huye de Jezabel y un ángel lo alimenta | Flees from Jezebel and an angel feeds him
~ 34.5,29.9
mount-sinai | 1 Kings 19:8-18 | Dios le habla en un susurro apacible | God speaks to him in a gentle whisper
~ 34.95,29.7; 35.35,31.1; 35.5,31.9
abel-meholah | 1 Kings 19:19-21 | Llama a Eliseo | Calls Elisha
jezreel-2 | 1 Kings 21:17-29 | Reprende a Acab por la viña de Nabot | Rebukes Ahab over Naboth’s vineyard
bethel-1 | 2 Kings 2:1-3 | Último viaje con Eliseo | Last journey with Elisha
jericho-1 | 2 Kings 2:4-6 | Eliseo no quiere dejarlo | Elisha will not leave him
jordan@35.55,31.84 | 2 Kings 2:7-14 | Sube al cielo en un torbellino | Goes up to heaven in a whirlwind

# destierro | El destierro y el regreso | The exile and the return | |
jerusalem | 2 Kings 25:1-12 | Nabucodonosor destruye la ciudad y el templo | Nebuchadnezzar destroys the city and the temple
~ 35.6,32.7; 36.2,33.6
riblah-1 | 2 Kings 25:18-21 | Ejecutan a los jefes del pueblo | The leaders of the people are executed
~ 36.9,35.6; 38.6,35.8; 40.9,34.5
babylon-1 | Ps 137:1-6 | Los desterrados lloran por Sion | The exiles weep for Zion
tel-abib | Ezek 3:10-15 | Ezequiel vive entre los desterrados | Ezekiel lives among the exiles
babylon-1 | Ezra 1:1-4 | Ciro los deja volver | Cyrus lets them return
ahava | Ezra 8:21-31 | Años después, Esdras reúne a otro grupo | Years later, Ezra gathers another group
~ 40.9,34.5; 38.6,35.8; 36.9,35.6; 36.4,33.5; 35.6,32.7
jerusalem | Ezra 3:8-13 | Ponen los cimientos del nuevo templo | They lay the foundation of the new temple

# jesus | La vida de Jesús | The life of Jesus | Es un resumen: los Evangelios cuentan muchos más viajes, y el orden de algunos es aproximado. | This is a summary: the Gospels tell of many more journeys, and the order of some is approximate.
bethlehem-1 | Luke 2:1-20 | Nace Jesús | Jesus is born
~ 34.7,31.3; 33.4,30.9
egypt | Matt 2:13-15 | José huye con el niño y su madre | Joseph flees with the child and his mother
~ 33.4,31.1; 34.4,31.5; 34.85,32.3
nazareth | Matt 2:19-23 | Crece en Galilea | Grows up in Galilee
bethany-2 | Matt 3:13-17 | Juan lo bautiza en el Jordán | John baptises him in the Jordan
cana | John 2:1-11 | Convierte el agua en vino | Turns water into wine
sychar | John 4:5-42 | Habla con la mujer samaritana | Talks with the Samaritan woman
nazareth | Luke 4:16-30 | Lo rechazan en su propia tierra | Is rejected in his home town
capernaum | Mark 1:21-34 | Enseña y sana | Teaches and heals
nain | Luke 7:11-17 | Resucita al hijo de la viuda | Raises the widow’s son
gadara | Matt 8:28-34 | Libera a los endemoniados | Frees the demon-possessed men
bethsaida-1 | Luke 9:10-17 | Alimenta a cinco mil | Feeds five thousand
tyre | Mark 7:24-30 | Sana a la hija de la sirofenicia | Heals the Syrophoenician woman’s daughter
caesarea-philippi | Matt 16:13-20 | Pedro confiesa que es el Cristo | Peter confesses that he is the Christ
bethany-1 | John 11:1-44 | Resucita a Lázaro | Raises Lazarus
ephraim-1 | John 11:54 | Se retira con sus discípulos | Withdraws with his disciples
jericho-1 | Luke 19:1-10 | Se hospeda con Zaqueo | Stays with Zacchaeus
bethphage | Matt 21:1-11 | Entra en Jerusalén sobre un asno | Enters Jerusalem on a donkey
gethsemane | Matt 26:36-56 | Ora y lo arrestan | Prays and is arrested
golgotha | John 19:16-30 | Muere en la cruz | Dies on the cross
emmaus | Luke 24:13-35 | Resucitado, camina con dos discípulos | Risen, he walks with two disciples
mount-of-olives | Acts 1:6-12 | Sube al cielo | Ascends to heaven

# pablo-1 | Primer viaje de Pablo | Paul’s first journey | |
antioch-1 | Acts 13:1-3 | La iglesia envía a Bernabé y a Saulo | The church sends Barnabas and Saul
seleucia | Acts 13:4 | Embarcan hacia Chipre | They sail for Cyprus
~ 34.9,35.3
salamis | Acts 13:5 | Predican en las sinagogas | They preach in the synagogues
~ 33.4,34.72; 32.8,34.65
paphos | Acts 13:6-12 | Cree el procónsul Sergio Paulo | The proconsul Sergius Paulus believes
~ 31.6,35.8; 30.85,36.7
perga | Acts 13:13 | Juan Marcos los deja | John Mark leaves them
antioch-2 | Acts 13:14-52 | Pablo predica y muchos gentiles creen | Paul preaches and many Gentiles believe
iconium | Acts 14:1-7 | La ciudad se divide | The city is divided
lystra | Acts 14:8-20 | Los toman por dioses y luego apedrean a Pablo | They are taken for gods, then Paul is stoned
derbe | Acts 14:20-21 | Hacen muchos discípulos | They make many disciples
antioch-2 | Acts 14:21-23 | Regresan animando a las iglesias | They return, strengthening the churches
attalia | Acts 14:24-26 | Embarcan de vuelta | They sail back
~ 30.9,36.3; 32.6,35.9; 34.6,35.95
antioch-1 | Acts 14:26-28 | Cuentan lo que Dios ha hecho | They report what God has done

# pablo-2 | Segundo viaje de Pablo | Paul’s second journey | |
antioch-1 | Acts 15:36-41 | Sale con Silas | Sets out with Silas
~ 36.15,36.85; 34.9,36.95
derbe | Acts 16:1 | Vuelve a ver a las iglesias | Visits the churches again
lystra | Acts 16:1-5 | Se les une Timoteo | Timothy joins them
~ 31.2,38.3; 29.9,39.7
troas | Acts 16:8-10 | Ve en visión a un varón macedonio | Sees a man of Macedonia in a vision
samothrace | Acts 16:11 | Cruzan el mar Egeo | They cross the Aegean
neapolis | Acts 16:11 | Llegan a Europa | They reach Europe
philippi | Acts 16:12-40 | Creen Lidia y el carcelero | Lydia and the jailer believe
amphipolis | Acts 17:1 | Siguen por la vía romana | They follow the Roman road
apollonia | Acts 17:1 | Van de paso | They pass through
thessalonica | Acts 17:1-9 | Un alboroto los obliga a irse | A riot forces them to leave
berea | Acts 17:10-14 | Examinan cada día las Escrituras | They examine the Scriptures every day
~ 22.75,40.1; 23.6,39.1; 24.2,37.75
athens | Acts 17:15-34 | Pablo habla en el Areópago | Paul speaks at the Areopagus
corinth | Acts 18:1-17 | Se queda un año y medio | Stays a year and a half
cenchreae | Acts 18:18 | Embarca con Priscila y Aquila | Sails with Priscilla and Aquila
~ 24.6,37.45; 26.6,37.85
ephesus | Acts 18:19-21 | Promete volver | Promises to return
~ 26.8,37.5; 27.6,36.2; 30.5,35.2; 33.4,33.6
caesarea | Acts 18:22 | Saluda a la iglesia | Greets the church
~ 34.95,33.3; 35.5,35.2
antioch-1 | Acts 18:22 | Vuelve a la iglesia que lo envió | Returns to the church that sent him

# pablo-3 | Tercer viaje de Pablo | Paul’s third journey | |
antioch-1 | Acts 18:23 | Recorre Galacia y Frigia | Travels through Galatia and Phrygia
~ 36.15,36.85; 34.9,36.95; 33.3,37.4; 31.2,38.3; 29.2,38.1
ephesus | Acts 19:1-41 | Enseña más de dos años | Teaches for more than two years
~ 26.75,38.8; 26.2,39.7; 25.2,40.4
philippi | Acts 20:1 | Anima a las iglesias de Macedonia | Encourages the churches of Macedonia
~ 23.4,40.75; 22.6,40.3; 22.4,39.4
corinth | Acts 20:2-3 | Pasa tres meses en Grecia | Spends three months in Greece
~ 22.4,39.4; 22.6,40.3; 23.4,40.75
philippi | Acts 20:3-6 | Regresa por Macedonia | Returns through Macedonia
~ 25.0,40.5
troas | Acts 20:6-12 | Eutico vuelve a la vida | Eutychus is brought back to life
assos | Acts 20:13-14 | Pablo llega a pie | Paul arrives on foot
mitylene | Acts 20:14 | Siguen por mar | They go on by sea
chios | Acts 20:15 | Navegan entre las islas | They sail among the islands
samos | Acts 20:15 | Navegan entre las islas | They sail among the islands
miletus | Acts 20:17-38 | Se despide de los ancianos de Éfeso | Says goodbye to the elders of Ephesus
cos | Acts 21:1 | Van directo a la isla | They sail straight to the island
rhodes-1 | Acts 21:1 | Hacen escala | They stop on the way
patara | Acts 21:1-3 | Cambian de barco | They change ships
~ 32.0,34.4; 33.6,33.9
tyre | Acts 21:3-6 | Oran en la playa | They pray on the beach
acco | Acts 21:7 | Pasan un día con los hermanos | They spend a day with the brothers
caesarea | Acts 21:8-14 | Agabo anuncia que lo atarán | Agabus foretells that he will be bound
jerusalem | Acts 21:15-19 | Santiago y los ancianos lo reciben | James and the elders receive him

# roma | El viaje de Pablo a Roma | Paul’s voyage to Rome | |
jerusalem | Acts 23:12-30 | Descubren un complot para matarlo | A plot to kill him is discovered
aphek-2 | Acts 23:31-32 | Llega de noche a Antípatris, con escolta | Reaches Antipatris by night, under guard
caesarea | Acts 25:6-12 | Apela a César tras dos años preso | Appeals to Caesar after two years in prison
~ 34.95,33.0
sidon | Acts 27:1-3 | Sus amigos lo atienden | His friends care for him
~ 34.9,34.9; 34.0,35.95; 32.3,35.85; 30.3,35.95
myra | Acts 27:4-6 | Cambian a un barco de Alejandría | They change to a ship from Alexandria
cnidus | Acts 27:7 | Avanzan despacio, con el viento en contra | They make slow headway against the wind
~ 26.5,35.3; 25.7,34.8
fair-havens | Acts 27:8-12 | Pablo avisa del peligro | Paul warns of the danger
cauda | Acts 27:13-26 | La tormenta los arrastra catorce días | The storm drives them for fourteen days
~ 19.5,34.9
malta | Acts 27:39-44; Acts 28:1-10 | Naufragan y todos se salvan | They are shipwrecked and all are saved
~ 15.3,36.5
syracuse | Acts 28:11-12 | Esperan tres días | They wait three days
rhegium | Acts 28:13 | El viento del sur los ayuda | The south wind helps them
~ 15.4,38.5; 14.3,40.3
puteoli | Acts 28:13-14 | Se quedan una semana con los hermanos | They stay a week with the brothers
forum-of-appius | Acts 28:15 | Los creyentes salen a recibirlo | Believers come out to meet him
three-taverns | Acts 28:15 | Da gracias a Dios y cobra ánimo | Thanks God and takes courage
rome | Acts 28:16-31 | Predica el reino de Dios con libertad | Preaches the kingdom of God freely

# siete-iglesias | Las siete iglesias de Apocalipsis | The seven churches of Revelation | |
patmos | Rev 1:9-20 | Juan recibe la visión | John receives the vision
ephesus | Rev 2:1-7 | Ha dejado su primer amor | It has left its first love
smyrna | Rev 2:8-11 | Fiel en la persecución | Faithful in persecution
pergamum | Rev 2:12-17 | Tolera falsas enseñanzas | It tolerates false teaching
thyatira | Rev 2:18-29 | Tolera a Jezabel | It tolerates Jezebel
sardis | Rev 3:1-6 | Parece viva, pero está muerta | It seems alive but is dead
philadelphia | Rev 3:7-13 | Tiene ante sí una puerta abierta | It has an open door before it
laodicea | Rev 3:14-22 | Ni fría ni caliente | Neither cold nor hot
`
const pts = (s: string) => s.split(';').map((x) => x.split(',').map(Number) as [number, number])
export const JOURNEYS: Journey[] = TABLE.trim().split(/\n\s*\n/).map((block) => {
  const [first, ...lines] = block.split('\n'), [id, es, en, nes, nen] = first!.slice(1).split('|').map((x) => x.trim()) as [string, string, string, string, string]
  const stops: Stop[] = []
  let via: [number, number][] = []
  for (const line of lines) {
    if (line[0] === '~') { via = pts(line.slice(1)); continue }
    const [where, refs, e, n] = line.split('|').map((x) => x.trim()) as [string, string, string, string], [place, at] = where.split('@')
    stops.push({ place: place!, ...(at ? { at: pts(at)[0] } : {}), refs: spansOf(refs), es: e, en: n, via }); via = []
  }
  return { id, es, en, ...(nes ? { note: b(nes, nen) } : {}), stops }
})
