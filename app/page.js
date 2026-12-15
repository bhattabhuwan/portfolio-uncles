import { readContent } from '../lib/portfolio';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const content = await readContent();
  return { title: `${content.name} — Portfolio`, description: `The portfolio of ${content.name}.` };
}

export default async function Home() {
  const content = await readContent();
  const links = [
    ['Say hello', content.email ? `mailto:${content.email}` : ''],
    ['LinkedIn', content.linkedin],
    ['GitHub', content.github]
  ].filter(([, href]) => href);

  return <div className="page-shell">
    <header className="site-header wrap">
      <a className="brand" href="#home" aria-label="Go to homepage"><span className="brand-mark">N<span>.</span></span><span className="brand-name">{content.name}</span></a>
      <nav aria-label="Main navigation"><a href="#work">Work</a><a href="#about">About</a><a href="#experience">Experience</a></nav>
      <a className="header-cta" href="#contact">Let&apos;s talk <span>↗</span></a>
    </header>
    <main id="home">
      <section className="hero wrap">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot"></span><span>{content.availability}</span></div>
          <p className="hero-intro">HELLO, I&apos;M <span>{content.name}</span> <span className="hero-role">{content.role}</span></p>
          <h1>{content.headline}</h1>
          <p className="hero-description">{content.intro}</p>
          <div className="hero-actions"><a className="button button-dark" href="#work">Explore my work <span>↘</span></a><a className="text-link" href="#about">More about me <span>→</span></a></div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-grid"></div><span className="art-cross cross-one">✳</span><span className="art-cross cross-two">✳</span>
          <div className="art-orbit orbit-one"></div><div className="art-orbit orbit-two"></div>
          <div className="art-core"><span>N<span>.</span></span></div>
          <div className="art-caption"><span>INDEPENDENT BY NATURE</span><span>CREATIVE AT HEART ↗</span></div>
          <span className="art-index">PORTFOLIO / 01</span>
        </div>
        <div className="hero-bottom"><span>SCROLL TO EXPLORE <span>↓</span></span><span>{content.location}</span><span>DESIGNED WITH PURPOSE ✳</span></div>
      </section>
      <section id="work" className="section work-section"><div className="wrap">
        <div className="section-heading"><div><p className="section-kicker"><span>01 /</span> SELECTED WORK</p><h2>Ideas into <em>action.</em></h2></div><p>A selection of things I&apos;ve brought to life, from first thought to final detail.</p></div>
        <div id="projects" className="project-grid">
          {!content.projects.length && <p className="empty-state">New work is on its way. Check back soon.</p>}
          {content.projects.map((project, index) => <article className="project-card" key={index}>
            <div className={`project-visual visual-${index % 4}`}><span className="project-number">{String(index + 1).padStart(2, '0')}</span><span className="project-symbol" aria-hidden="true">{['✳', '◒', '✦', '◎'][index % 4]}</span><span className="project-visual-label">{project.category || 'SELECTED PROJECT'}</span></div>
            <div className="project-info"><div className="project-title-row"><h3>{project.title}</h3>{project.url && <a className="project-link" href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.title}`}>↗</a>}</div><p>{project.description}</p><div className="project-meta"><span>{project.category}</span><span>{project.year}</span></div></div>
          </article>)}
        </div>
      </div></section>
      <section id="about" className="section about-section wrap">
        <div className="about-label"><p className="section-kicker"><span>02 /</span> A LITTLE ABOUT ME</p><div className="about-illustration" aria-hidden="true"><span>✳</span><small>ALWAYS<br />CURIOUS.</small></div></div>
        <div className="about-copy"><h2>Good work starts with <em>being curious.</em></h2><p>{content.about}</p><div className="skills-heading">THINGS I BRING TO THE TABLE <span>↘</span></div><div id="skills" className="skill-list">{content.skills.length ? content.skills.map((skill, index) => <span className="skill-pill" key={index}>{skill}</span>) : <p className="empty-state">More to come.</p>}</div></div>
      </section>
      <section id="experience" className="section experience-section"><div className="wrap">
        <div className="section-heading"><div><p className="section-kicker"><span>03 /</span> THE JOURNEY</p><h2>Along the <em>way.</em></h2></div><p>A little context on where I&apos;ve been and what I&apos;ve learned.</p></div>
        <div id="experience-list" className="experience-list">{!content.experience.length && <p className="empty-state">The story is still unfolding. More details coming soon.</p>}{content.experience.map((item, index) => <article className="experience-row" key={index}><div className="experience-details"><span className="experience-type">{item.type}</span><h3>{item.title}</h3><p>{item.description}</p></div><div className="experience-org"><strong>{item.organization}</strong><span>{item.period}</span></div></article>)}</div>
      </div></section>
      <section id="contact" className="contact-section"><div className="wrap contact-inner"><p className="section-kicker"><span>04 /</span> WHAT&apos;S NEXT?</p><div className="contact-row"><div><h2>Let&apos;s make something <em>matter.</em></h2><p>Have an idea, a question, or just want to say hello? I&apos;d love to hear from you.</p><div id="contact-links" className="contact-links">{links.length ? links.map(([label, href]) => <a href={href} key={label} {...(!href.startsWith('mailto:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label} ↗</a>) : <span className="contact-placeholder">Contact details coming soon.</span>}</div></div><div className="contact-star" aria-hidden="true">✳</div></div></div></section>
    </main>
    <footer className="site-footer wrap"><span>© {new Date().getFullYear()} {content.name}</span><span>MADE WITH INTENTION ✳</span><a href="#home">BACK TO TOP ↑</a></footer>
  </div>;
}
