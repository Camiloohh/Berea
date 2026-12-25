-- Personas. No guardamos correo ni foto: solo el identificador de Google.
CREATE TABLE users (
  id         INTEGER PRIMARY KEY,
  google_sub TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  bio        TEXT NOT NULL DEFAULT '',
  role       TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','mod')),
  banned     INTEGER NOT NULL DEFAULT 0,
  created    INTEGER NOT NULL,
  seen       INTEGER NOT NULL DEFAULT 0       -- última vez que abrió sus avisos
);
CREATE TABLE sessions (
  hash    TEXT PRIMARY KEY,                   -- SHA-256 del token de la cookie
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- Aportes: comentarios a la Biblia, testimonios, prédicas, palabras...
CREATE TABLE posts (
  id        INTEGER PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type      TEXT NOT NULL,
  title     TEXT NOT NULL DEFAULT '',
  body      TEXT NOT NULL,
  lang      TEXT NOT NULL,
  a         INTEGER,                          -- pasaje principal: inicio y fin
  z         INTEGER,
  word      TEXT,                             -- para "palabra": término y número Strong
  strong    TEXT,
  amens     INTEGER NOT NULL DEFAULT 0,
  replies   INTEGER NOT NULL DEFAULT 0,
  reports   INTEGER NOT NULL DEFAULT 0,
  hidden    INTEGER NOT NULL DEFAULT 0,
  created   INTEGER NOT NULL,
  edited    INTEGER
);
CREATE INDEX posts_recent ON posts(hidden, id DESC);
CREATE INDEX posts_type   ON posts(hidden, type, id DESC);
CREATE INDEX posts_top    ON posts(hidden, amens DESC, id DESC);
CREATE INDEX posts_user   ON posts(user_id, id DESC);
CREATE INDEX posts_strong ON posts(strong) WHERE strong IS NOT NULL;

-- Todos los pasajes que toca un aporte (el principal y los citados en el texto).
-- Es lo que hace aparecer un aporte junto al versículo dentro de la Biblia.
CREATE TABLE post_refs (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  a       INTEGER NOT NULL,
  z       INTEGER NOT NULL,
  main    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (post_id, a, z)
) WITHOUT ROWID;
CREATE INDEX post_refs_range ON post_refs(a, z);

CREATE TABLE comments (
  id        INTEGER PRIMARY KEY,
  post_id   INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body      TEXT NOT NULL,
  amens     INTEGER NOT NULL DEFAULT 0,
  reports   INTEGER NOT NULL DEFAULT 0,
  hidden    INTEGER NOT NULL DEFAULT 0,
  created   INTEGER NOT NULL
);
CREATE INDEX comments_post ON comments(post_id, id);
CREATE INDEX comments_user ON comments(user_id, id DESC);
CREATE INDEX comments_parent ON comments(parent_id) WHERE parent_id IS NOT NULL;

-- Conexiones entre pasajes compartidas con la comunidad
CREATE TABLE links (
  id      INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  a1 INTEGER NOT NULL, z1 INTEGER NOT NULL,
  a2 INTEGER NOT NULL, z2 INTEGER NOT NULL,
  note    TEXT NOT NULL DEFAULT '',
  amens   INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  hidden  INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL,
  UNIQUE (user_id, a1, a2)
);
CREATE INDEX links_1 ON links(a1, z1);
CREATE INDEX links_2 ON links(a2, z2);

CREATE TABLE amens (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind    TEXT NOT NULL CHECK (kind IN ('post','comment','link')),
  target  INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, target)
) WITHOUT ROWID;
CREATE TABLE saves (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
) WITHOUT ROWID;
CREATE TABLE reports (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind    TEXT NOT NULL,
  target  INTEGER NOT NULL,
  reason  TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, target)
) WITHOUT ROWID;

-- Estudio personal: subrayados, notas, marcapáginas, conexiones privadas, portada
-- y preferencias. El navegador es la copia principal; esto la lleva a otros dispositivos.
CREATE TABLE marks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id      TEXT NOT NULL,
  data    TEXT,                               -- NULL = borrado
  updated INTEGER NOT NULL,                   -- reloj del dispositivo: gana el más nuevo
  synced  INTEGER NOT NULL,                   -- reloj del servidor: cursor de sincronización
  PRIMARY KEY (user_id, id)
) WITHOUT ROWID;
CREATE INDEX marks_sync ON marks(user_id, synced);

-- Búsqueda en la comunidad, sin distinguir tildes
CREATE VIRTUAL TABLE posts_fts USING fts5(title, body, word, content='posts', content_rowid='id', tokenize='unicode61 remove_diacritics 2');
CREATE TRIGGER posts_ai AFTER INSERT ON posts BEGIN
  INSERT INTO posts_fts(rowid, title, body, word) VALUES (new.id, new.title, new.body, new.word);
END;
CREATE TRIGGER posts_ad AFTER DELETE ON posts BEGIN
  INSERT INTO posts_fts(posts_fts, rowid, title, body, word) VALUES ('delete', old.id, old.title, old.body, old.word);
END;
CREATE TRIGGER posts_au AFTER UPDATE OF title, body, word ON posts BEGIN
  INSERT INTO posts_fts(posts_fts, rowid, title, body, word) VALUES ('delete', old.id, old.title, old.body, old.word);
  INSERT INTO posts_fts(rowid, title, body, word) VALUES (new.id, new.title, new.body, new.word);
END;
