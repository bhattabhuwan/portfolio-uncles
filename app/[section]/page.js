import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readContent } from '../../lib/portfolio';
import { ContactBanner, PageIntro, ServiceCards, SiteFooter, SiteHeader } from '../site-components';
import { gmailHref } from '../../lib/email';
import { SocialIcon } from '../social-icon';
import { isUploadedMediaUrl, resourceDownloadUrl } from '../../lib/media-url';

export const dynamic = 'force-dynamic';

const pages = {
  about: ['About', 'Development Sector Consulting Professional'],
  services: ['Services', 'NGO Financial Management & Compliance Consulting'],
  'capacity-assessment': ['Capacity Assessment', 'NGO Capacity Assessment & Due Diligence'],
  training: ['Training', 'NGO Financial Management & Compliance Training'],
  'excel-solutions': ['Tools and Technology', 'Excel Tools & Technology for Financial Management'],
  resources: ['Resources', 'Development Sector Resources'],
  contact: ['Contact', 'Contact a Development Sector Consultant']
};

export async function generateMetadata({ params }) {
  const { section } = await params;
  if (!Object.hasOwn(pages, section)) return {};
  const content = await readContent();
  return { title: `${pages[section][1]} | ${content.name}`, description: content.consultancyIntro };
}

export default async function ConsultancyPage({ params }) {
  const { section } = await params;
  if (!Object.hasOwn(pages, section)) notFound();
  const content = await readContent();
  const selected = section === 'capacity-assessment' ? content.services.filter((item) => item.id === 'capacity') : content.services.filter((item) => item.id === 'training');
  const audiences = content.consultancyAudience.split('\n').map((item) => item.trim()).filter(Boolean);

  return <div id="top" className="page-shell">
    <SiteHeader name={content.name} />
    <main>
      {section === 'about' && <>
        <PageIntro label="ABOUT ME" title="Experience grounded in practical solutions." description={content.consultancyRole} />
        <section className="section wrap prose-layout"><div><p className="section-kicker"><span>01 /</span> MY PROFILE</p><h2>{content.headline}</h2></div><div className="prose-copy"><p className="preserve-lines">{content.intro}</p><p className="preserve-lines">{content.about}</p>{content.role && <p>{content.role}</p>}<div className="skills-heading">THINGS I BRING TO THE TABLE <span>↘</span></div><div className="skill-list">{content.skills.length ? content.skills.map((skill, index) => <span className="skill-pill" key={index}>{skill}</span>) : <p className="empty-state">More to come.</p>}</div>{content.consultancyApproach.trim() && <><h3>My professional approach</h3><p className="preserve-lines">{content.consultancyApproach}</p></>}{content.consultancyMission.trim() && <><h3>My mission</h3><p className="preserve-lines">{content.consultancyMission}</p></>}{content.consultancyVision.trim() && <><h3>My vision</h3><p className="preserve-lines">{content.consultancyVision}</p></>}</div></section>
        <section className="section audience-section"><div className="wrap"><div className="section-heading"><div><p className="section-kicker"><span>02 /</span> WHO I WORK WITH</p><h2>Partnerships with <em>purpose.</em></h2></div></div><div className="audience-list">{audiences.map((item, index) => <div key={index}><span>↗</span>{item}</div>)}</div></div></section>
      </>}
      {section === 'services' && <>
        <PageIntro label="SERVICES" title="Thoughtful support for stronger organizations." description="Practical consulting, technical assistance and capacity development tailored to your organization." />
        <section className="section wrap"><div className="section-heading"><div><p className="section-kicker"><span>AREAS OF EXPERTISE /</span> HOW I CAN HELP</p><h2>Solutions built around <em>your needs.</em></h2></div></div>{content.services.length ? <ServiceCards services={content.services} /> : <p className="empty-state">Service information is being updated.</p>}</section>
      </>}
      {(section === 'capacity-assessment' || section === 'training') && <>
        <PageIntro label={section === 'training' ? 'TRAINING & TECHNICAL ASSISTANCE' : 'CAPACITY ASSESSMENT'} title={selected[0]?.title || pages[section][0]} description={selected[0]?.description || 'Contact me to discuss your organization’s needs.'} />
        <section className="section wrap"><div className="section-heading"><div><p className="section-kicker"><span>THE OFFERING /</span> PRACTICAL SUPPORT</p><h2>Focused on <em>real-world results.</em></h2></div></div>{selected.length ? <ServiceCards services={selected.map((item) => ({ ...item, id: `detail-${item.id}` }))} /> : <p className="empty-state">More information is being prepared.</p>}<Link className="service-link" href="/services">← View all services</Link></section>
      </>}
      {section === 'excel-solutions' && <>
        <PageIntro label="TOOLS AND TECHNOLOGY" title="Practical tools for better decisions." description="Customized Excel tools to simplify financial operations, improve accuracy and turn information into useful insights." />
        <section className="section wrap"><div className="section-heading"><div><p className="section-kicker"><span>TOOLS &amp; AUTOMATION /</span> MADE FOR YOUR WORK</p><h2>From spreadsheets to <em>solutions.</em></h2></div><p>Tools can be tailored to the systems, workflows and reporting needs of your organization.</p></div><div className="tool-grid">{content.tools.map((tool, index) => <article className="tool-card" key={index}><span>EXCEL TOOL / {String(index + 1).padStart(2, '0')}</span><h3>{tool.title}</h3><p>{tool.description}</p></article>)}</div>{!content.tools.length && <p className="empty-state">Tool information is being updated.</p>}</section>
      </>}
      {section === 'resources' && <>
        <PageIntro label="RESOURCES" title="Knowledge worth sharing." description="Practical resources for stronger financial management, compliance and organizational systems." />
        <section className="section wrap"><div className="section-heading"><div><p className="section-kicker"><span>LIBRARY /</span> RESOURCES</p><h2>Useful tools for <em>your team.</em></h2></div></div>{content.resources.length ? <div className="tool-grid">{content.resources.map((resource, index) => <article className="tool-card" key={index}><span>RESOURCE / {String(index + 1).padStart(2, '0')}</span><h3>{resource.title}</h3><p>{resource.description}</p><a className="service-link" href={resourceDownloadUrl(resource.url)} {...(resource.url.startsWith('/media/') || isUploadedMediaUrl(resource.url, 'pdf') ? { download: true } : { target: '_blank', rel: 'noopener noreferrer' })}>Open resource ↗</a></article>)}</div> : <p className="empty-state">Resources will be added here when they are ready.</p>}</section>
      </>}
      {section === 'contact' && <>
        <PageIntro label="CONTACT" title="Let’s work together." description="Looking for support in financial management, organizational capacity, compliance or institutional strengthening? Let’s discuss your needs." />
        <section className="section wrap prose-layout"><div><p className="section-kicker"><span>GET IN TOUCH /</span> CONSULTANCY INQUIRIES</p><h2>Start a <em>conversation.</em></h2></div><div className="prose-copy"><h3>Areas of engagement</h3><ul className="contact-service-list">{content.services.map((service) => <li key={service.id}>{service.title}</li>)}</ul>{content.email ? <p><a className="button button-dark" href={gmailHref(content.email)} target="_blank" rel="noopener noreferrer">Send an email <span>↗</span></a></p> : <p>Email details will be added soon.</p>}{content.phone && <p><strong>Phone:</strong> <a className="service-link" href={`tel:${content.phone.replace(/[^\d+]/g, '')}`}>{content.phone}</a></p>}{content.location && <p><strong>Location:</strong> {content.location}</p>}{content.linkedin && <p><a className="service-link" href={content.linkedin} target="_blank" rel="noopener noreferrer"><SocialIcon type="linkedin" size={14} /> Connect on LinkedIn ↗</a></p>}{content.github && <p><a className="service-link" href={content.github} target="_blank" rel="noopener noreferrer"><SocialIcon type="github" size={14} /> View GitHub ↗</a></p>}{(content.socials || []).filter((s) => s.value && s.value.trim()).map((item, index) => <p key={index}><a className="service-link" href={item.type === 'email' ? gmailHref(item.value) : item.type === 'phone' ? `tel:${item.value.replace(/[^\d+]/g, '')}` : item.value} target={item.type === 'phone' ? '_self' : '_blank'} rel={item.type === 'phone' ? undefined : 'noopener noreferrer'}><SocialIcon type={item.type} size={14} /> {item.label || item.type} <span style={{ opacity: 0.7 }}>↗</span></a></p>)}</div></section>
      </>}
      {section !== 'contact' && <ContactBanner email={content.email} phone={content.phone} linkedin={content.linkedin} github={content.github} socials={content.socials} />}
    </main>
    <SiteFooter name={content.name} />
  </div>;
}
