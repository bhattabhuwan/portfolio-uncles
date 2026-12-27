export function cloudinaryMedia(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' ||
        url.username || url.password || url.port || url.search || url.hash) return null;
    const match = /^\/([a-zA-Z0-9_-]+)\/(image|video|raw)\/upload\/v[0-9]+\/portfolio\/([a-f0-9]{64})\.(jpg|png|webp|mp4|webm|pdf)$/.exec(url.pathname);
    if (!match) return null;
    const [, cloudName, resourceType, id, extension] = match;
    const validExt = resourceType === 'image' ? ['jpg', 'png', 'webp'] : resourceType === 'video' ? ['mp4', 'webm'] : ['pdf'];
    if (!validExt.includes(extension)) return null;
    return { cloudName, resourceType, publicId: `portfolio/${id}`, extension };
  } catch {
    return null;
  }
}

export function isUploadedMediaUrl(value, extensions) {
  if (typeof value !== 'string') return false;
  if (!value) return true;
  const expression = new RegExp(`^[a-f0-9]{64}\\.(${extensions})$`);
  if (new RegExp(`^/media/[a-f0-9]{64}\\.(${extensions})$`).test(value)) return true;
  const cloudinary = cloudinaryMedia(value);
  if (cloudinary) return new RegExp(`^(${extensions})$`).test(cloudinary.extension);
  return expression.test(value);
}

export function resourceDownloadUrl(value) {
  if (value.startsWith('/media/')) return `${value}?resource=1`;
  return value;
}
