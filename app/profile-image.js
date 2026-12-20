'use client';

import { useState } from 'react';

export default function ProfileImage({ src, name }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className="art-core" aria-hidden="true"><span>{name.trim().charAt(0).toUpperCase()}<span>.</span></span></div>;
  return <img src={src} alt={`Portrait of ${name}`} onError={() => setFailed(true)} />;
}
