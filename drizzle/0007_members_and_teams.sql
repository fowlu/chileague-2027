CREATE TABLE member_profiles (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE, email TEXT NOT NULL,
 display_name TEXT NOT NULL, school TEXT NOT NULL DEFAULT '', grade TEXT NOT NULL DEFAULT '',
 bio TEXT NOT NULL DEFAULT '', skills TEXT NOT NULL DEFAULT '', avatar_key TEXT,
 public_profile INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1,
 created TEXT NOT NULL, updated TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE member_teams (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL, leader_id TEXT NOT NULL,
 name TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', visibility TEXT NOT NULL DEFAULT 'private',
 seeking INTEGER NOT NULL DEFAULT 0, invite_key TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
 created TEXT NOT NULL, updated TEXT NOT NULL, UNIQUE(branch_id,leader_id)
);
--> statement-breakpoint
CREATE TABLE team_members (
 team_id TEXT NOT NULL, user_id TEXT NOT NULL, branch_id TEXT NOT NULL, created TEXT NOT NULL,
 PRIMARY KEY(team_id,user_id), UNIQUE(branch_id,user_id)
);
--> statement-breakpoint
CREATE TRIGGER team_leader_membership AFTER INSERT ON member_teams
 BEGIN INSERT INTO team_members(team_id,user_id,branch_id,created) VALUES(NEW.id,NEW.leader_id,NEW.branch_id,NEW.created); END;
--> statement-breakpoint
CREATE TABLE team_join_requests (
 team_id TEXT NOT NULL, user_id TEXT NOT NULL, created TEXT NOT NULL,
 PRIMARY KEY(team_id,user_id)
);
--> statement-breakpoint
CREATE TABLE team_entries (
 id TEXT PRIMARY KEY, team_id TEXT NOT NULL UNIQUE, branch_id TEXT NOT NULL, division TEXT NOT NULL,
 status TEXT NOT NULL, source TEXT NOT NULL, external_reference TEXT NOT NULL DEFAULT '',
 roster TEXT NOT NULL, legacy_entry TEXT, created TEXT NOT NULL, updated TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX team_entries_branch ON team_entries(branch_id,status);
--> statement-breakpoint
CREATE TABLE team_draws (
 branch_id TEXT NOT NULL, division TEXT NOT NULL, revision INTEGER NOT NULL,
 content TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(branch_id,division)
);
--> statement-breakpoint
CREATE TRIGGER team_roster_frozen_insert BEFORE INSERT ON team_members
 WHEN EXISTS(SELECT 1 FROM team_entries WHERE team_id=NEW.team_id) OR EXISTS(SELECT 1 FROM entries e JOIN member_teams t ON t.leader_id=e.owner AND t.branch_id='research' WHERE t.id=NEW.team_id AND e.status<>'draft' AND NOT EXISTS(SELECT 1 FROM json_each(e.data,'$.members') j JOIN member_profiles p ON p.user_id=NEW.user_id WHERE json_extract(j.value,'$.name')=p.display_name AND json_extract(j.value,'$.school')=p.school AND CAST(json_extract(j.value,'$.grade') AS TEXT)=p.grade))
 BEGIN SELECT RAISE(ABORT,'The registered roster is locked'); END;
--> statement-breakpoint
CREATE TRIGGER team_roster_frozen_delete BEFORE DELETE ON team_members
 WHEN EXISTS(SELECT 1 FROM team_entries WHERE team_id=OLD.team_id) OR EXISTS(SELECT 1 FROM entries e JOIN member_teams t ON t.leader_id=e.owner AND t.branch_id='research' WHERE t.id=OLD.team_id AND e.status<>'draft')
 BEGIN SELECT RAISE(ABORT,'The registered roster is locked'); END;
--> statement-breakpoint
CREATE TRIGGER team_member_revision_insert AFTER INSERT ON team_members
 BEGIN UPDATE member_teams SET revision=revision+1 WHERE id=NEW.team_id; END;
--> statement-breakpoint
CREATE TRIGGER team_member_revision_delete AFTER DELETE ON team_members
 BEGIN UPDATE member_teams SET revision=revision+1 WHERE id=OLD.team_id; END;
--> statement-breakpoint
CREATE TRIGGER team_profile_revision AFTER UPDATE OF display_name,school,grade ON member_profiles
 BEGIN UPDATE member_teams SET revision=revision+1 WHERE id IN(SELECT team_id FROM team_members WHERE user_id=NEW.user_id); END;
--> statement-breakpoint
CREATE TRIGGER research_team_leader_insert BEFORE INSERT ON entries
 WHEN NEW.status<>'draft' AND EXISTS(SELECT 1 FROM team_members m JOIN member_teams t ON t.id=m.team_id WHERE m.user_id=NEW.owner AND m.branch_id='research' AND t.leader_id<>NEW.owner)
 BEGIN SELECT RAISE(ABORT,'The team leader must register the Research entry'); END;
--> statement-breakpoint
CREATE TRIGGER research_team_leader_update BEFORE UPDATE ON entries
 WHEN NEW.status<>'draft' AND EXISTS(SELECT 1 FROM team_members m JOIN member_teams t ON t.id=m.team_id WHERE m.user_id=NEW.owner AND m.branch_id='research' AND t.leader_id<>NEW.owner)
 BEGIN SELECT RAISE(ABORT,'The team leader must register the Research entry'); END;
