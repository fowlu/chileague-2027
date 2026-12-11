CREATE TABLE IF NOT EXISTS event_news_metadata (
 news_id TEXT PRIMARY KEY,
 kind TEXT NOT NULL CHECK(kind IN ('announcement','update'))
);
CREATE TABLE IF NOT EXISTS event_news_media (
 id TEXT PRIMARY KEY,
 news_id TEXT,
 name TEXT NOT NULL,
 mime TEXT NOT NULL,
 object_key TEXT NOT NULL,
 size INTEGER NOT NULL,
 caption TEXT NOT NULL DEFAULT '',
 position INTEGER NOT NULL DEFAULT 0,
 author TEXT NOT NULL,
 created TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS event_news_media_post ON event_news_media(news_id,position);
