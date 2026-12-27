const isDev = process.env.NODE_ENV !== 'production';
const chatOrigin = (process.env.CHAT_WIDGET_ORIGIN || 'https://chitra-ai-backend-p6ex.onrender.com').replace(/\/+$/, '');

export default {
  devIndicators: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Content-Security-Policy', value: `default-src 'self'; style-src 'self' 'unsafe-inline' ${chatOrigin}; script-src 'self' 'unsafe-inline' ${chatOrigin} https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ''}; img-src 'self' data: https://res.cloudinary.com https://*.public.blob.vercel-storage.com ${chatOrigin}; media-src 'self' https://res.cloudinary.com https://*.public.blob.vercel-storage.com; connect-src 'self' https://vercel.com https://api.cloudinary.com ${chatOrigin} https://challenges.cloudflare.com${isDev ? ' ws: wss:' : ''}; frame-src ${chatOrigin} https://challenges.cloudflare.com; worker-src blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'` }
      ]
    }];
  }
};
