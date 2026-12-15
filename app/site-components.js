import Link from 'next/link';

export function SiteHeader({ content }) {
  return <header className="site-header wrap">
    <Link className="brand" href="/" aria-label="Go to homepage"><span className="brand-mark">{content.name.trim().charAt(0).toUpperCase()}<span>.</span></span><span className="brand-name">{content.name}<small>DEVELOPMENT SECTOR CONSULTING</small></span></Link>
    <nav aria-label="Main navigation">
      <Link href="/about">About</Link><Link href="/services">Services</Link><Link href="/excel-solutions">Excel solutions</Link><Link href="/resources">Resources</Link><Link href="/#work">Work</Link><Link href="/contact">Contact</Link>
    </nav>
    <Link className="header-cta" href="/contact">Let&apos;s talk <span>↗</span></Link>
  </header>;
}

export function ContactBanner({ content }) {
  return <section id="contact" className="contact-section"><div className="wrap contact-inner"><p className="section-kicker"><span>LET&apos;S WORK TOGETHER /</span> START A CONVERSATION</p><div className="contact-row"><div><h2>Stronger systems start with a <em>conversation.</em></h2><p>Looking for support with financial management, capacity development or compliance? Let&apos;s discuss your organization&apos;s needs.</p><div className="contact-links">{content.email && <a href={`mailto:${content.email}?subject=Consultancy%20inquiry`}>Email me ↗</a>}{content.phone && <a href={`tel:${content.phone.replace(/[^\d+]/g, '')}`}>Call me ↗</a>}{content.linkedin && <a href={content.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>}{content.github && <a href={content.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}{!content.email && !content.phone && !content.linkedin && !content.github && <span className="contact-placeholder">Contact details coming soon.</span>}<Link href="/contact">Ways to work together ↗</Link></div></div><div className="contact-star" aria-hidden="true">✳</div></div></div></section>;
}

export function SiteFooter({ content }) {
  return <footer className="site-footer wrap"><span>© {new Date().getFullYear()} {content.name}</span><span>DEVELOPMENT SECTOR CONSULTING</span><a href="#top">BACK TO TOP ↑</a></footer>;
}

export function PageIntro({ label, title, description }) {
  return <section className="inner-hero"><div className="wrap"><p className="section-kicker"><span>CONSULTANCY /</span> {label}</p><h1>{title}</h1>{description && <p>{description}</p>}</div></section>;
}

export function ServiceCards({ services }) {
  return <div className="service-grid">{services.map((service, index) => <article className="service-card" id={service.id} key={service.id}><span className="service-number">{String(index + 1).padStart(2, '0')} /</span><h3>{service.title}</h3><p>{service.description}</p><ul>{service.items.split('\n').map((item) => item.trim()).filter(Boolean).map((item, i) => <li key={i}>{item}</li>)}</ul>{service.id === 'capacity' && <Link className="service-link" href="/capacity-assessment">Explore assessments ↗</Link>}{service.id === 'training' && <Link className="service-link" href="/training">Explore training ↗</Link>}{service.id === 'excel' && <Link className="service-link" href="/excel-solutions">Explore Excel solutions ↗</Link>}</article>)}</div>;
}
