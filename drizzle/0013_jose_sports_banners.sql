-- Apply Jose's six supplied designs; retain every other branch field.
UPDATE event_site SET content=json_set(content,'$.branches',json((
 SELECT json_group_array(CASE json_extract(value,'$.id')
WHEN 'basketball' THEN json_set(value,'$.banner','jose-basketball-2027.png')
WHEN 'badminton' THEN json_set(value,'$.banner','jose-badminton-2027.png')
WHEN 'futsal' THEN json_set(value,'$.banner','jose-futsal-2027.png')
WHEN 'volleyball' THEN json_set(value,'$.banner','jose-volleyball-2027.png')
WHEN 'padel' THEN json_set(value,'$.banner','jose-padel-2027.png')
WHEN 'esports' THEN json_set(value,'$.banner','jose-esports-2027.png')
 ELSE json(value) END) FROM json_each(content,'$.branches')
))),revision=revision+1,updated=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id=1 AND EXISTS(SELECT 1 FROM json_each(content,'$.branches') WHERE json_extract(value,'$.id') IN ('basketball','badminton','futsal','volleyball','padel','esports') AND COALESCE(json_extract(value,'$.banner'),'') != 'jose-' || json_extract(value,'$.id') || '-2027.png');
