CREATE TABLE IF NOT EXISTS event_site (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL,
  content TEXT NOT NULL,
  updated TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS event_branch_operators (
  branch_id TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  created TEXT NOT NULL,
  PRIMARY KEY (branch_id, email)
);
