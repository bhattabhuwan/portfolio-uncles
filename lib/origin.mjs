export function sameOrigin(request, trustProxy = false) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const requestUrl = new URL(request.url);
    const requestHost = request.headers.get('host');
    if (requestHost) {
      requestUrl.port = '';
      requestUrl.host = requestHost;
    }
    if (trustProxy) {
      const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0].trim();
      const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0].trim();
      if (forwardedProtocol === 'http' || forwardedProtocol === 'https') requestUrl.protocol = `${forwardedProtocol}:`;
      if (forwardedHost) {
        requestUrl.port = '';
        requestUrl.host = forwardedHost;
      }
    }
    return new URL(origin).origin === requestUrl.origin;
  } catch {
    return false;
  }
}
