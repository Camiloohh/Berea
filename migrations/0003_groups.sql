-- Grupos de estudio privados. Solo sus miembros leen lo que hay dentro; nada de esto aparece en la comunidad.
CREATE TABLE groups (
  id      INTEGER PRIMARY KEY,
  name    TEXT NOT NULL,
  about   TEXT NOT NULL DEFAULT '',
  code    TEXT NOT NULL UNIQUE,               -- invitación: quien la tiene puede unirse
  plan    TEXT,                               -- plan de lectura del grupo, en JSON
  created INTEGER NOT NULL
);
CREATE TABLE members (
  group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lead     INTEGER NOT NULL DEFAULT 0,        -- 1 = guía el grupo
  joined   INTEGER NOT NULL,
  seen     INTEGER NOT NULL DEFAULT 0,        -- último mensaje que vio
  days     TEXT NOT NULL DEFAULT '[]',        -- días leídos del plan del grupo
  PRIMARY KEY (group_id, user_id)
) WITHOUT ROWID;
CREATE INDEX members_user ON members(user_id);
CREATE TABLE talks (
  id        INTEGER PRIMARY KEY,
  group_id  INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES talks(id) ON DELETE CASCADE,
  body      TEXT NOT NULL,
  reports   INTEGER NOT NULL DEFAULT 0,
  hidden    INTEGER NOT NULL DEFAULT 0,
  created   INTEGER NOT NULL
);
CREATE INDEX talks_group ON talks(group_id, parent_id, id DESC);
CREATE INDEX talks_user ON talks(user_id, id DESC);
CREATE INDEX talks_parent ON talks(parent_id) WHERE parent_id IS NOT NULL;
