UPDATE event_site SET
 content=json_set(content,'$.branches',json((
  SELECT json_group_array(CASE WHEN json_extract(value,'$.id')='futsal'
   AND NOT EXISTS (SELECT 1 FROM json_each(json_extract(value,'$.resources')) AS resource WHERE json_extract(resource.value,'$.url')='https://chl-citahati-2027.netlify.app/api/event/tournaments?competition=futsal#bracket')
   AND COALESCE(json_array_length(json_extract(value,'$.resources')),0)<8
   THEN json_set(value,'$.resources',json_insert(COALESCE(json_extract(value,'$.resources'),'[]'),'$[#]',json_object('label','Futsal elimination bracket','url','https://chl-citahati-2027.netlify.app/api/event/tournaments?competition=futsal#bracket')))
   ELSE json(value) END) FROM json_each(content,'$.branches')
 ))),revision=revision+1,updated=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE id=1 AND EXISTS (
 SELECT 1 FROM json_each(content,'$.branches') AS branch
 WHERE json_extract(branch.value,'$.id')='futsal'
 AND COALESCE(json_array_length(json_extract(branch.value,'$.resources')),0)<8
 AND NOT EXISTS (SELECT 1 FROM json_each(json_extract(branch.value,'$.resources')) AS resource WHERE json_extract(resource.value,'$.url')='https://chl-citahati-2027.netlify.app/api/event/tournaments?competition=futsal#bracket')
 );
