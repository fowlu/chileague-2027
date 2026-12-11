CREATE TABLE IF NOT EXISTS event_news (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, branch_id TEXT NOT NULL DEFAULT '',
 published INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1,
 created TEXT NOT NULL, updated TEXT NOT NULL, author TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS event_public_files (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL,
 object_key TEXT NOT NULL, size INTEGER NOT NULL, created TEXT NOT NULL, author TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS chess_swiss (
 division TEXT PRIMARY KEY, content TEXT NOT NULL, revision INTEGER NOT NULL, updated TEXT NOT NULL
);
