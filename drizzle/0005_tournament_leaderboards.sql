ALTER TABLE event_applications ADD COLUMN photo_key TEXT;
--> statement-breakpoint
ALTER TABLE event_applications ADD COLUMN photo_consent INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE entries ADD COLUMN photo_key TEXT;
--> statement-breakpoint
ALTER TABLE entries ADD COLUMN photo_consent INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE tournament_leaderboard (
  branch_id TEXT NOT NULL,
  division TEXT NOT NULL,
  rank INTEGER NOT NULL,
  application_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  result TEXT NOT NULL,
  PRIMARY KEY(branch_id, division, rank),
  UNIQUE(branch_id, division, application_id)
);
