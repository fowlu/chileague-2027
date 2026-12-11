export function requireRegistrationPhoto(photo) {
  if (!(photo instanceof File) || photo.size < 12 || photo.size > 2 * 1024 * 1024) {
    throw new Error('Upload a JPEG or PNG participant photo up to 2 MB.');
  }
}

export function stripPhotoMetadata(bytes, jpeg) {
  const parts = [bytes.subarray(0,jpeg ? 2 : 8)];
  let offset = jpeg ? 2 : 8;
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  while (offset <= bytes.length - 4) {
    if (jpeg) {
      if (bytes[offset] !== 255) break;
      const marker = bytes[offset + 1];
      if (marker === 218) {
        parts.push(bytes.subarray(offset));
        return new Blob(parts);
      }
      const end = offset + 2 + view.getUint16(offset + 2);
      if (end <= offset + 3 || end > bytes.length) break;
      if (marker < 225 || (marker > 239 && marker !== 254)) parts.push(bytes.subarray(offset,end));
      offset = end;
    } else {
      if (offset + 12 > bytes.length) break;
      const end = offset + 12 + view.getUint32(offset);
      if (end > bytes.length) break;
      const kind = new TextDecoder().decode(bytes.subarray(offset + 4,offset + 8));
      if (['IHDR','PLTE','IDAT','IEND','tRNS','sRGB','gAMA','cHRM','iCCP'].includes(kind)) parts.push(bytes.subarray(offset,end));
      if (kind === 'IEND') return new Blob(parts);
      offset = end;
    }
  }
  throw new Error('The photo could not be read. Export it as JPEG or PNG and try again.');
}

export async function putRegistrationPhoto(env, photo) {
  requireRegistrationPhoto(photo);
  const bytes = new Uint8Array(await photo.arrayBuffer());
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    && bytes.at(-2) === 255 && bytes.at(-1) === 217;
  const png = [137,80,78,71,13,10,26,10].every((value, index) => bytes[index] === value)
    && new TextDecoder().decode(bytes.subarray(12,16)) === 'IHDR';
  if (!jpeg && !png) throw new Error('The selected file is not a JPEG or PNG.');
  const key = 'registration-photos/' + crypto.randomUUID() + (jpeg ? '.jpg' : '.png');
  const image = stripPhotoMetadata(bytes, jpeg);
  await env.BUCKET.put(key, await image.arrayBuffer());
  return key;
}

export async function cleanRegistrationPhoto(env, key) {
  if (key) await env.BUCKET.delete(key).catch(() => {});
}
