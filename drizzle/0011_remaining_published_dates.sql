INSERT OR IGNORE INTO event_timetables VALUES ('chemun','[{"id":"chemun-conference","title":"CHEMUN conference","startDate":"2027-01-23","endDate":"2027-01-24","startTime":"","endTime":"","location":"","details":"","status":"confirmed"}]',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
--> statement-breakpoint
INSERT OR IGNORE INTO event_timetables VALUES ('spark','[{"id":"spark-video","title":"Video submission deadline","startDate":"2027-01-18","endDate":"","startTime":"","endTime":"","location":"","details":"","status":"confirmed"},{"id":"spark-final","title":"Finalist presentations","startDate":"2027-01-24","endDate":"","startTime":"","endTime":"","location":"","details":"","status":"confirmed"}]',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
--> statement-breakpoint
UPDATE event_timetables SET content=json_insert(content,'$[#]',json('{"id":"dance-live-smp","title":"Live performance · SMP","startDate":"2027-01-29","endDate":"","startTime":"","endTime":"","location":"","details":"","status":"tentative"}')),updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE branch_id='dance' AND revision=1 AND NOT EXISTS (SELECT 1 FROM json_each(event_timetables.content) WHERE json_extract(value,'$.id')='dance-live-smp');
--> statement-breakpoint
UPDATE event_timetables SET content=json_insert(content,'$[#]',json('{"id":"dance-live-sma","title":"Live performance · SMA","startDate":"2027-01-30","endDate":"","startTime":"","endTime":"","location":"","details":"","status":"tentative"}')),updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE branch_id='dance' AND revision=1 AND NOT EXISTS (SELECT 1 FROM json_each(event_timetables.content) WHERE json_extract(value,'$.id')='dance-live-sma');
--> statement-breakpoint
UPDATE event_timetables SET revision=2 WHERE branch_id='dance' AND revision=1;
