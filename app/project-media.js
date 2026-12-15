'use client';

import { useState } from 'react';

export default function ProjectMedia({ title, category, image, video, index }) {
  const [active, setActive] = useState(0);
  const slides = [
    ...(image ? [{ type: 'photo', src: image }] : []),
    ...(video ? [{ type: 'video', src: video }] : [])
  ];
  const slide = slides[active] || slides[0];

  return <div className={`project-visual visual-${index % 4}${slide ? ' has-media' : ''}`} role="group" aria-label={`${title} project media`}>
    {slide ? slide.type === 'photo'
      ? <img src={slide.src} alt={`${title} project`} loading="lazy" />
      : <video className="project-video" src={slide.src} controls preload="metadata" aria-label={`${title} video`} />
      : <span className="project-symbol" aria-hidden="true">{['✳', '◒', '✦', '◎'][index % 4]}</span>}
    <span className="project-number">{String(index + 1).padStart(2, '0')}</span>
    {slide?.type !== 'video' && <span className="project-visual-label">{category || 'SELECTED PROJECT'}</span>}
    {slides.length > 1 && <div className="project-media-controls">
      <button type="button" onClick={() => setActive((active + slides.length - 1) % slides.length)} aria-label={`Previous media for ${title}`}>←</button>
      <span aria-live="polite">{active + 1} / {slides.length}<span className="sr-only"> {slide.type}</span></span>
      <button type="button" onClick={() => setActive((active + 1) % slides.length)} aria-label={`Next media for ${title}`}>→</button>
    </div>}
  </div>;
}
