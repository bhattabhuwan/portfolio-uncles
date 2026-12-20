import '../public/styles.css';
import Script from 'next/script';

export const metadata = {
  title: 'Narayan Datt Bhatt — Portfolio',
  description: 'The portfolio of Narayan Datt Bhatt.'
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}<Script src="https://chitra-ai-backend-p6ex.onrender.com/widget.js?org=85e62bf9-3937-467f-a2b8-bff4d3a02ad6" strategy="lazyOnload" /></body></html>;
}
