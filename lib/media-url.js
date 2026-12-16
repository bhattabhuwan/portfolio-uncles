const blobDomain = '.public.blob.vercel-storage.com';

export function isVercelBlobUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      url.hostname.endsWith(blobDomain) &&
      url.hostname.length > blobDomain.length &&
      !url.username && !url.password && !url.port && !url.search && !url.hash;
  } catch {
    return false;
  }
}

export function isUploadedMediaUrl(value, extensions) {
  if (typeof value !== 'string') return false;
  if (!value) return true;
  const expression = new RegExp(`^[a-f0-9]{64}\\.(${extensions})$`);
  if (new RegExp(`^/media/[a-f0-9]{64}\\.(${extensions})$`).test(value)) return true;
  if (!isVercelBlobUrl(value)) return false;
  try {
    const url = new URL(value);
    return expression.test(decodeURIComponent(url.pathname.slice(1)));
  } catch {
    return false;
  }
}

export function resourceDownloadUrl(value) {
  if (value.startsWith('/media/')) return `${value}?resource=1`;
  if (!isVercelBlobUrl(value)) return value;
  const url = new URL(value);
  url.searchParams.set('download', '1');
  return url.toString();
}
