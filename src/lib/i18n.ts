import { prefs } from './prefs'
import type { PostType } from '../../shared/types'

const es = {
  home: 'Inicio', bible: 'Biblia', community: 'Comunidad', study: 'Mi estudio',
  login: 'Entrar', logout: 'Cerrar sesión', close: 'Cerrar', cancel: 'Cancelar', save: 'Guardar', delete: 'Eliminar', edit: 'Editar', back: 'Volver', more: 'Ver más', all: 'Todo', loading: 'Cargando…', retry: 'Reintentar', send: 'Publicar', undo: 'Deshacer', done: 'Listo',
  tagline: 'La Biblia, juntos.', seo_home: 'Berea: la Biblia en línea para leer y estudiar en comunidad',
  hero_sub: 'Lee, subraya y estudia la Palabra como en tu propia Biblia, y descubre lo que otros han aprendido en cada versículo.',
  open_bible: 'Abrir la Biblia', continue_at: 'Continuar en {x}',
  daily: 'Versículo de hoy', daily_share: 'Escribir mi reflexión', daily_n: '{n} personas lo comentan', daily_n1: '1 persona lo comenta', my_bible: 'Mi Biblia',
  q_idea: '¿Qué te habló hoy la Palabra?', q_question: '¿Qué te gustaría entender mejor?', q_testimony: '¿Qué ha hecho Dios en tu vida?', q_revelation: '¿Qué te mostró Dios en su Palabra?', q_long: 'Enseñanza', q_unlink: 'Quitar el pasaje',
  sort_ask: 'Preguntas', hot: 'De qué se habla', asks: 'Esperan respuesta', live: 'La Biblia viva', live_sub: 'Los libros se encienden donde la comunidad está hablando.', join_us: 'Entra para responder, dar amén y publicar.',
  start_title: 'Todavía no hay aportes aquí. Empieza tú la conversación:', start_testimony: '¿Qué versículo te sostuvo en un momento difícil?', start_question: '¿Qué pasaje te cuesta entender?', start_idea: '¿Qué descubriste leyendo esta semana?', recent: 'Lo último de la comunidad',
  search: 'Buscar', search_ph: 'Busca una cita, palabra o frase', search_hint: 'Prueba con «Juan 3:16», «salmo 23» o «no temas». Usa comillas para buscar una frase exacta.', go_to: 'Ir a {x}',
  in_bible: 'En la Biblia', in_community: 'En la comunidad', results: '{n} resultados', result: '1 resultado', no_results: 'No encontramos nada con esas palabras. Revisa la ortografía o prueba con menos palabras.', ot: 'Antiguo Testamento', nt: 'Nuevo Testamento', first_n: 'Se muestran los primeros {n}.',
  prev_page: 'Página anterior', next_page: 'Página siguiente', prev_ch: 'Capítulo anterior', next_ch: 'Capítulo siguiente', choose_passage: 'Elegir pasaje', choose_book: 'Elige un libro', choose_ch: 'Elige el capítulo', page: 'Página', of: 'de',
  version: 'Versión', ver_choose: 'Elige una versión', ver_search: 'Busca un idioma o una versión', ver_none: 'No tenemos una versión con ese nombre.', ver_orig: 'Idiomas originales', cmp_add: 'Añadir versión', cmp_drop: 'Quitar {x}', cmp_read: 'Leer en esta versión', cmp_absent: 'Esta versión no incluye el versículo.', search_in: 'Buscar en {x}', reading: 'Lectura', text_size: 'Tamaño de letra', theme: 'Apariencia', auto: 'Automático', light: 'Claro', dark: 'Oscuro', language: 'Idioma',
  view: 'Vista', view_book: 'Libro', view_scroll: 'Continua', columns: 'Columnas', layout: 'Texto', layout_verse: 'Un versículo por línea', layout_para: 'En párrafos', motion: 'Paso de página', motion_full: 'Realista', motion_simple: 'Sencillo', motion_none: 'Sin animación',
  listen: 'Escuchar', stop: 'Detener', no_voice: 'Este dispositivo no tiene una voz para leer en este idioma.',
  ribbon_here: 'Poner el marcapáginas aquí', ribbon_go: 'Ir al marcapáginas: {x}', ribbon_set: 'Marcapáginas puesto en {x}',
  highlight: 'Subrayar', c1: 'Amarillo', c2: 'Verde', c3: 'Azul', c4: 'Rosa', c5: 'Naranja', no_color: 'Quitar color', draw: 'Herramientas de subrayado', eraser: 'Borrador', undo_hl: 'Deshacer el último trazo', hint_pen: 'Arrastra sobre las palabras que quieras subrayar', hint_erase: 'Pasa sobre lo subrayado para borrarlo', hint_read: 'Toca un versículo para estudiarlo',
  pg_hl: '{n} subrayados', pg_hl1: '1 subrayado', pg_note: '{n} notas', pg_note1: '1 nota', pg_link: '{n} conexiones', pg_link1: '1 conexión',
  note: 'Nota', connect: 'Conectar', copy: 'Copiar', share: 'Compartir', study_verse: 'Estudiar', copied: 'Copiado', copied_link: 'Enlace copiado',
  tab_community: 'Comunidad', tab_refs: 'Referencias', tab_compare: 'Comparar', tab_words: 'Palabras', tab_note: 'Mi nota',
  scope_verse: 'Este versículo', scope_ch: 'Capítulo {n}', scope_book: 'Todo {x}',
  empty_passage: 'Nadie ha comentado este pasaje todavía. Lo que escribas ayudará a quien venga después.', quick_ph: '¿Qué ves en {x}?', write_longer: 'Escribir algo más completo',
  about_this: 'Sobre este pasaje', cites_this: 'Lo citan',
  my_links: 'Mis conexiones', com_links: 'Conexiones de la comunidad', refs_related: 'Pasajes relacionados', refs_none: 'No hay referencias registradas para este versículo.', connect_other: 'Conectar con otro versículo',
  linking: 'Conectar {x} con…', linking_hint: 'Toca otro versículo o escribe la cita', link_ph: 'Ej.: Romanos 5:8', link_title: 'Conectar versículos', link_why: '¿Qué los une? (opcional)', link_public: 'Compartir con la comunidad', link_public_hint: 'Otros la verán al estudiar cualquiera de los dos versículos.', link_saved: 'Conexión guardada', link_same: 'Elige un versículo distinto.', bad_ref: 'No reconocemos esa cita. Escríbela como «Romanos 5:8».',
  note_ph: 'Escribe aquí tu nota. Solo tú la ves.', note_saved: 'Guardado', note_private: 'Privada. Si escribes citas como «Juan 3:16», se convierten en enlaces.',
  words_he: 'El hebreo se lee de derecha a izquierda. Toca una palabra para conocer su origen.', words_el: 'El versículo tal como se escribió en griego. Toca una palabra para conocer su origen.', words_none: 'No hay datos de palabras para este versículo.', word_n: 'Aparece {n} veces', word_n1: 'Aparece 1 vez', word_as: 'Cómo se tradujo', word_origin: 'Origen', word_family: 'Emparentadas', word_care: 'El origen ilumina una palabra, pero su sentido lo da cada pasaje.', word_en_only: 'En inglés:', word_def: 'Definición de Strong (en inglés)', word_ok: 'Verificada', word_wait: 'Sin verificar', word_wait_hint: 'La verás marcada como «Sin verificar» hasta que un moderador la revise.', word_where: 'Dónde aparece', word_teach: 'Explicar esta palabra', word_community: 'Lo que enseña la comunidad', word_empty: 'Aún no hay explicaciones de esta palabra.', hebrew: 'hebreo', greek: 'griego', all_words: 'Todas las palabras',
  guest_saved: 'Guardado en este dispositivo. Entra con tu cuenta para tenerlo en todos.',
  back_to: 'Volver a {x}', tip_refs: 'Referencias', tip_open: 'Estudiar este versículo', tip_go: 'Ir al pasaje', tip_n: '{n} aportes de la comunidad', tip_n1: '1 aporte de la comunidad',
  feed_title: 'Comunidad', feed_sub: 'Enseñanzas, testimonios y preguntas de personas que estudian la Biblia.', new_post: 'Compartir', sort_new: 'Recientes', sort_top: 'Más valorados', any_book: 'Todos los libros', feed_empty: 'Aún no hay aportes aquí. ¿Quieres escribir el primero?', feed_search: 'Buscar en la comunidad',
  amen: 'Amén', amened: 'Amén dado', replies: '{n} respuestas', reply1: '1 respuesta', reply: 'Responder', save_post: 'Guardar', saved_post: 'Guardado', report: 'Denunciar', reported: 'Gracias. Un moderador lo revisará.', report_title: 'Denunciar contenido', report_why: '¿Qué ocurre con este contenido?', report_send: 'Enviar denuncia', edited: 'editado', read_all: 'Leer completo', options: 'Opciones',
  comments: 'Respuestas', comment_ph: 'Escribe una respuesta…', no_comments: 'Todavía no hay respuestas.', delete_post_q: '¿Eliminar este aporte? También se borrarán sus respuestas.', delete_comment_q: '¿Eliminar esta respuesta?', deleted: 'Eliminado',
  compose_title: '¿Qué quieres compartir?', compose_edit: 'Editar aporte', f_title: 'Título', f_title_opt: 'Título (opcional)', f_body: 'Texto', f_word: 'Palabra que explicas', f_word_ph: 'Ej.: ágape, gracia, shalom', f_passage: 'Pasaje principal', f_passage_ph: 'Ej.: Juan 3:16', f_passage_opt: 'Pasaje principal (opcional)', body_ph: 'Escribe con tus palabras. Si citas un versículo, como Juan 3:16, los lectores podrán verlo sin salir de tu texto.', insert_ref: 'Insertar cita', detected: 'Citas detectadas', detected_hint: 'Tu aporte aparecerá junto a estos pasajes en la Biblia.', bold: 'Negrita', heading: 'Subtítulo', quote: 'Cita', list: 'Lista', draft_saved: 'Borrador guardado en este dispositivo', published: 'Publicado',
  mine_hl: 'Subrayados', mine_notes: 'Notas', mine_links: 'Conexiones', mine_posts: 'Mis aportes', mine_saved: 'Guardados', mine_empty_hl: 'Aún no has subrayado nada. En la Biblia, pulsa «Subrayar» y arrastra sobre las palabras.', mine_empty_notes: 'Aún no tienes notas. En la Biblia, toca un versículo y elige «Nota».', mine_empty_links: 'Aún no tienes conexiones. En la Biblia, toca un versículo y elige «Conectar».', mine_empty_posts: 'Aún no has compartido nada.', mine_empty_saved: 'Aún no has guardado aportes de otras personas.', sync_on: 'Tu estudio se guarda en tu cuenta.', sync_off: 'Tu estudio está solo en este dispositivo.', export: 'Descargar mis notas',
  login_title: 'Entra para continuar', login_sub: 'Puedes leer y estudiar sin cuenta. Para participar en la comunidad y llevar tu estudio a otros dispositivos necesitas entrar.', login_google: 'Continuar con Google', login_off: 'El acceso con Google aún no está configurado en este sitio.', login_failed: 'No se pudo completar el acceso. Inténtalo otra vez.', login_privacy: 'Solo guardamos tu nombre. Ni tu correo ni tu foto.', dev_login: 'Acceso de prueba (solo local)', name: 'Nombre',
  notices: 'Avisos', notices_empty: 'Cuando alguien responda a tus aportes, lo verás aquí.', notice_reply: '{x} respondió en',
  profile: 'Mi perfil', bio: 'Sobre ti', bio_ph: 'Opcional. Por ejemplo, tu iglesia o lo que te gusta estudiar.', member_since: 'Desde {x}', n_posts: '{n} aportes', n_posts1: '1 aporte', delete_account: 'Eliminar mi cuenta', delete_account_q: 'Se borrarán tu cuenta, tus aportes, tus respuestas y tu estudio guardado en el servidor. No se puede deshacer.', profile_saved: 'Perfil actualizado', moderator: 'Moderador',
  about: 'Acerca de', mod: 'Moderación', mod_empty: 'No hay nada pendiente.', mod_words: 'Palabras por verificar', mod_words_hint: 'Comprueba el origen y las citas antes de aprobar. Una palabra aprobada aparece primero y con la etiqueta «Verificada».', mod_reported: 'Denuncias', mod_check: 'Verificar', mod_uncheck: 'Quitar verificación', mod_skip: 'Dejar sin verificar', mod_keep: 'Está bien', mod_remove: 'Eliminar', mod_ban: 'Bloquear a la persona', mod_ban_q: '¿Bloquear a {x}? No podrá volver a entrar y se ocultará todo lo que publicó.', mod_hidden: 'Oculto', mod_reports: '{n} denuncias',
  c_color: 'Color', holy_bible: 'Santa Biblia',
  account: 'Cuenta', settings: 'Ajustes', chapter: 'Capítulo', verse: 'versículo', offline: 'No se pudo cargar. Revisa tu conexión.', not_found: 'Esta página no existe', not_found_sub: 'Puede que el enlace esté incompleto o que el contenido se haya eliminado.',
  e_login: 'Necesitas entrar para hacer esto.', e_slow_down: 'Vas muy rápido. Espera un momento e inténtalo otra vez.', e_too_long: 'El texto es demasiado largo.', e_too_short: 'Escribe un poco más.', e_need_passage: 'Elige el pasaje que comentas.', e_not_found: 'Ese contenido ya no existe.', e_banned: 'Esta cuenta está bloqueada.', e_server: 'Algo falló de nuestro lado. Inténtalo otra vez.', e_network: 'Sin conexión. Inténtalo cuando vuelva.', e_invalid: 'Revisa los datos e inténtalo otra vez.',
}
export type Key = keyof typeof es
const en: Record<Key, string> = {
  home: 'Home', bible: 'Bible', community: 'Community', study: 'My study',
  login: 'Sign in', logout: 'Sign out', close: 'Close', cancel: 'Cancel', save: 'Save', delete: 'Delete', edit: 'Edit', back: 'Back', more: 'See more', all: 'All', loading: 'Loading…', retry: 'Try again', send: 'Post', undo: 'Undo', done: 'Done',
  tagline: 'The Bible, together.', seo_home: 'Berea: read and study the Bible online, together',
  hero_sub: 'Read, highlight and study the Word as you would in your own Bible, and see what others have learned in every verse.',
  open_bible: 'Open the Bible', continue_at: 'Continue in {x}',
  daily: 'Verse for today', daily_share: 'Write my reflection', daily_n: '{n} people are talking about it', daily_n1: '1 person is talking about it', my_bible: 'My Bible',
  q_idea: 'What did the Word say to you today?', q_question: 'What would you like to understand better?', q_testimony: 'What has God done in your life?', q_revelation: 'What did God show you in his Word?', q_long: 'Teaching', q_unlink: 'Remove passage',
  sort_ask: 'Questions', hot: 'What people are discussing', asks: 'Waiting for an answer', live: 'The living Bible', live_sub: 'Books light up where the community is talking.', join_us: 'Sign in to reply, say amen and post.',
  start_title: 'Nothing here yet. Start the conversation:', start_testimony: 'Which verse held you up in a hard moment?', start_question: 'Which passage is hard for you to understand?', start_idea: 'What did you discover reading this week?', recent: 'Latest from the community',
  search: 'Search', search_ph: 'Search a reference, word or phrase', search_hint: 'Try “John 3:16”, “psalm 23” or “fear not”. Use quotes for an exact phrase.', go_to: 'Go to {x}',
  in_bible: 'In the Bible', in_community: 'In the community', results: '{n} results', result: '1 result', no_results: 'We found nothing with those words. Check the spelling or try fewer words.', ot: 'Old Testament', nt: 'New Testament', first_n: 'Showing the first {n}.',
  prev_page: 'Previous page', next_page: 'Next page', prev_ch: 'Previous chapter', next_ch: 'Next chapter', choose_passage: 'Choose passage', choose_book: 'Choose a book', choose_ch: 'Choose the chapter', page: 'Page', of: 'of',
  version: 'Version', ver_choose: 'Choose a version', ver_search: 'Search a language or version', ver_none: 'We don’t have a version by that name.', ver_orig: 'Original languages', cmp_add: 'Add a version', cmp_drop: 'Remove {x}', cmp_read: 'Read in this version', cmp_absent: 'This version does not include the verse.', search_in: 'Search in {x}', reading: 'Reading', text_size: 'Text size', theme: 'Appearance', auto: 'Automatic', light: 'Light', dark: 'Dark', language: 'Language',
  view: 'View', view_book: 'Book', view_scroll: 'Continuous', columns: 'Columns', layout: 'Text', layout_verse: 'One verse per line', layout_para: 'In paragraphs', motion: 'Page turn', motion_full: 'Realistic', motion_simple: 'Simple', motion_none: 'No animation',
  listen: 'Listen', stop: 'Stop', no_voice: 'This device has no voice to read in this language.',
  ribbon_here: 'Place the ribbon here', ribbon_go: 'Go to the ribbon: {x}', ribbon_set: 'Ribbon placed at {x}',
  highlight: 'Highlight', c1: 'Yellow', c2: 'Green', c3: 'Blue', c4: 'Pink', c5: 'Orange', no_color: 'Remove color', draw: 'Highlighting tools', eraser: 'Eraser', undo_hl: 'Undo last stroke', hint_pen: 'Drag over the words you want to highlight', hint_erase: 'Go over a highlight to erase it', hint_read: 'Tap a verse to study it',
  pg_hl: '{n} highlights', pg_hl1: '1 highlight', pg_note: '{n} notes', pg_note1: '1 note', pg_link: '{n} connections', pg_link1: '1 connection',
  note: 'Note', connect: 'Connect', copy: 'Copy', share: 'Share', study_verse: 'Study', copied: 'Copied', copied_link: 'Link copied',
  tab_community: 'Community', tab_refs: 'References', tab_compare: 'Compare', tab_words: 'Words', tab_note: 'My note',
  scope_verse: 'This verse', scope_ch: 'Chapter {n}', scope_book: 'All of {x}',
  empty_passage: 'Nobody has commented on this passage yet. What you write will help whoever comes next.', quick_ph: 'What do you see in {x}?', write_longer: 'Write something longer',
  about_this: 'About this passage', cites_this: 'Citing it',
  my_links: 'My connections', com_links: 'Community connections', refs_related: 'Related passages', refs_none: 'There are no references recorded for this verse.', connect_other: 'Connect to another verse',
  linking: 'Connect {x} to…', linking_hint: 'Tap another verse or type the reference', link_ph: 'E.g. Romans 5:8', link_title: 'Connect verses', link_why: 'What ties them together? (optional)', link_public: 'Share with the community', link_public_hint: 'Others will see it when studying either verse.', link_saved: 'Connection saved', link_same: 'Choose a different verse.', bad_ref: 'We don’t recognize that reference. Write it like “Romans 5:8”.',
  note_ph: 'Write your note here. Only you can see it.', note_saved: 'Saved', note_private: 'Private. References like “John 3:16” become links.',
  words_he: 'Hebrew reads from right to left. Tap a word to learn where it comes from.', words_el: 'The verse as it was written in Greek. Tap a word to learn where it comes from.', words_none: 'There is no word data for this verse.', word_n: 'Appears {n} times', word_n1: 'Appears once', word_as: 'How it was translated', word_origin: 'Origin', word_family: 'Related words', word_care: 'The origin sheds light on a word, but each passage gives it its meaning.', word_en_only: 'In English:', word_def: 'Strong’s definition', word_ok: 'Verified', word_wait: 'Not verified', word_wait_hint: 'It will be labelled “Not verified” until a moderator reviews it.', word_where: 'Where it appears', word_teach: 'Explain this word', word_community: 'What the community teaches', word_empty: 'There are no explanations of this word yet.', hebrew: 'Hebrew', greek: 'Greek', all_words: 'All words',
  guest_saved: 'Saved on this device. Sign in to have it on all of them.',
  back_to: 'Back to {x}', tip_refs: 'References', tip_open: 'Study this verse', tip_go: 'Go to passage', tip_n: '{n} community posts', tip_n1: '1 community post',
  feed_title: 'Community', feed_sub: 'Teachings, testimonies and questions from people studying the Bible.', new_post: 'Share', sort_new: 'Recent', sort_top: 'Most valued', any_book: 'All books', feed_empty: 'Nothing here yet. Would you like to write the first one?', feed_search: 'Search the community',
  amen: 'Amen', amened: 'Amen given', replies: '{n} replies', reply1: '1 reply', reply: 'Reply', save_post: 'Save', saved_post: 'Saved', report: 'Report', reported: 'Thank you. A moderator will review it.', report_title: 'Report content', report_why: 'What is wrong with this content?', report_send: 'Send report', edited: 'edited', read_all: 'Read in full', options: 'Options',
  comments: 'Replies', comment_ph: 'Write a reply…', no_comments: 'No replies yet.', delete_post_q: 'Delete this post? Its replies will be deleted too.', delete_comment_q: 'Delete this reply?', deleted: 'Deleted',
  compose_title: 'What would you like to share?', compose_edit: 'Edit post', f_title: 'Title', f_title_opt: 'Title (optional)', f_body: 'Text', f_word: 'Word you are explaining', f_word_ph: 'E.g. agape, grace, shalom', f_passage: 'Main passage', f_passage_ph: 'E.g. John 3:16', f_passage_opt: 'Main passage (optional)', body_ph: 'Use your own words. When you cite a verse, like John 3:16, readers can see it without leaving your text.', insert_ref: 'Insert reference', detected: 'References found', detected_hint: 'Your post will appear next to these passages in the Bible.', bold: 'Bold', heading: 'Subheading', quote: 'Quote', list: 'List', draft_saved: 'Draft saved on this device', published: 'Posted',
  mine_hl: 'Highlights', mine_notes: 'Notes', mine_links: 'Connections', mine_posts: 'My posts', mine_saved: 'Saved', mine_empty_hl: 'You haven’t highlighted anything yet. In the Bible, press “Highlight” and drag over the words.', mine_empty_notes: 'You have no notes yet. In the Bible, tap a verse and choose “Note”.', mine_empty_links: 'You have no connections yet. In the Bible, tap a verse and choose “Connect”.', mine_empty_posts: 'You haven’t shared anything yet.', mine_empty_saved: 'You haven’t saved any posts yet.', sync_on: 'Your study is saved to your account.', sync_off: 'Your study is only on this device.', export: 'Download my notes',
  login_title: 'Sign in to continue', login_sub: 'You can read and study without an account. To take part in the community and carry your study to other devices, you need to sign in.', login_google: 'Continue with Google', login_off: 'Google sign-in is not set up on this site yet.', login_failed: 'Sign-in could not be completed. Please try again.', login_privacy: 'We only store your name. Not your email or photo.', dev_login: 'Test sign-in (local only)', name: 'Name',
  notices: 'Notifications', notices_empty: 'When someone replies to your posts, you will see it here.', notice_reply: '{x} replied to',
  profile: 'My profile', bio: 'About you', bio_ph: 'Optional. For example, your church or what you like to study.', member_since: 'Since {x}', n_posts: '{n} posts', n_posts1: '1 post', delete_account: 'Delete my account', delete_account_q: 'This deletes your account, posts, replies and the study data stored on the server. It cannot be undone.', profile_saved: 'Profile updated', moderator: 'Moderator',
  about: 'About', mod: 'Moderation', mod_empty: 'Nothing is pending.', mod_words: 'Words to verify', mod_words_hint: 'Check the origin and the references before approving. An approved word appears first, labelled “Verified”.', mod_reported: 'Reports', mod_check: 'Verify', mod_uncheck: 'Remove verification', mod_skip: 'Leave unverified', mod_keep: 'It’s fine', mod_remove: 'Delete', mod_ban: 'Block this person', mod_ban_q: 'Block {x}? They won’t be able to sign in and everything they posted will be hidden.', mod_hidden: 'Hidden', mod_reports: '{n} reports',
  c_color: 'Color', holy_bible: 'Holy Bible',
  account: 'Account', settings: 'Settings', chapter: 'Chapter', verse: 'verse', offline: 'Could not load. Check your connection.', not_found: 'This page doesn’t exist', not_found_sub: 'The link may be incomplete or the content may have been deleted.',
  e_login: 'You need to sign in to do this.', e_slow_down: 'You’re going very fast. Wait a moment and try again.', e_too_long: 'The text is too long.', e_too_short: 'Write a little more.', e_need_passage: 'Choose the passage you are commenting on.', e_not_found: 'That content no longer exists.', e_banned: 'This account is blocked.', e_server: 'Something failed on our side. Please try again.', e_network: 'You’re offline. Try again when you’re back.', e_invalid: 'Check the details and try again.',
}
const dict = { es, en }
export function t(k: Key, vars?: Record<string, string | number>): string {
  let s = dict[prefs.lang][k]
  if (vars) for (const v in vars) s = s.replace(`{${v}}`, String(vars[v]))
  return s
}
/** Singular/plural: usa `one` cuando n es 1. */
export const tn = (n: number, one: Key, many: Key) => (n === 1 ? t(one) : t(many, { n }))
export const errorText = (code: string) => t((`e_${code}` in es ? `e_${code}` : 'e_server') as Key)

const types: Record<'es' | 'en', Record<PostType, [string, string]>> = {
  es: {
    comment: ['Comentario', 'Lo que ves en un pasaje concreto'], idea: ['Reflexión', 'Una idea o pensamiento'], question: ['Pregunta', 'Algo que quieres entender mejor'],
    teaching: ['Enseñanza', 'Explica un tema o un texto'], sermon: ['Prédica', 'Un mensaje o bosquejo completo'], testimony: ['Testimonio', 'Lo que Dios ha hecho en tu vida'],
    revelation: ['Revelación', 'Lo que Dios te mostró en la Palabra'], word: ['Palabra', 'El significado de un término bíblico'],
  },
  en: {
    comment: ['Comment', 'What you see in a specific passage'], idea: ['Reflection', 'An idea or a thought'], question: ['Question', 'Something you want to understand better'],
    teaching: ['Teaching', 'Explain a topic or a text'], sermon: ['Sermon', 'A full message or outline'], testimony: ['Testimony', 'What God has done in your life'],
    revelation: ['Revelation', 'What God showed you in the Word'], word: ['Word', 'The meaning of a biblical term'],
  },
}
export const typeName = (k: PostType) => types[prefs.lang][k][0]
export const typeHint = (k: PostType) => types[prefs.lang][k][1]

const MONTHS = { es: 'ene feb mar abr may jun jul ago sept oct nov dic', en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec' }
/** «hace 3 horas». A mano y no con Intl: cargar sus formatos bloqueaba 120 ms el inicio en un celular básico. */
export function ago(ms: number): string {
  const es = prefs.lang === 'es', s = (Date.now() - ms) / 1000
  const say = (n: number, one: string, many: string) => (es ? `hace ${n} ${n === 1 ? one : many}` : `${n} ${n === 1 ? one : many} ago`)
  if (s < 60) return es ? 'ahora' : 'now'
  if (s < 3600) return say(Math.floor(s / 60), es ? 'minuto' : 'minute', es ? 'minutos' : 'minutes')
  if (s < 86400) return say(Math.floor(s / 3600), es ? 'hora' : 'hour', es ? 'horas' : 'hours')
  if (s < 86400 * 2) return es ? 'ayer' : 'yesterday'
  if (s < 86400 * 7) return say(Math.floor(s / 86400), 'día', es ? 'días' : 'days')
  const d = new Date(ms), m = MONTHS[prefs.lang].split(' ')[d.getMonth()]
  return es ? `${d.getDate()} ${m} ${d.getFullYear()}` : `${m} ${d.getDate()}, ${d.getFullYear()}`
}
