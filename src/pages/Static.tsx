import { For, Show } from 'solid-js'
import { t } from '../lib/i18n'
import { prefs, VERSIONS } from '../lib/prefs'

export const NotFound = () => (
  <div class="empty"><h1>{t('not_found')}</h1><p class="dim">{t('not_found_sub')}</p><a class="btn main" href="/">{t('home')}</a></div>
)
const Out = (p: { href: string; children: any }) => <a href={p.href} target="_blank" rel="noopener">{p.children}</a>

const LICENSE: Record<string, string> = { 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/', 'CC BY 3.0 BR': 'https://creativecommons.org/licenses/by/3.0/br/' }
const es = () => prefs.lang === 'es'
export function About() {
  return (
    <main class="page narrow prose">
      <Show when={prefs.lang === 'es'} fallback={<>
        <h1>About Berea</h1>
        <p>The Bereans “examined the Scriptures every day” (<a class="ref" data-ref="44017011-44017011" href="/biblia/acts/17/11">Acts 17:11</a>). This site is a place to do that together.</p>
        <h2>Privacy</h2>
        <p>You can read and study without an account: your highlights, notes and preferences stay in your browser. If you sign in with Google we store your name, an identifier from Google, what you post and your personal study, so it follows you across devices. We do not store your email or photo, use trackers or show ads. You can delete your account and everything in it from your profile.</p>
        <p>What is written in a private group is read only by its members. It is stored on our server without end-to-end encryption, and if a member reports a message, moderators can see that message. Reading reminders go to your own calendar; Berea sends you nothing.</p>
        <h2>Living together</h2>
        <p>Speak with grace, back what you teach with Scripture, and respect those who see things differently. Any post can be reported; when several people do so it is hidden until a moderator reviews it. What the community shares is each author’s opinion.</p>
        <h2>Sources and licenses</h2>
      </>}>
        <h1>Acerca de Berea</h1>
        <p>Los de Berea «escudriñaban cada día las Escrituras» (<a class="ref" data-ref="44017011-44017011" href="/biblia/hechos/17/11">Hechos 17:11</a>). Este sitio es un lugar para hacerlo juntos.</p>
        <h2>Privacidad</h2>
        <p>Puedes leer y estudiar sin cuenta: tus subrayados, notas y preferencias se quedan en tu navegador. Si entras con Google guardamos tu nombre, un identificador de Google, lo que publiques y tu estudio personal, para que te acompañe en otros dispositivos. No guardamos tu correo ni tu foto, no usamos rastreadores y no hay publicidad. Puedes eliminar tu cuenta y todo su contenido desde tu perfil.</p>
        <p>Lo que se escribe en un grupo privado solo lo leen sus miembros. Se guarda en nuestro servidor sin cifrado de extremo a extremo y, si un miembro denuncia un mensaje, los moderadores pueden ver ese mensaje. Los recordatorios de lectura van a tu propio calendario: Berea no te envía nada.</p>
        <h2>Convivencia</h2>
        <p>Habla con gracia, apoya en la Escritura lo que enseñes y respeta a quien lo ve distinto. Cualquier aporte se puede denunciar; si varias personas lo hacen, se oculta hasta que lo revise un moderador. Lo que comparte la comunidad es opinión de cada autor.</p>
        <h2>Fuentes y licencias</h2>
      </Show>
      <p>{es() ? 'Los textos bíblicos vienen de' : 'The Bible texts come from'} <Out href="https://ebible.org">eBible.org</Out>. {es() ? 'De dominio público' : 'In the public domain'}: {VERSIONS.filter((v) => !v.by).map((v) => v.name).join(', ')}.</p>
      <ul>
        <For each={VERSIONS.filter((v) => v.by && v.lang !== 'orig' && v.lang !== 'roman')}>{(v) => <li><b>{v.name}</b> {v.by!.split(/, (?=CC )/)[0]}, <Out href={LICENSE[v.by!.match(/CC .*/)![0]]!}>{v.by!.match(/CC .*/)![0]}</Out></li>}</For>
        <li>{es() ? 'Hebreo, griego, romanización, sentidos breves, gramática, diferencias entre ediciones griegas, versículos de cada persona y diccionario de Abbott-Smith (1922)' : 'Hebrew, Greek, romanization, short meanings, grammar, differences between Greek editions, verses for each person and Abbott-Smith’s dictionary (1922)'}: <Out href="https://www.STEPBible.org">STEP Bible</Out> (Tyndale House, Cambridge), <Out href="https://github.com/STEPBible/STEPBible-Data">STEPBible-Data</Out>, <Out href={LICENSE['CC BY 4.0']!}>CC BY 4.0</Out>. {es() ? 'Hemos adaptado el formato y revisado sentidos en español.' : 'We adapted the format and revised some Spanish meanings.'}</li>
        <li>{es() ? 'Orígenes y definiciones de palabras: diccionarios de James Strong (1890), edición digital de' : 'Word origins and definitions: James Strong’s dictionaries (1890), digital edition by'} <Out href="https://openscriptures.org">Open Scriptures</Out>, <Out href={LICENSE['CC BY-SA 4.0']!}>CC BY-SA</Out>. {es() ? 'Traducción de los orígenes al español: Berea, con la misma licencia.' : 'Spanish translation of the origins: Berea, under the same license.'}</li>
        <li>{es() ? 'Diccionario hebreo: Brown-Driver-Briggs (1906), edición de' : 'Hebrew dictionary: Brown-Driver-Briggs (1906), edition by'} <Out href="https://github.com/openscriptures/HebrewLexicon">Open Scriptures Hebrew Bible Project</Out>, <Out href={LICENSE['CC BY 4.0']!}>CC BY 4.0</Out>. {es() ? 'Hemos adaptado el formato y la numeración de las citas.' : 'We adapted the format and the numbering of the references.'}</li>
        <li>{es() ? 'Comentarios clásicos, de dominio público: Jamieson, Fausset y Brown (1871) y Matthew Henry (1706-1714), en la edición digital de' : 'Classic commentaries, in the public domain: Jamieson, Fausset and Brown (1871) and Matthew Henry (1706-1714), in the digital edition by'} <Out href="https://bible.helloao.org">Free Use Bible API</Out>. {es() ? 'Hemos corregido letras dañadas y enlazado las citas.' : 'We fixed damaged letters and linked the references.'}</li>
        <li>{es() ? 'Referencias cruzadas' : 'Cross references'}: <Out href="https://www.openbible.info/labs/cross-references/">OpenBible.info</Out>, <Out href="https://creativecommons.org/licenses/by/4.0/">CC BY</Out>.</li>
        <li>{es() ? 'Fechas de los reyes de Judá e Israel: cronología de E. R. Thiele, The Mysterious Numbers of the Hebrew Kings (1951).' : 'Dates of the kings of Judah and Israel: chronology of E. R. Thiele, The Mysterious Numbers of the Hebrew Kings (1951).'}</li>
        <li>{es() ? 'Lugares de los mapas, con su ubicación y sus versículos' : 'Places on the maps, with their location and verses'}: <Out href="https://www.openbible.info/geo/">OpenBible.info</Out>, <Out href={LICENSE['CC BY 4.0']!}>CC BY 4.0</Out>. {es() ? 'Hemos añadido los nombres en español, unido lugares repetidos y resumido la certeza de cada ubicación.' : 'We added the Spanish names, merged repeated places and summarised how certain each location is.'}</li>
        <li>{es() ? 'Costas, lagos y ríos' : 'Coasts, lakes and rivers'}: <Out href="https://www.naturalearthdata.com">Natural Earth</Out>, {es() ? 'dominio público' : 'public domain'}. {es() ? 'Relieve' : 'Relief'}: <Out href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</Out>, {es() ? 'con datos de SRTM y GMTED2010 (cortesía del U.S. Geological Survey), ETOPO1 (U.S. National Oceanic and Atmospheric Administration) y EU-DEM (producido con datos e información de Copernicus, financiados por la Unión Europea).' : 'with SRTM and GMTED2010 data courtesy of the U.S. Geological Survey, ETOPO1 from the U.S. National Oceanic and Atmospheric Administration, and EU-DEM (produced using Copernicus data and information funded by the European Union).'}</li>
        <li>{es() ? 'Evangelios en paralelo, alusiones de Apocalipsis y resúmenes de las posturas sobre el fin de los tiempos, planes de lectura, recorridos de los mapas y parentescos del Árbol de la Vida: tablas y textos de Berea. Cada resumen cita sus obras.' : 'Parallel gospels, allusions in Revelation and summaries of the views on the end times, reading plans, journeys on the maps and family ties in the Tree of Life: tables and texts by Berea. Each summary cites its works.'}</li>
      </ul>
      <p>{es() ? 'Solo se ha adaptado el formato de las versiones y se ha llevado su numeración a la más extendida, para que un mismo versículo coincida en todas. Los textos con licencia CC BY-SA se pueden volver a compartir con la misma licencia.' : 'Only the format of the versions has been adapted, and their numbering brought to the most common one so that the same verse matches in all of them. CC BY-SA texts may be shared again under the same license.'}</p>
      <p>{es() ? 'Otras versiones muy conocidas, como la Reina-Valera 1960, la NVI o la LBLA, tienen derechos reservados y solo podrían incluirse con permiso de sus editoriales.' : 'Other well-known versions, such as the NIV, ESV or NASB, are under copyright and could only be included with their publishers’ permission.'}</p>
    </main>
  )
}
