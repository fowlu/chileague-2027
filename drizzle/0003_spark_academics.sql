WITH target AS (
  SELECT e.id,
         '$.branches[' || b.key || '].category' AS category_path,
         CAST(c.key AS TEXT) AS academic_index
  FROM event_site e
  JOIN json_each(e.content, '$.categories') c
  JOIN json_each(e.content, '$.branches') b
  WHERE lower(trim(c.value)) IN ('academic', 'academics')
    AND json_extract(b.value, '$.id') = 'spark'
    AND json_extract(b.value, '$.category') IS NOT CAST(c.key AS TEXT)
  LIMIT 1
)
UPDATE event_site
SET content = json_set(content, (SELECT category_path FROM target), (SELECT academic_index FROM target)),
    revision = revision + 1,
    updated = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id IN (SELECT id FROM target);
