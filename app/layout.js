import '../public/styles.css';
import Script from 'next/script';

export const metadata = {
  title: 'Narayan Datt Bhatt — Portfolio',
  description: 'The portfolio of Narayan Datt Bhatt.'
};

export default function RootLayout({ children }) {
  const chatOrigin = (process.env.CHAT_WIDGET_ORIGIN || 'https://chitra-ai-backend-p6ex.onrender.com').replace(/\/+$/, '');
  const chatOrg = process.env.CHAT_WIDGET_ORG_ID || '85e62bf9-3937-467f-a2b8-bff4d3a02ad6';
  return <html lang="en"><body>{children}<Script src={`${chatOrigin}/widget.js?org=${chatOrg}`} strategy="lazyOnload" /></body></html>;
}
