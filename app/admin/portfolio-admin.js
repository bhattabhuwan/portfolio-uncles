'use client';

import { upload as uploadToBlob } from '@vercel/blob/client';
import { useEffect, useRef, useState } from 'react';
import { isUploadedMediaUrl } from '../../lib/media-url';

const textFields = ['name', 'role', 'availability', 'headline', 'intro', 'about', 'location', 'email', 'phone', 'linkedin', 'github', 'profileImage', 'resume', 'consultancyRole', 'consultancyExperience', 'consultancyTitle', 'consultancyIntro', 'consultancyTagline', 'consultancyAbout', 'consultancyApproach', 'consultancyMission', 'consultancyVision', 'consultancyAudience', 'consultancyReasons'];
const emptyProject = { title: '', category: '', description: '', url: '', year: '', image: '', video: '' };
const emptyExperience = { title: '', organization: '', period: '', description: '', type: 'Experience' };
const emptyTool = { title: '', description: '' };
const emptyResource = { title: '', description: '', url: '' };
const navigation = [
  { id: 'overview', label: 'Overview', icon: '◫' },
  { id: 'profile', label: 'Profile & résumé', icon: '◉' },
  { id: 'about', label: 'About & skills', icon: '✳' },
  { id: 'projects', label: 'Projects', icon: '▦' },
  { id: 'experience', label: 'Experience', icon: '◷' },
  { id: 'consultancy', label: 'Consultancy profile', icon: '◇' },
  { id: 'services', label: 'Services', icon: '⌘' },
  { id: 'tools', label: 'Tools and technology', icon: '▤' },
  { id: 'resources', label: 'Resources', icon: '▣' },
  { id: 'contact', label: 'Contact details', icon: '✉' },
  { id: 'security', label: 'Account security', icon: '◈' }
];

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed.');
  return body;
}

function MediaField({ label, kind, value, onComplete, onUpload, busy, dirty }) {
  const inputRef = useRef(null);
  const [status, setStatus] = useState(null);
  const accept = kind === 'image' ? 'image/jpeg,image/png,image/webp' : kind === 'video' ? 'video/mp4,video/webm' : 'application/pdf';
  const hint = kind === 'image' ? 'JPG, PNG or WebP · up to 8 MB' : kind === 'video' ? 'MP4 or WebM · up to 50 MB' : 'PDF · up to 10 MB';

  async function selectFile(event) {
    const input = event.currentTarget;
    const file = input.files[0];
    if (!file) return;
    setStatus({ message: `Uploading ${file.name}…` });
    try {
      const url = await onUpload(file, kind);
      onComplete(url);
      setStatus({ url, filename: file.name });
    } catch (error) {
      input.value = '';
      setStatus({ error: true, message: error.message });
    }
  }

  function removeFile() {
    if (inputRef.current) inputRef.current.value = '';
    setStatus(null);
    onComplete('');
  }

  return <div className="media-field full">
    <label>{label}<input ref={inputRef} type="file" accept={accept} disabled={busy} onClick={(event) => { event.currentTarget.value = ''; }} onChange={selectFile} /><small>{hint}</small></label>
    {status && (!status.url || status.url === value) && <p className={`media-status${status.error ? ' error' : ''}`} role="status">{status.filename ? `${status.filename} uploaded. ${dirty ? 'Save changes to publish it.' : 'Changes saved.'}` : status.message}</p>}
    {value && <div className="media-preview">{kind === 'image' ? <img src={value} alt="" /> : kind === 'video' ? <video src={value} controls preload="metadata" /> : <a className="text-link" href={value} target="_blank" rel="noopener">View uploaded résumé ↗</a>}<button type="button" className="remove-button" disabled={busy} onClick={removeFile}>Remove {label.toLowerCase()}</button></div>}
  </div>;
}

export default function Admin() {
  const [content, setContent] = useState(null);
  const [csrf, setCsrf] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetStep, setResetStep] = useState(null);
  const [resetCode, setResetCode] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [setup, setSetup] = useState(null);
  const [uploadMode, setUploadMode] = useState('local');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('overview');
  const [savedContent, setSavedContent] = useState('');
  const handlingInvalid = useRef(false);
  const dirty = content !== null && JSON.stringify(content) !== savedContent;

  async function openEditor(token) {
    const data = await request('/api/content');
    const editable = { ...data, skills: data.skills.join('\n') };
    setContent(editable);
    setSavedContent(JSON.stringify(editable));
    setActiveSection('overview');
    setCsrf(token);
  }

  useEffect(() => {
    if (!dirty) return;
    function warnBeforeLeaving(event) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [dirty]);

  useEffect(() => {
    async function initialize() {
      try {
        const status = await request('/api/setup');
        setSetup(!status.configured);
        setUploadMode(status.uploadMode || 'local');
        if (status.configured) {
          try {
            const session = await request('/api/session');
            await openEditor(session.csrf);
          } catch (error) {
            if (error.message !== 'Please sign in.') throw error;
          }
        }
      } catch (error) {
        setNotice({ message: error.message, error: true });
      } finally {
        setLoading(false);
      }
    }
    initialize();
  }, []);

  async function requestCode(event) {
    event.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      const result = await request('/api/forgot-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username }) });
      setResetStep('confirm');
      setNotice({ message: result.message || 'If the username is correct, a 6-digit code has been sent to the administrator email. It expires in 15 minutes.' });
    } catch (error) {
      setNotice({ message: error.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  async function confirmCode(event) {
    event.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      await request('/api/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, code: resetCode.trim(), newPassword: resetPassword }) });
      setResetStep(null);
      setResetCode('');
      setResetPassword('');
      setNotice({ message: 'Password updated. Sign in with your new password.' });
    } catch (error) {
      setNotice({ message: error.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  async function login(event) {
    event.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      if (setup && password !== confirmPassword) throw new Error('Passwords do not match.');
      const result = await request(setup ? '/api/setup' : '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      setPassword('');
      setConfirmPassword('');
      setSetup(false);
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
    data.projects = content.projects.map((item) => Object.fromEntries(Object.keys(emptyProject).map((key) => [key, item[key].trim()])));
    data.experience = content.experience.map((item) => Object.fromEntries(Object.keys(emptyExperience).map((key) => [key, item[key].trim()])));
    data.services = content.services.map((item) => Object.fromEntries(['id', 'title', 'description', 'items'].map((key) => [key, item[key].trim()])));
    data.tools = content.tools.map((item) => Object.fromEntries(Object.keys(emptyTool).map((key) => [key, item[key].trim()])));
    data.resources = content.resources.map((item) => Object.fromEntries(Object.keys(emptyResource).map((key) => [key, item[key].trim()])));
    data.socials = content.socials.map((item) => ({ type: item.type.trim(), label: item.label.trim(), value: item.value.trim() }));
    try {
      await request('/api/content', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(data) });
      setSavedContent(JSON.stringify(content));
      setNotice({ message: 'Changes saved. Your portfolio is up to date.' });
    } catch (error) {
      setNotice({ message: error.message, error: true });
    } finally {
      setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function logout() {
    if (dirty && !window.confirm('You have unsaved changes. Sign out and discard them?')) return;
    setBusy(true);
    try {
      await request('/api/logout', { method: 'POST', headers: { 'X-CSRF-Token': csrf } });
      setCsrf('');
      setContent(null);
      setSavedContent('');
      setNotice({ message: 'You have signed out.' });
    } catch (error) {
      setNotice({ message: error.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  function showInvalidField(event) {
    event.preventDefault();
    if (handlingInvalid.current) return;
    handlingInvalid.current = true;
    const field = event.target;
    const section = field.closest('[data-editor-section]')?.dataset.editorSection;
    if (section) setActiveSection(section);
    setNotice({ message: 'Please check the highlighted field before saving.', error: true });
    setTimeout(() => {
      field.focus();
      handlingInvalid.current = false;
    }, 0);
  }

  async function changePassword(event) {
    event.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      if (newPassword !== confirmNewPassword) throw new Error('New passwords do not match.');
      const result = await request('/api/password', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify({ currentPassword, newPassword }) });
      setCsrf(result.csrf);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setNotice({ message: 'Password changed. Other sessions have been signed out.' });
    } catch (error) {
      setNotice({ message: error.message, error: true });
    } finally {
      setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function upload(file, kind) {
    setNotice(null);
    setBusy(true);
    try {
      if (uploadMode === 'blob') {
        const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/webm': 'webm', 'application/pdf': 'pdf' };
        const extension = extensions[file.type];
        const allowed = kind === 'image' ? ['jpg', 'png', 'webp'] : kind === 'video' ? ['mp4', 'webm'] : ['pdf'];
        if (!extension || !allowed.includes(extension)) throw new Error('Unsupported or invalid file type.');
        const randomName = new Uint8Array(32);
        crypto.getRandomValues(randomName);
        const pathname = `${Array.from(randomName, (byte) => byte.toString(16).padStart(2, '0')).join('')}.${extension}`;
        const blob = await uploadToBlob(pathname, file, {
          access: 'public',
          handleUploadUrl: '/api/upload',
          clientPayload: kind,
          headers: { 'X-CSRF-Token': csrf },
          contentType: file.type
        });
        return blob.url;
      }
      const result = await request('/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-CSRF-Token': csrf, 'X-Upload-Kind': kind }, body: file });
      return result.url;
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
      <div className="repeat-heading"><strong>{group === 'projects' ? 'Project' : 'Experience / education'}</strong><button className="remove-button" type="button" disabled={busy} onClick={() => update(group, content[group].filter((_, i) => i !== index))}>Remove</button></div>
      <div className="form-grid">
        {group === 'projects' ? <>
          {itemField(group, index, 'Project title', 'title', { required: true })}{itemField(group, index, 'Category', 'category')}{itemField(group, index, 'Year', 'year')}{itemField(group, index, 'Project URL', 'url', { type: 'url' })}{itemField(group, index, 'Description', 'description', { multiline: true, full: true })}
          <MediaField label="Project photo" kind="image" value={item.image} onComplete={(url) => updateItem(group, index, 'image', url)} onUpload={upload} busy={busy} dirty={dirty} />
          <MediaField label="Project video" kind="video" value={item.video} onComplete={(url) => updateItem(group, index, 'video', url)} onUpload={upload} busy={busy} dirty={dirty} />
        </> : <>
          {itemField(group, index, 'Title', 'title', { required: true })}{itemField(group, index, 'Organization or school', 'organization')}{itemField(group, index, 'Period', 'period')}{itemField(group, index, 'Type', 'type', { select: true })}{itemField(group, index, 'Description', 'description', { multiline: true, full: true })}
        </>}
      </div>
    </div>);
  }

  function consultancyCards(group) {
    const label = group === 'services' ? 'Service' : group === 'tools' ? 'Excel tool' : 'Resource';
    return content[group].map((item, index) => <div className="repeat-card" key={index}>
      <div className="repeat-heading"><strong>{label} {index + 1}</strong><button className="remove-button" type="button" disabled={busy} onClick={() => update(group, content[group].filter((_, i) => i !== index))}>Remove</button></div>
      <div className="form-grid">
        {itemField(group, index, `${label} title`, 'title', { required: true })}
        {itemField(group, index, `${label} description`, 'description', { multiline: true })}
        {group === 'services' && itemField(group, index, 'Service details (one per line)', 'items', { multiline: true, full: true })}
        {group === 'resources' && <>
          {itemField(group, index, 'Resource URL or uploaded PDF', 'url', { required: true, full: true })}
          <MediaField label="Resource PDF" kind="resume" value={isUploadedMediaUrl(item.url, 'pdf') ? item.url : ''} onComplete={(url) => updateItem(group, index, 'url', url)} onUpload={upload} busy={busy} dirty={dirty} />
        </>}
      </div>
    </div>);
  }

  return <div className="admin-body">
    <header className="admin-header wrap"><a className="brand" href="/"><span className="brand-mark">N<span>.</span></span><span className="brand-name">Portfolio admin</span></a><div><a className="text-link" href="/" target="_blank" rel="noopener">View site ↗</a>{content && <button className="quiet-button" type="button" onClick={logout} disabled={busy}>Sign out</button>}</div></header>
    <main className={`admin-main wrap${content ? ' admin-main-dashboard' : ''}`}>
      {notice && <div className={`notice${notice.error ? ' error' : ''}`} role="status">{notice.message}</div>}
      {loading ? <p>Loading…</p> : setup === null ? <button className="outline-button" type="button" onClick={() => window.location.reload()}>Try again</button> : !content ? <section className="login-panel">
        <p className="section-kicker"><span>{setup ? 'GET STARTED /' : 'WELCOME BACK /'}</span> ADMIN ACCESS</p><h1>Your space to <em>make it yours.</em></h1><p>{setup ? 'Create the only administrator account for this portfolio. Registration closes after setup.' : 'Sign in to update the content on your portfolio.'}</p>
        {resetStep ? <form onSubmit={resetStep === 'request' ? requestCode : confirmCode}>
          <label htmlFor="username">Username</label><input id="username" autoComplete="username" required minLength={3} maxLength={50} pattern={'[a-zA-Z0-9._\\-]+'} value={username} onChange={(event) => setUsername(event.target.value)} />
          {resetStep === 'confirm' && <><label htmlFor="reset-code">6-digit code from your email</label><input id="reset-code" inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" maxLength={6} value={resetCode} onChange={(event) => setResetCode(event.target.value)} />
          <label htmlFor="reset-password">New password</label><input id="reset-password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} /><small>Use at least 12 characters.</small></>}
          <button className="button button-dark" type="submit" disabled={busy}>{resetStep === 'request' ? 'Send code' : 'Reset password'} <span>→</span></button>
          {resetStep === 'confirm' && <button className="text-link" type="button" disabled={busy} onClick={() => { setResetStep('request'); setNotice(null); }}>Send a new code</button>}
          <button className="text-link" type="button" onClick={() => { setResetStep(null); setNotice(null); }}>← Back to sign in</button>
        </form> : <form onSubmit={login}>
          <label htmlFor="username">Username</label><input id="username" autoComplete="username" required minLength={3} maxLength={50} pattern={'[a-zA-Z0-9._\\-]+'} value={username} onChange={(event) => setUsername(event.target.value)} />
          <label htmlFor="password">Password</label><input id="password" type="password" autoComplete={setup ? 'new-password' : 'current-password'} required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} />
          {setup && <><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /><small>Use at least 12 characters. Keep your password safe.</small></>}
          <button className="button button-dark" type="submit" disabled={busy}>{setup ? 'Create administrator' : 'Sign in'} <span>→</span></button>
          {!setup && <button className="text-link" type="button" onClick={() => { setResetStep('request'); setNotice(null); }}>Forgot password?</button>}
        </form>}
      </section> : <section className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <div className="dashboard-sidebar-heading"><span>PORTFOLIO ADMIN</span><strong>Workspace</strong></div>
          <nav className="dashboard-nav" aria-label="Dashboard menu">
            {navigation.map((item) => <button key={item.id} type="button" className={activeSection === item.id ? 'active' : ''} aria-current={activeSection === item.id ? 'page' : undefined} onClick={() => setActiveSection(item.id)}><span aria-hidden="true">{item.icon}</span>{item.label}</button>)}
          </nav>
          <p className="dashboard-sidebar-note">Changes are published when you save.</p>
        </aside>
        <div className="dashboard-content">
        <div className="dashboard-topline"><span>YOUR WORKSPACE / {navigation.find((item) => item.id === activeSection).label.toUpperCase()}</span><span className={dirty ? 'draft-status is-dirty' : 'draft-status'}>{dirty ? 'Unsaved changes' : 'All changes saved'}</span></div>
        <div className="editor-heading"><div><p className="section-kicker"><span>YOUR PORTFOLIO /</span> DASHBOARD</p><h1>{activeSection === 'overview' ? <>Welcome <em>back.</em></> : navigation.find((item) => item.id === activeSection).label}</h1><p>{activeSection === 'overview' ? 'Manage your portfolio, content and account in one place.' : activeSection === 'security' ? 'Keep your administrator account secure.' : 'Edit your content here, then save to publish your changes.'}</p></div>{activeSection !== 'overview' && activeSection !== 'security' && <button form="content-form" className="button button-dark" type="submit" disabled={busy}>Save changes <span>↗</span></button>}</div>
        {activeSection === 'overview' && <div className="dashboard-overview">
          <div className="dashboard-welcome"><div><p className="section-kicker"><span>YOUR WEBSITE /</span> AT A GLANCE</p><h2>Everything you need,<br /><em>in one place.</em></h2><p>Choose a section from the menu to update your website. Your edits stay here as you move between sections until you save.</p><a className="dashboard-site-link" href="/" target="_blank" rel="noopener">View your website ↗</a></div><span className="dashboard-welcome-mark" aria-hidden="true">✳</span></div>
          <div className="dashboard-stats">
            {[['projects', 'Projects', content.projects.length], ['experience', 'Experience entries', content.experience.length], ['services', 'Services', content.services.length], ['resources', 'Resources', content.resources.length]].map(([id, label, count]) => <button type="button" key={id} onClick={() => setActiveSection(id)}><span>{label}</span><strong>{String(count).padStart(2, '0')}</strong><small>Manage {label.toLowerCase()} ↗</small></button>)}
          </div>
          <div className="dashboard-quick"><div><h2>Quick actions</h2><p>Pick up where you want to make a change.</p></div><div>{[['profile', 'Update your profile'], ['projects', 'Manage projects'], ['experience', 'Edit experience'], ['security', 'Account security']].map(([id, label]) => <button type="button" key={id} onClick={() => setActiveSection(id)}>{label}<span>↗</span></button>)}</div></div>
        </div>}
        <form id="content-form" onSubmit={save} onInvalidCapture={showInvalidField} hidden={activeSection === 'overview' || activeSection === 'security'}>
          <div className="editor-card" data-editor-section="consultancy" hidden={activeSection !== 'consultancy'}><div className="editor-card-title"><span>01</span><div><h2>Consultancy profile</h2><p>These details appear on your consultancy pages.</p></div></div><div className="form-grid">
            {input('Consultancy role', 'consultancyRole')}{input('Years of experience', 'consultancyExperience')}
            {input('Brand tagline', 'consultancyTagline', { full: true })}
            {input('Who I work with', 'consultancyAudience', { multiline: true, full: true, rows: 5, hint: 'Enter one audience per line.' })}
            {input('Why work with me', 'consultancyReasons', { multiline: true, full: true, rows: 5, hint: 'Enter one reason per line.' })}
          </div></div>
          <div className="editor-card" data-editor-section="services" hidden={activeSection !== 'services'}><div className="editor-card-title"><span>02</span><div><h2>Consulting services</h2><p>Edit the detailed service descriptions and their bullet points.</p></div></div>{consultancyCards('services')}<button className="outline-button" type="button" disabled={busy} onClick={() => update('services', [...content.services, { id: `service-${crypto.randomUUID()}`, title: '', description: '', items: '' }])}>+ Add service</button></div>
          <div className="editor-card" data-editor-section="tools" hidden={activeSection !== 'tools'}><div className="editor-card-title"><span>03</span><div><h2>Tools and technology</h2><p>Describe the Excel tools you offer.</p></div></div>{consultancyCards('tools')}<button className="outline-button" type="button" disabled={busy} onClick={() => update('tools', [...content.tools, { ...emptyTool }])}>+ Add Excel tool</button></div>
          <div className="editor-card" data-editor-section="resources" hidden={activeSection !== 'resources'}><div className="editor-card-title"><span>04</span><div><h2>Resources</h2><p>Upload a PDF or add a public link. Only share material you are allowed to publish.</p></div></div>{consultancyCards('resources')}<button className="outline-button" type="button" disabled={busy} onClick={() => update('resources', [...content.resources, { ...emptyResource }])}>+ Add resource</button></div>
          <div className="editor-card" data-editor-section="profile" hidden={activeSection !== 'profile'}><div className="editor-card-title"><span>05</span><div><h2>Portfolio profile</h2><p>Update your homepage text, profile picture and résumé.</p></div></div><div className="form-grid">
            {input('Name', 'name', { required: true })}{input('Role', 'role')}{input('Availability', 'availability')}{input('Location', 'location')}
            {input('Homepage heading', 'consultancyTitle', { required: true, full: true, hint: 'The large heading at the top of the homepage.' })}
            {input('Homepage description', 'consultancyIntro', { multiline: true, full: true, hint: 'The text below the homepage heading.' })}
            <MediaField label="Profile picture" kind="image" value={content.profileImage} onComplete={(url) => update('profileImage', url)} onUpload={upload} busy={busy} dirty={dirty} />
            <MediaField label="CV / résumé" kind="resume" value={content.resume} onComplete={(url) => update('resume', url)} onUpload={upload} busy={busy} dirty={dirty} />
          </div></div>
          <div className="editor-card" data-editor-section="about" hidden={activeSection !== 'about'}><div className="editor-card-title"><span>06</span><div><h2>About &amp; skills</h2><p>These details appear on both the homepage and the About page.</p></div></div><div className="form-grid">
            {input('About heading', 'headline', { required: true, full: true })}
            {input('About introduction', 'intro', { multiline: true, full: true })}
            {input('About you', 'about', { multiline: true, full: true, rows: 5 })}{input('Skills', 'skills', { multiline: true, full: true, rows: 4, maxLength: 5100, hint: 'Enter one skill per line.' })}
          </div></div>
          <div className="editor-card" data-editor-section="projects" hidden={activeSection !== 'projects'}><div className="editor-card-title"><span>07</span><div><h2>Projects</h2><p>Showcase the work you&apos;re proud of.</p></div></div><div className="repeat-list">{itemCards('projects')}</div><button className="outline-button" type="button" disabled={busy} onClick={() => update('projects', [...content.projects, { ...emptyProject }])}>+ Add project</button></div>
          <div className="editor-card" data-editor-section="experience" hidden={activeSection !== 'experience'}><div className="editor-card-title"><span>08</span><div><h2>Experience &amp; education</h2><p>Add the milestones along your journey.</p></div></div><div className="repeat-list">{itemCards('experience')}</div><button className="outline-button" type="button" disabled={busy} onClick={() => update('experience', [...content.experience, { ...emptyExperience }])}>+ Add experience or education</button></div>
          <div className="editor-card" data-editor-section="contact" hidden={activeSection !== 'contact'}><div className="editor-card-title"><span>09</span><div><h2>Get in touch</h2><p>Choose how people can reach you.</p></div></div><div className="form-grid">
            {input('Email', 'email', { type: 'email' })}{input('Phone', 'phone', { type: 'tel' })}{input('LinkedIn URL', 'linkedin', { type: 'url', placeholder: 'https://' })}{input('GitHub URL', 'github', { type: 'url', placeholder: 'https://' })}
          </div>
          <div className="form-grid full" style={{ marginTop: 24 }}>
            <div style={{ gridColumn: '1/-1', marginBottom: 12 }}>
              <strong style={{ display: 'block', marginBottom: 8, fontSize: 13, color: '#6b7a75' }}>Additional social &amp; contact links</strong>
              {content.socials.map((item, index) => <div key={index} className="repeat-card" style={{ padding: 16, marginBottom: 10, display: 'grid', gridTemplateColumns: '120px 1fr 160px 40px', gap: 12, alignItems: 'center' }}>
                <select style={{ padding: 10, border: '1px solid var(--line)', borderRadius: 6, background: '#fff', fontSize: 13 }} value={item.type} onChange={(e) => updateItem('socials', index, 'type', e.target.value)}>
                  <option value="email">Email</option>
                  <option value="phone">Phone</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="github">GitHub</option>
                  <option value="twitter">Twitter / X</option>
                  <option value="instagram">Instagram</option>
                  <option value="facebook">Facebook</option>
                  <option value="website">Website</option>
                  <option value="other">Other</option>
                </select>
                <input style={{ padding: 10, border: '1px solid var(--line)', borderRadius: 6, fontSize: 13 }} value={item.label} onChange={(e) => updateItem('socials', index, 'label', e.target.value)} placeholder="Label" />
                <input style={{ padding: 10, border: '1px solid var(--line)', borderRadius: 6, fontSize: 13 }} value={item.value} onChange={(e) => updateItem('socials', index, 'value', e.target.value)} placeholder="Value / URL" />
                <button type="button" style={{ padding: 8, border: '1px solid var(--line)', borderRadius: 6, background: '#fff', fontSize: 13, color: '#a2382d' }} onClick={() => update('socials', content.socials.filter((_, i) => i !== index))} aria-label="Remove social link">×</button>
              </div>)}
              <button className="outline-button" type="button" disabled={busy} style={{ width: 'fit-content' }} onClick={() => update('socials', [...content.socials, { type: 'other', label: '', value: '', icon: '' }])}>+ Add social link <span>↗</span></button>
            </div>
          </div>
</div>
          <div className="editor-bottom"><p>Saving publishes changes from all sections.</p><button className="button button-dark" type="submit" disabled={busy}>Save changes <span>↗</span></button></div>
        </form>
        <form className="editor-card security-card" onSubmit={changePassword} hidden={activeSection !== 'security'}>
          <div className="editor-card-title"><span>06</span><div><h2>Account security</h2><p>Change your password without creating another account.</p></div></div>
          <div className="form-grid">
            <label>Current password<input type="password" autoComplete="current-password" required maxLength={128} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
            <label>New password<input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
            <label>Confirm new password<input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} /></label>
          </div>
          <button className="outline-button" type="submit" disabled={busy}>Change password</button>
        </form>
        </div>
      </section>}
    </main>
  </div>;
}
