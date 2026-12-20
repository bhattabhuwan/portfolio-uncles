import '../public/styles.css';
import { ChatButton } from './chat-button';

export const metadata = {
  title: 'Narayan Datt Bhatt — Portfolio',
  description: 'The portfolio of Narayan Datt Bhatt.'
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}<ChatButton /></body></html>;
}
