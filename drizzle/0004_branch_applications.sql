CREATE TABLE IF NOT EXISTS event_application_limits (
  branch_id TEXT PRIMARY KEY,
  maximum INTEGER NOT NULL CHECK (maximum BETWEEN 1 AND 50000)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS event_applications (
  id TEXT NOT NULL UNIQUE,
  branch_id TEXT NOT NULL,
  applicant_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  school TEXT NOT NULL,
  team TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL,
  PRIMARY KEY (branch_id, applicant_id)
);
