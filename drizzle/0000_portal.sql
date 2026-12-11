CREATE TABLE entries (id TEXT PRIMARY KEY, owner TEXT NOT NULL UNIQUE, email TEXT NOT NULL, data TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', phase2 TEXT, final TEXT, payment TEXT NOT NULL DEFAULT 'not_verified', note TEXT NOT NULL DEFAULT '', created TEXT NOT NULL, updated TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE uploads (entry TEXT NOT NULL REFERENCES entries(id), kind TEXT NOT NULL, name TEXT NOT NULL, size INTEGER NOT NULL, object_key TEXT NOT NULL, created TEXT NOT NULL, PRIMARY KEY(entry, kind));
--> statement-breakpoint
CREATE TABLE audit (id TEXT PRIMARY KEY, actor TEXT NOT NULL, entry TEXT NOT NULL, action TEXT NOT NULL, created TEXT NOT NULL);
