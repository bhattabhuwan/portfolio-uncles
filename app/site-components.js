'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export function SiteHeader({ name }) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  const isActive = (href) => {
    if (href === '/#work') return pathname === '/' || pathname.startsWith('/#work');
    return pathname === href;
  };

  return <header className="site-header wrap">
    <Link className="brand" href="/" aria-label="Go to homepage"><span className="brand-mark">{name.trim().charAt(0).toUpperCase()}<span>.</span></span><span className="brand-name">{name}<small>DEVELOPMENT SECTOR CONSULTING</small></span></Link>
    <button className="mobile-menu-toggle" aria-label="Toggle menu" aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(!isMenuOpen)}>≡</button>
    <nav className={isMenuOpen ? 'open' : ''} aria-label="Main navigation">
      <Link href="/about" className={isActive('/about') ? 'active' : ''}>About</Link>
      <Link href="/services" className={isActive('/services') ? 'active' : ''}>Services</Link>
      <Link href="/excel-solutions" className={isActive('/excel-solutions') ? 'active' : ''}>Tools and technology</Link>
      <Link href="/resources" className={isActive('/resources') ? 'active' : ''}>Resources</Link>
      <Link href="/#work" className={isActive('/#work') ? 'active' : ''}>Work</Link>
      <Link href="/contact" className={isActive('/contact') ? 'active' : ''}>Contact</Link>
    </nav>
    <Link className="header-cta" href="/contact">Let&apos;s talk <span>↗</span></Link>
  </header>;
}

const SOCIAL_ICONS = {
  email: '✉',
  phone: '📞',
  linkedin: 'in',
  github: '🐙',
  twitter: '🐦',
  instagram: '📷',
  facebook: 'f',
  website: '🌐',
  other: '↗'
};

function socialIcon(type) {
  return SOCIAL_ICONS[type] || SOCIAL_ICONS.other;
}

function socialHref(item) {
  if (item.type === 'email') return `mailto:${item.value}?subject=Consultancy%20inquiry`;
  if (item.type === 'phone') return `tel:${item.value.replace(/[^\d+]/g, '')}`;
  return item.value;
}

export function ContactBanner({ email, phone, linkedin, github, socials = [] }) {
  return <section id="contact" className="contact-section"><div className="wrap contact-inner"><p className="section-kicker"><span>LET&apos;S WORK TOGETHER /</span> START A CONVERSATION</p><div className="contact-row"><div><h2>Stronger systems start with a <em>conversation.</em></h2><p>Looking for support with financial management, capacity development or compliance? Let&apos;s discuss your organization&apos;s needs.</p><div className="contact-links">{(() => { const all = [email && { type: 'email', label: 'Email', value: email }, phone && { type: 'phone', label: 'Phone', value: phone }, linkedin && { type: 'linkedin', label: 'LinkedIn', value: linkedin }, github && { type: 'github', label: 'GitHub', value: github }, ...socials.filter((s) => s.value && s.value.trim()) ].filter(Boolean); return all.length ? all.map((item, index) => <a key={index} className="social-link" href={socialHref(item)} {...(item.type === 'email' || item.type === 'phone' ? {} : { target: '_blank', rel: 'noopener noreferrer' })} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span aria-hidden="true" style={{ fontSize: 16 }}>{socialIcon(item.type)}</span>{item.label || item.type}<span style={{ marginLeft: 6, fontSize: 12 }} opacity={0.7}>↗</span></a>) : <span className="contact-placeholder">Contact details coming soon.</span>; })()}<Link href="/contact">Ways to work together ↗</Link></div></div><div className="contact-star" aria-hidden="true">✳</div></div></div></section>;
}

export function SiteFooter({ name }) {
  return <footer className="site-footer wrap"><span>© {new Date().getFullYear()} {name}</span><span>DEVELOPMENT SECTOR CONSULTING</span><a href="#top">BACK TO TOP ↑</a></footer>;
}

export function PageIntro({ label, title, description }) {
  return <section className="inner-hero"><div className="wrap"><p className="section-kicker"><span>CONSULTANCY /</span> {label}</p><h1>{title}</h1>{description && <p>{description}</p>}</div></section>;
}

export function ServiceCards({ services }) {
  return <div className="service-grid">{services.map((service, index) => <article className="service-card" id={service.id} key={service.id}><span className="service-number">{String(index + 1).padStart(2, '0')} /</span><h3>{service.title}</h3><p>{service.description}</p><ul>{service.items.split('\n').map((item) => item.trim()).filter(Boolean).map((item, i) => <li key={i}>{item}</li>)}</ul>{service.id === 'capacity' && <Link className="service-link" href="/capacity-assessment">Explore assessments ↗</Link>}{service.id === 'training' && <Link className="service-link" href="/training">Explore training ↗</Link>}{service.id === 'excel' && <Link className="service-link" href="/excel-solutions">Explore tools and technology ↗</Link>}</article>)}</div>;
}
