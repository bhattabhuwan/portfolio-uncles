const isDev = process.env.NODE_ENV !== 'production';

export default {
  devIndicators: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Content-Security-Policy', value: `default-src 'self'; style-src 'self' 'unsafe-inline' https://chitra-ai-backend-p6ex.onrender.com; script-src 'self' 'unsafe-inline' https://chitra-ai-backend-p6ex.onrender.com https://challenges.cloudflare.com${isDev ? " 'unsafe-eval'" : ''}; img-src 'self' data: https://*.public.blob.vercel-storage.com https://chitra-ai-backend-p6ex.onrender.com; media-src 'self' https://*.public.blob.vercel-storage.com; connect-src 'self' https://vercel.com https://*.vercel-storage.com https://chitra-ai-backend-p6ex.onrender.com https://challenges.cloudflare.com${isDev ? ' ws: wss:' : ''}; frame-src https://chitra-ai-backend-p6ex.onrender.com https://challenges.cloudflare.com; worker-src blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'` }
      ]
    }];
  }
};
