-- Palabras explicadas por la comunidad: 0 = sin revisar, 1 = verificada, -1 = revisada sin verificar.
ALTER TABLE posts ADD COLUMN checked INTEGER NOT NULL DEFAULT 0;
CREATE INDEX posts_words ON posts(id) WHERE type = 'word' AND checked = 0 AND hidden = 0;
