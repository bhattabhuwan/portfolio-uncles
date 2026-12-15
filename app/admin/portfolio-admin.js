'use client';

import { useEffect, useState } from 'react';

const textFields = ['name', 'role', 'availability', 'headline', 'intro', 'about', 'location', 'email', 'linkedin', 'github'];
const emptyProject = { title: '', category: '', description: '', url: '', year: '' };
const emptyExperience = { title: '', organization: '', period: '', description: '', type: 'Experience' };

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed.');
  return body;
}

export default function Admin() {
  const [content, setContent] = useState(null);
  const [csrf, setCsrf] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function openEditor(token) {
    const data = await request('/api/content');
    setContent({ ...data, skills: data.skills.join('\n') });
    setCsrf(token);
  }

  useEffect(() => {
    request('/api/session').then((session) => openEditor(session.csrf)).catch((error) => {
      if (error.message !== 'Please sign in.') setNotice({ message: error.message, error: true });
    }).finally(() => setLoading(false));
  }, []);

  async function login(event) {
    event.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      const result = await request('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      setPassword('');
      await openEditor(result.csrf);
    } catch (error) {
      setNotice({ message: error.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    setNotice(null);
    setBusy(true);
    const data = Object.fromEntries(textFields.map((key) => [key, content[key].trim()]));
    data.skills = content.skills.split('\n').map((skill) => skill.trim()).filter(Boolean);
    data.projects = content.projects.map((item) => Object.fromEntries(Object.entries(item).map(([key, value]) => [key, value.trim()])));
    data.experience = content.experience.map((item) => Object.fromEntries(Object.entries(item).map(([key, value]) => [key, value.trim()])));
    try {
      await request('/api/content', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(data) });
      setNotice({ message: 'Changes saved. Your portfolio is up to date.' });
    } catch (error) {
      setNotice({ message: error.message, error: true });
    } finally {
      setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await request('/api/logout', { method: 'POST', headers: { 'X-CSRF-Token': csrf } });
      setCsrf('');
      setContent(null);
      setNotice({ message: 'You have signed out.' });
    } catch (error) {
      setNotice({ message: error.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  function update(key, value) {
    setContent((current) => ({ ...current, [key]: value }));
  }

  function updateItem(group, index, key, value) {
    setContent((current) => ({ ...current, [group]: current[group].map((item, i) => i === index ? { ...item, [key]: value } : item) }));
  }

  function input(label, key, options = {}) {
    const props = { name: key, value: content[key], onChange: (event) => update(key, event.target.value), maxLength: options.maxLength || 5000, required: options.required };
    return <label className={options.full ? 'full' : undefined}>{label}{options.multiline ? <textarea {...props} rows={options.rows || 3} /> : <input {...props} type={options.type || 'text'} placeholder={options.placeholder} />}{options.hint && <small>{options.hint}</small>}</label>;
  }

  function itemField(group, index, label, key, options = {}) {
    const props = { name: key, value: content[group][index][key], onChange: (event) => updateItem(group, index, key, event.target.value), required: options.required };
    return <label className={options.full ? 'full' : undefined}>{label}{options.select ? <select {...props}><option>Experience</option><option>Education</option></select> : options.multiline ? <textarea {...props} rows={3} maxLength={5000} /> : <input {...props} type={options.type || 'text'} maxLength={5000} />}</label>;
  }

  function itemCards(group) {
    return content[group].map((item, index) => <div className="repeat-card" key={index}>
      <div className="repeat-heading"><strong>{group === 'projects' ? 'Project' : 'Experience / education'}</strong><button className="remove-button" type="button" onClick={() => update(group, content[group].filter((_, i) => i !== index))}>Remove</button></div>
      <div className="form-grid">
        {group === 'projects' ? <>
          {itemField(group, index, 'Project title', 'title', { required: true })}{itemField(group, index, 'Category', 'category')}{itemField(group, index, 'Year', 'year')}{itemField(group, index, 'Project URL', 'url', { type: 'url' })}{itemField(group, index, 'Description', 'description', { multiline: true, full: true })}
        </> : <>
          {itemField(group, index, 'Title', 'title', { required: true })}{itemField(group, index, 'Organization or school', 'organization')}{itemField(group, index, 'Period', 'period')}{itemField(group, index, 'Type', 'type', { select: true })}{itemField(group, index, 'Description', 'description', { multiline: true, full: true })}
        </>}
      </div>
    </div>);
  }

  return <div className="admin-body">
    <header className="admin-header wrap"><a className="brand" href="/"><span className="brand-mark">N<span>.</span></span><span className="brand-name">Portfolio admin</span></a><div><a className="text-link" href="/" target="_blank" rel="noopener">View site ↗</a>{content && <button className="quiet-button" type="button" onClick={logout} disabled={busy}>Sign out</button>}</div></header>
    <main className="admin-main wrap">
      {notice && <div className={`notice${notice.error ? ' error' : ''}`} role="status">{notice.message}</div>}
      {loading ? <p>Loading…</p> : !content ? <section className="login-panel">
        <p className="section-kicker"><span>WELCOME BACK /</span> ADMIN ACCESS</p><h1>Your space to <em>make it yours.</em></h1><p>Sign in to update the content on your portfolio.</p>
        <form onSubmit={login}><label htmlFor="password">Admin password</label><input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /><button className="button button-dark" type="submit" disabled={busy}>Sign in <span>→</span></button></form>
      </section> : <section>
        <div className="editor-heading"><div><p className="section-kicker"><span>YOUR PORTFOLIO /</span> CONTENT EDITOR</p><h1>Make it <em>yours.</em></h1><p>Changes appear on your website after you save.</p></div><button form="content-form" className="button button-dark" type="submit" disabled={busy}>Save changes <span>↗</span></button></div>
        <form id="content-form" onSubmit={save}>
          <div className="editor-card"><div className="editor-card-title"><span>01</span><div><h2>The introduction</h2><p>The first impression visitors see.</p></div></div><div className="form-grid">
            {input('Name', 'name', { required: true })}{input('Role', 'role')}{input('Availability', 'availability')}{input('Location', 'location')}{input('Headline', 'headline', { required: true, full: true })}{input('Introduction', 'intro', { multiline: true, full: true })}
          </div></div>
          <div className="editor-card"><div className="editor-card-title"><span>02</span><div><h2>About &amp; skills</h2><p>Tell your story in your own words.</p></div></div><div className="form-grid">
            {input('About you', 'about', { multiline: true, full: true, rows: 5 })}{input('Skills', 'skills', { multiline: true, full: true, rows: 4, maxLength: 5100, hint: 'Enter one skill per line.' })}
          </div></div>
          <div className="editor-card"><div className="editor-card-title"><span>03</span><div><h2>Projects</h2><p>Showcase the work you&apos;re proud of.</p></div></div><div className="repeat-list">{itemCards('projects')}</div><button className="outline-button" type="button" onClick={() => update('projects', [...content.projects, { ...emptyProject }])}>+ Add project</button></div>
          <div className="editor-card"><div className="editor-card-title"><span>04</span><div><h2>Experience &amp; education</h2><p>Add the milestones along your journey.</p></div></div><div className="repeat-list">{itemCards('experience')}</div><button className="outline-button" type="button" onClick={() => update('experience', [...content.experience, { ...emptyExperience }])}>+ Add experience or education</button></div>
          <div className="editor-card"><div className="editor-card-title"><span>05</span><div><h2>Get in touch</h2><p>Choose how people can reach you.</p></div></div><div className="form-grid">
            {input('Email', 'email', { type: 'email' })}{input('LinkedIn URL', 'linkedin', { type: 'url', placeholder: 'https://' })}{input('GitHub URL', 'github', { type: 'url', placeholder: 'https://' })}
          </div></div>
          <div className="editor-bottom"><p>Your content is stored on this computer.</p><button className="button button-dark" type="submit" disabled={busy}>Save changes <span>↗</span></button></div>
        </form>
      </section>}
    </main>
  </div>;
}
