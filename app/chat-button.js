import { FaCommentDots } from 'react-icons/fa6';

const CHAT_URL = 'https://chitra-ai-backend-p6ex.onrender.com/bot/85e62bf9-3937-467f-a2b8-bff4d3a02ad6';

export function ChatButton() {
  return <a className="chat-fab" href={CHAT_URL} target="_blank" rel="noopener noreferrer" aria-label="Chat with our assistant" title="Chat with our assistant"><FaCommentDots aria-hidden="true" size={26} /></a>;
}
