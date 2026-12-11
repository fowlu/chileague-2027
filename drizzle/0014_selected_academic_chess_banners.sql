-- Replace only the four banners explicitly selected by the organizer.
UPDATE event_site SET content=json_set(content,'$.branches',json((
 SELECT json_group_array(CASE json_extract(value,'$.id')
WHEN 'research' THEN json_set(value,'$.banner','chileague-research-banner-2027.png')
WHEN 'spark' THEN json_set(value,'$.banner','chileague-spark-banner-2027.png')
WHEN 'chemun' THEN json_set(value,'$.banner','chileague-chemun-banner-2027.png')
WHEN 'chess' THEN json_set(value,'$.banner','chileague-chess-banner-2027.png')
 ELSE json(value) END) FROM json_each(content,'$.branches')
))),revision=revision+1,updated=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id=1 AND EXISTS(SELECT 1 FROM json_each(content,'$.branches') WHERE json_extract(value,'$.id') IN ('research','spark','chemun','chess') AND COALESCE(json_extract(value,'$.banner'),'') != 'chileague-' || json_extract(value,'$.id') || '-banner-2027.png');
