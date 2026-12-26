// Los cuatro evangelios en paralelo. Tabla propia: cada versículo está una sola vez en su sitio.
// «~» marca algo parecido que ese evangelista cuenta en otro momento. El orden es aproximado (sigue sobre todo a Marcos y,
// en el viaje a Jerusalén, a Lucas): los evangelios no siempre cuentan en orden y hay varias propuestas.
// El número de cada relato (su orden en la tabla) es su dirección pública: conviene no insertar ni mover filas.
import { vid, type Lang } from './refs'

const TABLE = `
# Los comienzos | Beginnings
En el principio era el Verbo | In the beginning was the Word | | | | 1:1-18
Lucas explica por qué escribe | Luke explains why he writes | | | 1:1-4 |
Un ángel anuncia el nacimiento de Juan | An angel announces John’s birth | | | 1:5-25 |
Un ángel anuncia a María el nacimiento de Jesús | An angel announces Jesus’ birth to Mary | | | 1:26-38 |
María visita a Elisabet | Mary visits Elizabeth | | | 1:39-56 |
Nace Juan el Bautista | John the Baptist is born | | | 1:57-80 |
Los antepasados de Jesús | The ancestors of Jesus | 1:1-17 | | 3:23-38 |
Nace Jesús | Jesus is born | 1:18-25 | | 2:1-7 |
Los pastores | The shepherds | | | 2:8-20 |
Presentación en el templo: Simeón y Ana | Presented in the temple: Simeon and Anna | | | 2:21-38 |
Los magos de oriente | The wise men from the east | 2:1-12 | | |
La huida a Egipto y los niños de Belén | The flight to Egypt and the children of Bethlehem | 2:13-18 | | |
Regreso a Nazaret | Return to Nazareth | 2:19-23 | | 2:39-40 |
Jesús en el templo a los doce años | Jesus in the temple at twelve | | | 2:41-52 |
# Antes de Galilea | Before Galilee
Juan el Bautista predica en el desierto | John the Baptist preaches in the desert | 3:1-12 | 1:1-8 | 3:1-18 | ~1:22-27
Juan responde a los enviados de Jerusalén | John answers those sent from Jerusalem | | | | 1:19-28
Jesús es bautizado | Jesus is baptized | 3:13-17 | 1:9-11 | 3:21-22 | ~1:32-34
«He aquí el Cordero de Dios» | “Behold, the Lamb of God” | | | | 1:29-34
Las tentaciones en el desierto | The temptations in the desert | 4:1-11 | 1:12-13 | 4:1-13 |
Los primeros discípulos | The first disciples | | | | 1:35-51
Las bodas de Caná | The wedding at Cana | | | | 2:1-12
Jesús limpia el templo al comienzo | Jesus cleanses the temple early on | ~21:12-13 | ~11:15-17 | ~19:45-46 | 2:13-25
Nicodemo | Nicodemus | | | | 3:1-21
«Él debe crecer, y yo menguar» | “He must increase, I must decrease” | | | | 3:22-36
Juan es encarcelado | John is put in prison | ~14:3-5 | ~6:17-20 | 3:19-20 |
La mujer samaritana | The Samaritan woman | | | | 4:1-42
# En Galilea | In Galilee
Jesús empieza a predicar en Galilea | Jesus begins to preach in Galilee | 4:12-17 | 1:14-15 | 4:14-15 | 4:43-45
El hijo de un oficial del rey | The royal official’s son | | | | 4:46-54
Llama a los pescadores | He calls the fishermen | 4:18-22 | 1:16-20 | 5:1-11 |
Un espíritu impuro en la sinagoga de Capernaum | An unclean spirit in the synagogue at Capernaum | | 1:21-28 | 4:31-37 |
La suegra de Pedro y muchos enfermos | Peter’s mother-in-law and many sick people | 8:14-17 | 1:29-34 | 4:38-41 |
Recorre toda Galilea | He goes through all Galilee | 4:23-25 | 1:35-39 | 4:42-44 |
Sana a un leproso | He heals a leper | 8:1-4 | 1:40-45 | 5:12-16 |
El paralítico que bajan por el techo | The paralytic lowered through the roof | 9:1-8 | 2:1-12 | 5:17-26 |
Llama a Mateo | He calls Matthew | 9:9-13 | 2:13-17 | 5:27-32 |
El ayuno, el paño nuevo y el vino nuevo | Fasting, new cloth and new wine | 9:14-17 | 2:18-22 | 5:33-39 |
El enfermo del estanque de Betesda | The sick man at the pool of Bethesda | | | | 5:1-47
Espigas en día de reposo | Heads of grain on the Sabbath | 12:1-8 | 2:23-28 | 6:1-5 |
El hombre de la mano seca | The man with the withered hand | 12:9-14 | 3:1-6 | 6:6-11 |
Multitudes junto al mar | Crowds by the sea | 12:15-21 | 3:7-12 | 6:17-19 |
Elige a los doce | He chooses the twelve | 10:1-4 | 3:13-19 | 6:12-16 |
# El Sermón del monte | The Sermon on the Mount
Las bienaventuranzas | The Beatitudes | 5:1-12 | | 6:20-26 |
Sal y luz | Salt and light | 5:13-16 | ~4:21; ~9:50 | ~8:16; ~11:33; ~14:34-35 |
Jesús y la ley | Jesus and the law | 5:17-20 | | ~16:16-17 |
La ira y la reconciliación | Anger and reconciliation | 5:21-26 | | ~12:57-59 |
El adulterio y el divorcio | Adultery and divorce | 5:27-32 | ~9:43-48; ~10:11-12 | ~16:18 |
Los juramentos | Oaths | 5:33-37 | | |
Amar a los enemigos | Love your enemies | 5:38-48 | | 6:27-36 |
Dar sin que se vea | Giving in secret | 6:1-4 | | |
El Padrenuestro | The Lord’s Prayer | 6:5-15 | ~11:25-26 | ~11:1-4 |
El ayuno | Fasting | 6:16-18 | | |
Tesoros en el cielo | Treasures in heaven | 6:19-24 | | ~12:33-34; ~11:34-36; ~16:13 |
No se afanen | Do not worry | 6:25-34 | | ~12:22-31 |
No juzgar | Do not judge | 7:1-6 | ~4:24 | 6:37-42 |
Pidan, busquen, llamen | Ask, seek, knock | 7:7-12 | | ~11:9-13; ~6:31 |
La puerta estrecha | The narrow gate | 7:13-14 | | ~13:23-24 |
El árbol se conoce por su fruto | A tree is known by its fruit | 7:15-23 | | 6:43-46; ~13:25-27 |
Los dos cimientos | The two foundations | 7:24-29 | | 6:47-49 |
# Señales y parábolas | Signs and parables
El siervo del centurión | The centurion’s servant | 8:5-13 | | 7:1-10; ~13:28-29 |
El hijo de la viuda de Naín | The widow’s son at Nain | | | 7:11-17 |
Los que quieren seguirlo | Those who want to follow him | 8:18-22 | | 9:57-62 |
Calma la tempestad | He calms the storm | 8:23-27 | 4:35-41 | 8:22-25 |
Los endemoniados del otro lado del lago | The demon-possessed men across the lake | 8:28-34 | 5:1-20 | 8:26-39 |
La hija de Jairo y la mujer que tocó su manto | Jairus’ daughter and the woman who touched his cloak | 9:18-26 | 5:21-43 | 8:40-56 |
Dos ciegos y un mudo | Two blind men and a mute man | 9:27-34 | | |
«La mies es mucha» | “The harvest is plentiful” | 9:35-38 | ~6:34 | ~10:2 |
Envía a los doce | He sends out the twelve | 10:5-15 | 6:7-13 | 9:1-6 |
Habrá persecución | Persecution will come | 10:16-25 | ~13:9-13 | ~12:11-12; ~21:12-19 | ~15:18-21
A quién temer | Whom to fear | 10:26-33 | | ~12:2-9 |
No paz, sino espada | Not peace, but a sword | 10:34-39 | | ~12:51-53; ~14:25-27 | ~12:25
Quien los recibe a ustedes | Whoever receives you | 10:40-42; 11:1 | ~9:41 | ~10:16 | ~13:20
La pregunta de Juan el Bautista | John the Baptist’s question | 11:2-19 | | 7:18-35 |
Ayes sobre las ciudades | Woes on the towns | 11:20-24 | | ~10:13-15 |
«Vengan a mí los cansados» | “Come to me, you who are weary” | 11:25-30 | | ~10:21-22 |
La mujer que lloró a sus pies | The woman who wept at his feet | | | 7:36-50 |
Las mujeres que lo acompañaban | The women who went with him | | | 8:1-3 |
Lo acusan de obrar por Beelzebú | They accuse him of working through Beelzebul | 12:22-37 | 3:20-30 | ~11:14-23; ~12:10 |
La señal de Jonás | The sign of Jonah | 12:38-42 | | ~11:29-32 |
El espíritu impuro que vuelve | The unclean spirit that returns | 12:43-45 | | ~11:24-26 |
La verdadera familia de Jesús | Jesus’ true family | 12:46-50 | 3:31-35 | 8:19-21 |
El sembrador | The sower | 13:1-23 | 4:1-20 | 8:4-15; ~10:23-24 |
La lámpara y la medida | The lamp and the measure | ~5:15; ~13:12 | 4:21-25 | 8:16-18 |
La semilla que crece sola | The seed that grows by itself | | 4:26-29 | |
El trigo y la cizaña | The wheat and the weeds | 13:24-30; 13:36-43 | | |
La mostaza y la levadura | The mustard seed and the yeast | 13:31-35 | 4:30-34 | ~13:18-21 |
El tesoro, la perla y la red | The treasure, the pearl and the net | 13:44-52 | | |
Lo rechazan en Nazaret | Nazareth rejects him | 13:53-58 | 6:1-6 | 4:16-30 | ~4:44
La muerte de Juan el Bautista | The death of John the Baptist | 14:1-12 | 6:14-29 | 9:7-9 |
Alimenta a cinco mil | He feeds five thousand | 14:13-21 | 6:30-44 | 9:10-17 | 6:1-15
Camina sobre el mar | He walks on the sea | 14:22-33 | 6:45-52 | | 6:16-21
Sana a muchos en Genesaret | He heals many at Gennesaret | 14:34-36 | 6:53-56 | |
El pan de vida | The bread of life | | | | 6:22-71
Lo que hace impura a una persona | What makes a person unclean | 15:1-20 | 7:1-23 | |
La fe de una mujer extranjera | The faith of a foreign woman | 15:21-28 | 7:24-30 | |
Sana a un sordo y a muchos otros | He heals a deaf man and many others | 15:29-31 | 7:31-37 | |
Alimenta a cuatro mil | He feeds four thousand | 15:32-39 | 8:1-10 | |
Le piden una señal del cielo | They ask for a sign from heaven | 16:1-4 | 8:11-13 | ~12:54-56 |
La levadura de los fariseos | The yeast of the Pharisees | 16:5-12 | 8:14-21 | ~12:1 |
El ciego de Betsaida | The blind man at Bethsaida | | 8:22-26 | |
Pedro lo reconoce como el Cristo | Peter confesses him as the Christ | 16:13-20 | 8:27-30 | 9:18-21 | ~6:67-69
Primer anuncio de su muerte; tomar la cruz | He first foretells his death; taking up the cross | 16:21-28 | 8:31-38; 9:1 | 9:22-27 | ~12:25
La transfiguración | The transfiguration | 17:1-13 | 9:2-13 | 9:28-36 |
El muchacho que los discípulos no pudieron sanar | The boy the disciples could not heal | 17:14-21 | 9:14-29 | 9:37-43 |
Segundo anuncio de su muerte | He foretells his death again | 17:22-23 | 9:30-32 | 9:44-45 |
La moneda en la boca del pez | The coin in the fish’s mouth | 17:24-27 | | |
Quién es el mayor | Who is the greatest | 18:1-5 | 9:33-37 | 9:46-48 |
«El que no es contra nosotros» | “Whoever is not against us” | | 9:38-41 | 9:49-50 |
No hacer tropezar a otros | Causing others to stumble | 18:6-9 | 9:42-50 | ~17:1-2 |
La oveja perdida | The lost sheep | 18:10-14 | | ~15:3-7 |
Corregir y perdonar al hermano | Correcting and forgiving a brother | 18:15-22 | | ~17:3-4 |
El siervo que no quiso perdonar | The servant who would not forgive | 18:23-35 | | |
# Camino a Jerusalén | On the way to Jerusalem
Una aldea samaritana no lo recibe | A Samaritan village does not receive him | | | 9:51-56 |
En la fiesta de los tabernáculos | At the Feast of Tabernacles | | | | 7:1-52
La mujer sorprendida en adulterio | The woman caught in adultery | | | | 7:53; 8:1-11
La luz del mundo | The light of the world | | | | 8:12-59
El ciego de nacimiento | The man born blind | | | | 9:1-41
El buen pastor | The good shepherd | | | | 10:1-21
Envía a los setenta | He sends out the seventy | ~11:21-27 | | 10:1-24 |
El buen samaritano | The good Samaritan | ~22:35-40 | ~12:28-31 | 10:25-37 |
Marta y María | Martha and Mary | | | 10:38-42 |
Señor, enséñanos a orar | Lord, teach us to pray | ~6:9-13; ~7:7-11 | | 11:1-13 |
¿De dónde viene su poder? | Where does his power come from? | ~12:22-30; ~12:43-45 | ~3:22-27 | 11:14-28 |
Una generación que pide señales | A generation that asks for signs | ~12:38-42; ~6:22-23 | | 11:29-36 |
Ayes en casa de un fariseo | Woes at a Pharisee’s house | ~23:4-36 | | 11:37-54 |
Hablar de él sin miedo | Speaking of him without fear | ~10:26-33 | | 12:1-12 |
El rico necio y el afán | The rich fool and worry | ~6:19-21; ~6:25-34 | | 12:13-34 |
Los siervos que esperan a su señor | The servants who wait for their master | ~24:43-51 | | 12:35-48 |
Fuego en la tierra; entender este tiempo | Fire on the earth; understanding this time | ~10:34-36; ~16:2-3; ~5:25-26 | | 12:49-59 |
La higuera que no daba fruto | The fig tree without fruit | | | 13:1-9 |
La mujer encorvada | The woman who was bent over | | | 13:10-17 |
A qué se parece el Reino | What the Kingdom is like | ~13:31-33 | ~4:30-32 | 13:18-21 |
¿Son pocos los que se salvan? | Are only a few saved? | ~7:13-14; ~7:21-23; ~8:11-12 | | 13:22-30 |
Se lamenta por Jerusalén | He laments over Jerusalem | ~23:37-39 | | 13:31-35 |
En la fiesta de la dedicación | At the Feast of Dedication | | | | 10:22-42
Una comida en casa de un fariseo | A meal at a Pharisee’s house | | | 14:1-14 |
La gran cena | The great banquet | ~22:1-10 | | 14:15-24 |
Lo que cuesta seguirlo | The cost of following him | ~10:37-38; ~5:13 | ~9:50 | 14:25-35 |
La oveja, la moneda y el hijo perdido | The lost sheep, the lost coin and the lost son | ~18:12-14 | | 15:1-32 |
El administrador astuto | The shrewd manager | ~6:24; ~11:12-13; ~5:18; ~5:32 | ~10:11-12 | 16:1-18 |
El rico y Lázaro | The rich man and Lazarus | | | 16:19-31 |
Perdón, fe y servicio | Forgiveness, faith and service | ~18:6-7; ~18:21-22; ~17:20 | ~9:42 | 17:1-10 |
Resucita a Lázaro | He raises Lazarus | | | | 11:1-44
El concilio decide matarlo | The council decides to kill him | | | | 11:45-57
Diez leprosos | Ten lepers | | | 17:11-19 |
La venida del Reino | The coming of the Kingdom | ~24:26-28; ~24:37-41 | ~13:21-23 | 17:20-37 |
La viuda y el juez | The widow and the judge | | | 18:1-8 |
El fariseo y el publicano | The Pharisee and the tax collector | | | 18:9-14 |
El matrimonio y el divorcio | Marriage and divorce | 19:1-12 | 10:1-12 | |
Bendice a los niños | He blesses the children | 19:13-15 | 10:13-16 | 18:15-17 |
El joven rico | The rich young man | 19:16-30 | 10:17-31 | 18:18-30 |
Los obreros de la viña | The workers in the vineyard | 20:1-16 | | |
Tercer anuncio de su muerte | He foretells his death a third time | 20:17-19 | 10:32-34 | 18:31-34 |
Santiago y Juan piden los primeros puestos | James and John ask for the first places | 20:20-28 | 10:35-45 | ~22:24-27 |
Ciegos en Jericó | Blind men at Jericho | 20:29-34 | 10:46-52 | 18:35-43 |
Zaqueo | Zacchaeus | | | 19:1-10 |
Las diez minas | The ten minas | ~25:14-30 | | 19:11-27 |
# La última semana | The last week
María unge a Jesús en Betania | Mary anoints Jesus at Bethany | 26:6-13 | 14:3-9 | | 12:1-11
Entra en Jerusalén | He enters Jerusalem | 21:1-11 | 11:1-11 | 19:28-44 | 12:12-19
La higuera se seca | The fig tree withers | 21:18-22 | 11:12-14; 11:20-26 | |
Limpia el templo | He cleanses the temple | 21:12-17 | 11:15-19 | 19:45-48 | ~2:13-17
Unos griegos quieren verlo | Some Greeks want to see him | | | | 12:20-50
¿Con qué autoridad? | By what authority? | 21:23-27 | 11:27-33 | 20:1-8 |
Los dos hijos | The two sons | 21:28-32 | | |
Los labradores malvados | The wicked tenants | 21:33-46 | 12:1-12 | 20:9-19 |
La fiesta de bodas | The wedding feast | 22:1-14 | | ~14:16-24 |
El tributo a César | Paying taxes to Caesar | 22:15-22 | 12:13-17 | 20:20-26 |
Los saduceos y la resurrección | The Sadducees and the resurrection | 22:23-33 | 12:18-27 | 20:27-40 |
El mandamiento más importante | The greatest commandment | 22:34-40 | 12:28-34 | ~10:25-28 |
¿De quién es hijo el Cristo? | Whose son is the Christ? | 22:41-46 | 12:35-37 | 20:41-44 |
Contra los maestros de la ley y los fariseos | Against the scribes and the Pharisees | 23:1-36 | 12:38-40 | 20:45-47; ~11:39-52 |
«¡Jerusalén, Jerusalén!» | “Jerusalem, Jerusalem!” | 23:37-39 | | ~13:34-35 |
La ofrenda de la viuda | The widow’s offering | | 12:41-44 | 21:1-4 |
El templo será destruido; las primeras señales | The temple will be destroyed; the first signs | 24:1-14 | 13:1-13 | 21:5-19 |
La gran tribulación | The great tribulation | 24:15-28 | 13:14-23 | 21:20-24; ~17:23-24; ~17:37 |
La venida del Hijo del hombre | The coming of the Son of Man | 24:29-31 | 13:24-27 | 21:25-28 |
La higuera; nadie sabe el día | The fig tree; no one knows the day | 24:32-41 | 13:28-32 | 21:29-33; ~17:26-35 |
Velen | Keep watch | 24:42-51 | 13:33-37 | 21:34-38; ~12:39-46 |
Las diez vírgenes | The ten virgins | 25:1-13 | | |
Los talentos | The talents | 25:14-30 | | ~19:11-27 |
Las ovejas y los cabritos | The sheep and the goats | 25:31-46 | | |
Judas acuerda entregarlo | Judas agrees to betray him | 26:1-5; 26:14-16 | 14:1-2; 14:10-11 | 22:1-6 |
Preparan la Pascua | They prepare the Passover | 26:17-19 | 14:12-16 | 22:7-13 |
Lava los pies de sus discípulos | He washes his disciples’ feet | | | | 13:1-20
Anuncia que uno lo entregará | He says that one of them will betray him | 26:20-25 | 14:17-21 | 22:14; 22:21-23 | 13:21-30
La cena del Señor | The Lord’s Supper | 26:26-29 | 14:22-25 | 22:15-20 |
El mayor es el que sirve | The greatest is the one who serves | ~20:25-28 | ~10:42-45 | 22:24-30 |
Anuncia que Pedro lo negará | He says that Peter will deny him | 26:30-35 | 14:26-31 | 22:31-38 | 13:31-38
El camino, la verdad y la vida | The way, the truth and the life | | | | 14:1-31
La vid y las ramas | The vine and the branches | | | | 15:1-17
El mundo los odiará; vendrá el Consolador | The world will hate you; the Comforter will come | | | | 15:18-27; 16:1-15
La tristeza se volverá alegría | Sorrow will turn to joy | | | | 16:16-33
Ora por los suyos | He prays for his own | | | | 17:1-26
Getsemaní | Gethsemane | 26:36-46 | 14:32-42 | 22:39-46 |
Lo arrestan | He is arrested | 26:47-56 | 14:43-52 | 22:47-53 | 18:1-11
Ante el concilio | Before the council | 26:57-68 | 14:53-65 | 22:54; 22:63-71 | 18:12-14; 18:19-24
Pedro lo niega | Peter denies him | 26:69-75 | 14:66-72 | 22:55-62 | 18:15-18; 18:25-27
La muerte de Judas | The death of Judas | 27:3-10 | | |
Ante Pilato | Before Pilate | 27:1-2; 27:11-14 | 15:1-5 | 23:1-7 | 18:28-38
Ante Herodes | Before Herod | | | 23:8-12 |
Barrabás libre, Jesús condenado | Barabbas released, Jesus condemned | 27:15-26 | 15:6-15 | 23:13-25 | 18:39-40; 19:1-16
Los soldados se burlan | The soldiers mock him | 27:27-31 | 15:16-20 | | ~19:2-3
La crucifixión | The crucifixion | 27:32-44 | 15:21-32 | 23:26-43 | 19:17-27
Jesús muere | Jesus dies | 27:45-56 | 15:33-41 | 23:44-49 | 19:28-37
Lo sepultan | He is buried | 27:57-61 | 15:42-47 | 23:50-56 | 19:38-42
La guardia en el sepulcro | The guard at the tomb | 27:62-66 | | |
# La resurrección | The resurrection
El sepulcro vacío | The empty tomb | 28:1-8 | 16:1-8 | 24:1-12 | 20:1-10
Se aparece a María Magdalena y a las mujeres | He appears to Mary Magdalene and the women | 28:9-10 | 16:9-11 | | 20:11-18
El informe de los guardias | The guards’ report | 28:11-15 | | |
En el camino a Emaús | On the road to Emmaus | | 16:12-13 | 24:13-35 |
Se aparece a los discípulos | He appears to the disciples | | 16:14 | 24:36-49 | 20:19-23
Tomás | Thomas | | | | 20:24-31
Junto al mar de Tiberias | By the Sea of Tiberias | | | | 21:1-25
«Vayan a todas las naciones» | “Go to all nations” | 28:16-20 | 16:15-18 | ~24:46-49 |
Sube al cielo | He goes up to heaven | | 16:19-20 | 24:50-53 |
`
export interface Seg { a: number; z: number; other: boolean }
export interface Event { id: number; part: number; es: string; en: string; at: [Seg[], Seg[], Seg[], Seg[]] }
export const PARTS: [es: string, en: string][] = []
export const EVENTS: Event[] = []
for (const line of TABLE.trim().split('\n')) {
  if (line[0] === '#') { PARTS.push(line.slice(1).split('|').map((x) => x.trim()) as [string, string]); continue }
  const [es, en, ...cols] = line.split('|').map((x) => x.trim())
  const at = [0, 1, 2, 3].map((g) => (cols[g] ?? '').split(';').filter((x) => x.trim()).map((x): Seg => {
    const m = x.trim().match(/^(~?)(\d+):(\d+)(?:-(\d+))?$/)
    if (!m) throw new Error(`Cita mal escrita en «${es}»: ${x}`)
    return { a: vid(40 + g, +m[2]!, +m[3]!), z: vid(40 + g, +m[2]!, +(m[4] ?? m[3]!)), other: !!m[1] }
  })) as Event['at']
  EVENTS.push({ id: EVENTS.length + 1, part: PARTS.length - 1, es: es!, en: en!, at })
}
export const isGospel = (b: number) => b >= 40 && b <= 43
export const SHORT: Record<Lang, string[]> = { es: ['Mt', 'Mr', 'Lc', 'Jn'], en: ['Mt', 'Mk', 'Lk', 'Jn'] }
/** El relato en el que un versículo tiene su sitio. */
export const eventAt = (id: number) => EVENTS.find((e) => e.at.some((g) => g.some((s) => !s.other && s.a <= id && s.z >= id)))
