export function backendOrigin(value) {
  const message = 'Set CHILEAGUE_BACKEND_ORIGIN to the HTTPS origin of your running backend before packaging.';
  if (typeof value !== 'string' || !value.trim()) throw new Error(message);
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error(message);
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(message + ' Use an origin only, with no credentials, path, query, or fragment.');
  }
  return url.origin;
}
