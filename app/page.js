import { readContent } from '../lib/portfolio';
import { SiteHeader, SiteFooter, ContactBanner } from './site-components';
import ProjectMedia from './project-media';
import ProfileImage from './profile-image';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const content = await readContent();
  return { title: `${content.name} | ${content.consultancyRole}`, description: content.consultancyIntro };
}

export default async function Home() {
  const content = await readContent();
  return <div className="page-shell" id="top">
    <SiteHeader name={content.name} />
    <main id="home">
      <section className="hero wrap animate-fade-in">
        <div className="hero-copy">
          <div className="eyebrow animate-delay-1"><span className="status-dot"></span><span>{content.availability}</span></div>
          <p className="hero-intro animate-delay-1">{content.consultancyRole}</p>
          <h1 className="animate-delay-2">{content.consultancyTitle}</h1>
          <p className="hero-description animate-delay-2">{content.consultancyIntro}</p>
          <div className="hero-actions animate-delay-3"><Link className="button button-dark" href="/services">Explore services <span>↗</span></Link>{content.resume ? <a className="text-link" href={content.resume} download>Download résumé <span>↓</span></a> : <Link className="text-link" href="/about">More about me <span>→</span></Link>}</div>
        </div>
        <div className="hero-art">
          <div className={`profile-portrait animate-delay-3${content.profileImage ? '' : ' portrait-placeholder'}`}>
            {content.profileImage ? <ProfileImage src={content.profileImage} name={content.name} /> : <div className="art-core" aria-hidden="true"><span>{content.name.trim().charAt(0).toUpperCase()}<span>.</span></span></div>}
            <div className="portrait-caption"><span>{content.name}</span><small>{content.consultancyRole}</small></div>
          </div>
        </div>
        <div className="hero-bottom"><span>SCROLL TO EXPLORE <span>↓</span></span><span>{content.location}</span><span>{content.consultancyTagline}</span></div>
      </section>
      <section className="impact-strip animate-fade-in animate-delay-1"><div className="wrap impact-inner"><div><strong>{content.consultancyExperience}</strong><span>YEARS OF EXPERIENCE</span></div><div><strong>{String(content.services.length).padStart(2, '0')}</strong><span>AREAS OF EXPERTISE</span></div><p>{content.consultancyTagline}</p></div></section>
      <section className="section wrap animate-fade-in animate-delay-1"><div className="section-heading"><div><p className="section-kicker"><span>WHAT I DO /</span> PRACTICAL SUPPORT</p><h2>Better systems. <em>Lasting impact.</em></h2></div><p>Hands-on consulting, training and technical assistance for organizations working in the development sector.</p></div><div className="expertise-grid">{content.services.map((service, index) => <Link className="expertise-card" key={service.id} href={`/services#${service.id}`}><span>{String(index + 1).padStart(2, '0')} /</span><h3>{service.title}</h3><p>{service.description}</p><b>↗</b></Link>)}</div></section>
      <section className="section audience-section animate-fade-in animate-delay-2"><div className="wrap"><div className="section-heading"><div><p className="section-kicker"><span>THE DIFFERENCE /</span> WHY WORK WITH ME</p><h2>Practical expertise. <em>People-first support.</em></h2></div></div><div className="audience-list">{content.consultancyReasons.split('\n').map((item) => item.trim()).filter(Boolean).map((item, index) => <div key={index}><span>↗</span>{item}</div>)}</div></div></section>
      <section id="work" className="section work-section animate-fade-in animate-delay-2"><div className="wrap">
        <div className="section-heading"><div><p className="section-kicker"><span>01 /</span> SELECTED WORK</p><h2>Ideas into <em>action.</em></h2></div><p>A selection of things I&apos;ve brought to life, from first thought to final detail.</p></div>
        <div id="projects" className="project-grid">
          {!content.projects.length && <p className="empty-state">New work is on its way. Check back soon.</p>}
          {content.projects.map((project, index) => <article className="project-card" key={index}>
            <ProjectMedia title={project.title} category={project.category} image={project.image} video={project.video} index={index} />
            <div className="project-info"><div className="project-title-row"><h3>{project.title}</h3>{project.url && <a className="project-link" href={project.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.title}`}>↗</a>}</div><p>{project.description}</p><div className="project-meta"><span>{project.category}</span><span>{project.year}</span></div></div>
          </article>)}
        </div>
      </div></section>
      <section id="about" className="section about-section wrap animate-fade-in animate-delay-3">
        <div className="about-label"><p className="section-kicker"><span>02 /</span> A LITTLE ABOUT ME</p><div className="about-illustration" aria-hidden="true"><span>✳</span><small>ALWAYS<br />CURIOUS.</small></div></div>
        <div className="about-copy"><h2>{content.headline}</h2><p className="preserve-lines">{content.intro}</p><p className="preserve-lines">{content.about}</p>{content.role && <p>{content.role}</p>}<Link className="text-link" href="/about">Read my consultancy profile →</Link><div className="skills-heading">THINGS I BRING TO THE TABLE <span>↘</span></div><div id="skills" className="skill-list">{content.skills.length ? content.skills.map((skill, index) => <span className="skill-pill" key={index}>{skill}</span>) : <p className="empty-state">More to come.</p>}</div></div>
      </section>
      <section id="experience" className="section experience-section animate-fade-in animate-delay-3"><div className="wrap">
        <div className="section-heading"><div><p className="section-kicker"><span>03 /</span> THE JOURNEY</p><h2>Along the <em>way.</em></h2></div><p>A little context on where I&apos;ve been and what I&apos;ve learned.</p></div>
        <div id="experience-list" className="experience-list">{!content.experience.length && <p className="empty-state">The story is still unfolding. More details coming soon.</p>}{content.experience.map((item, index) => <article className="experience-row" key={index}><div className="experience-details"><span className="experience-type">{item.type}</span><h3>{item.title}</h3><p>{item.description}</p></div><div className="experience-org"><strong>{item.organization}</strong><span>{item.period}</span></div></article>)}</div>
      </div></section>
      <ContactBanner email={content.email} phone={content.phone} linkedin={content.linkedin} github={content.github} socials={content.socials} />
    </main>
    <SiteFooter name={content.name} />
  </div>;
}
