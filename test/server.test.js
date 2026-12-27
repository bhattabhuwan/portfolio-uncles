const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const net = require('node:net');
const { once } = require('node:events');

async function availablePort() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function startServer(port, dataFile, extraEnv = {}) {
  const child = spawn(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: path.join(__dirname, '..'),
    env: {
      ...process.env,
      DATABASE_URL: '',
      VERCEL: '',
      VERCEL_ENV: '',
      CLOUDINARY_CLOUD_NAME: '',
      CLOUDINARY_API_KEY: '',
      CLOUDINARY_API_SECRET: '',
      ...extraEnv,
      PORT: String(port),
      PORTFOLIO_DATA_FILE: dataFile
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let errors = '';
  child.stderr.on('data', (chunk) => { errors += chunk; });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server did not start. Run npm run build first. ' + errors)), 30000);
    child.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Ready')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Server exited (${code}): ${errors}`));
    });
  });
  return child;
}

async function stopServer(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  child.kill();
  await exited;
}

test('one admin can manage media, content, and password across restarts', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-test-'));
  const file = path.join(dir, 'content.json');
  const port = await availablePort();
  let child;
  t.after(async () => {
    if (child) await stopServer(child);
    await fs.rm(dir, { recursive: true, force: true });
  });
  child = await startServer(port, file, { CLOUDINARY_CLOUD_NAME: '', CLOUDINARY_API_KEY: '', CLOUDINARY_API_SECRET: '' });
  const base = `http://127.0.0.1:${port}`;
  const call = (url, options = {}) => fetch(base + url, options);
  const jsonHeaders = { 'Content-Type': 'application/json', Origin: base };

  const initial = await (await call('/api/content')).json();
  assert.equal(initial.name, 'Narayan Datt Bhatt');
  assert.equal(initial.services.length, 8);
  assert.equal(initial.tools.length, 8);
  const initialAbout = await (await call('/about')).text();
  assert.doesNotMatch(initialAbout, /<h3>My (professional approach|mission|vision)<\/h3>/);
  assert.equal((await call('/')).status, 200);
  assert.equal((await call('/admin')).status, 200);
  for (const route of ['/about', '/services', '/capacity-assessment', '/training', '/excel-solutions', '/resources', '/contact']) {
    assert.equal((await call(route)).status, 200, route);
  }
  assert.equal((await call('/not-a-consultancy-page')).status, 404);
  assert.equal((await call('/api/content', { method: 'PUT', headers: jsonHeaders, body: JSON.stringify(initial) })).status, 401);
  assert.deepEqual(await (await call('/api/setup')).json(), { configured: false, uploadMode: 'local', cloudinaryMedia: false });
  const credentials = { username: 'owner', password: 'a-long-test-password' };
  assert.equal((await call('/api/setup', { method: 'POST', headers: { ...jsonHeaders, Origin: 'http://example.com' }, body: JSON.stringify(credentials) })).status, 403);
  assert.equal((await call('/api/setup', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ ...credentials, password: 'short' }) })).status, 400);
  const registrations = await Promise.all([1, 2].map(() => call('/api/setup', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(credentials) })));
  assert.deepEqual(registrations.map((response) => response.status).sort(), [200, 409]);
  const setup = registrations.find((response) => response.status === 200);
  let cookie = setup.headers.get('set-cookie').split(';')[0];
  let { csrf } = await setup.json();
  let headers = { ...jsonHeaders, Cookie: cookie, 'X-CSRF-Token': csrf };
  const storedAccount = await fs.readFile(path.join(dir, 'admin.json'), 'utf8');
  assert.equal(storedAccount.includes(credentials.password), false);
  assert.deepEqual(await (await call('/api/setup')).json(), { configured: true, uploadMode: 'local', cloudinaryMedia: false });
  assert.equal((await call('/api/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ ...credentials, password: 'wrong' }) })).status, 401);
  assert.equal((await call('/api/upload', { method: 'POST', headers: { Origin: base, 'X-Upload-Kind': 'image' }, body: 'not an image' })).status, 401);
  assert.equal((await call('/api/cloudinary-upload', { method: 'POST', headers, body: JSON.stringify({ kind: 'image' }) })).status, 503);
  assert.equal((await call('/api/upload', { method: 'POST', headers: { ...headers, 'X-CSRF-Token': 'invalid', 'X-Upload-Kind': 'image' }, body: 'not an image' })).status, 403);
  assert.equal((await call('/api/upload', { method: 'POST', headers: { ...headers, 'X-Upload-Kind': 'image' }, body: 'not an image' })).status, 400);
  const tooLarge = Buffer.alloc(8 * 1024 * 1024 + 1);
  assert.equal((await call('/api/upload', { method: 'POST', headers: { ...headers, 'X-Upload-Kind': 'image' }, body: tooLarge })).status, 413);
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
  const video = Buffer.from('000000186674797069736f6d0000000069736f6d', 'hex');
  const pdf = Buffer.from('%PDF-1.4\n%%EOF\n');
  async function upload(kind, bytes) {
    const response = await call('/api/upload', { method: 'POST', headers: { ...headers, 'X-Upload-Kind': kind }, body: bytes });
    assert.equal(response.status, 200);
    return (await response.json()).url;
  }
  const imageUrl = await upload('image', image);
  const videoUrl = await upload('video', video);
  const resumeUrl = await upload('resume', pdf);
  const media = await call(imageUrl);
  assert.equal(media.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await media.arrayBuffer()), image);
  const partial = await call(videoUrl, { headers: { Range: 'bytes=4-7' } });
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get('content-range'), `bytes 4-7/${video.length}`);
  assert.equal(await partial.text(), 'ftyp');
  assert.equal((await call(videoUrl, { headers: { Range: 'bytes=9999-' } })).status, 416);
  assert.match((await call(resumeUrl)).headers.get('content-disposition'), /attachment/);
  assert.match((await call(`${resumeUrl}?resource=1`)).headers.get('content-disposition'), /resource\.pdf/);
  const updated = {
    ...initial,
    headline: 'New headline',
    intro: 'A shared introduction',
    about: 'A shared biography',
    skills: ['A shared skill'],
    socials: [{ type: 'website', label: 'Organization website', value: 'https://example.com', icon: '' }],
    consultancyAbout: 'Former consultancy biography',
    consultancyTitle: 'A new homepage heading',
    consultancyIntro: 'A new homepage description',
    consultancyApproach: 'A custom approach',
    consultancyMission: 'A custom mission',
    consultancyVision: 'A custom vision',
    phone: '+977 1234567890',
    profileImage: imageUrl,
    resume: resumeUrl,
    services: initial.services.map((service) => service.id === 'capacity' ? { ...service, description: 'Custom assessment description' } : service),
    resources: [{ title: 'Sample guide', description: 'A practical resource', url: resumeUrl }],
    projects: [{ title: 'A project', category: 'Design', description: 'Details', url: 'https://example.com', year: '2026', image: imageUrl, video: videoUrl }],
    experience: [{ title: 'Degree', organization: 'School', period: '2024', description: 'Study', type: 'Education' }]
  };
  assert.equal((await call('/api/content', { method: 'PUT', headers: { ...headers, 'X-CSRF-Token': 'invalid' }, body: JSON.stringify(updated) })).status, 403);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, github: 'javascript:alert(1)' }) })).status, 400);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, resume: '/media/../../admin.json' }) })).status, 400);
  const cloudinaryImage = `https://res.cloudinary.com/test-cloud/image/upload/v123/portfolio/${'a'.repeat(64)}.png`;
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, profileImage: cloudinaryImage }) })).status, 200);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, profileImage: `https://example.com/${'a'.repeat(64)}.png` }) })).status, 400);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, socials: [{ type: 'website', label: 'Unsafe', value: 'javascript:alert(1)' }] }) })).status, 400);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, resources: [{ title: 'Bad', description: '', url: 'javascript:alert(1)' }] }) })).status, 400);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, phone: '-----' }) })).status, 400);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(updated) })).status, 200);
  assert.deepEqual(await (await call('/api/content')).json(), updated);
  const html = await (await call('/')).text();
  assert.match(html, /New headline/);
  for (const text of ['A shared introduction', 'A shared biography', 'A shared skill']) assert.ok(html.includes(text));
  assert.match(html, /<h1[^>]*>A new homepage heading<\/h1>/);
  assert.match(html, /<p class="hero-description[^"]*">A new homepage description<\/p>/);
  assert.ok(html.includes('Organization website'));
  assert.ok(html.includes(imageUrl) && html.includes(videoUrl) && html.includes(resumeUrl));
  const mixedMedia = html.match(/aria-label="A project project media"[\s\S]*?<\/article>/)[0];
  assert.match(mixedMedia, /<img /);
  assert.match(mixedMedia, /Next media for A project/);
  assert.doesNotMatch(mixedMedia, /<video /);
  const videoOnly = { ...updated, projects: [{ ...updated.projects[0], image: '' }] };
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(videoOnly) })).status, 200);
  const videoHtml = await (await call('/')).text();
  const videoMedia = videoHtml.match(/aria-label="A project project media"[\s\S]*?<\/article>/)[0];
  assert.match(videoMedia, /<video /);
  assert.doesNotMatch(videoMedia, /Next media for A project/);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(updated) })).status, 200);
  assert.match(await (await call('/capacity-assessment')).text(), /Custom assessment description/);
  const about = await (await call('/about')).text();
  for (const text of ['New headline', 'A shared introduction', 'A shared biography', 'A shared skill']) assert.ok(about.includes(text));
  assert.doesNotMatch(about, /Former consultancy biography/);
  for (const text of ['A custom approach', 'A custom mission', 'A custom vision']) assert.ok(about.includes(text));
  const clearedAbout = { ...updated, consultancyMission: '   ' };
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(clearedAbout) })).status, 200);
  const clearedHtml = await (await call('/about')).text();
  assert.match(clearedHtml, /<h3>My professional approach<\/h3>/);
  assert.doesNotMatch(clearedHtml, /<h3>My mission<\/h3>/);
  assert.match(clearedHtml, /<h3>My vision<\/h3>/);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(updated) })).status, 200);
  assert.match(await (await call('/resources')).text(), /Sample guide/);
  assert.match(await (await call('/contact')).text(), /tel:\+9771234567890/);
  assert.equal((await call('/api/password', { method: 'POST', headers, body: JSON.stringify({ newPassword: 'short' }) })).status, 400);
  const changed = await call('/api/password', { method: 'POST', headers, body: JSON.stringify({ newPassword: 'another-long-password' }) });
  assert.equal(changed.status, 200);
  assert.equal((await call('/api/session', { headers: { Cookie: cookie } })).status, 401);
  cookie = changed.headers.get('set-cookie').split(';')[0];
  csrf = (await changed.json()).csrf;
  headers = { ...jsonHeaders, Cookie: cookie, 'X-CSRF-Token': csrf };
  assert.equal((await call('/api/logout', { method: 'POST', headers })).status, 200);
  assert.equal((await call('/api/session', { headers: { Cookie: cookie } })).status, 401);

  await stopServer(child);
  child = await startServer(port, file);
  assert.deepEqual(await (await call('/api/content')).json(), updated);
  assert.equal((await call('/api/session', { headers: { Cookie: cookie } })).status, 401);
  assert.equal((await call('/api/setup', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(credentials) })).status, 409);
  assert.equal((await call('/api/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(credentials) })).status, 401);
  assert.equal((await call('/api/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ ...credentials, password: 'another-long-password' }) })).status, 200);
  assert.deepEqual(Buffer.from(await (await call(imageUrl)).arrayBuffer()), image);

  const legacy = { ...initial, projects: [{ title: 'Old project', category: '', description: '', url: '', year: '' }] };
  delete legacy.profileImage;
  delete legacy.resume;
  delete legacy.phone;
  delete legacy.services;
  delete legacy.consultancyTitle;
  await fs.writeFile(file, JSON.stringify(legacy));
  const migrated = await (await call('/api/content')).json();
  assert.equal(migrated.profileImage, '');
  assert.equal(migrated.resume, '');
  assert.equal(migrated.phone, '');
  assert.equal(migrated.projects[0].image, '');
  assert.equal(migrated.projects[0].video, '');
  assert.equal(migrated.services.length, 8);
  assert.ok(migrated.consultancyTitle);
});

test('Vercel requires persistent storage and disables public admin setup', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-vercel-test-'));
  const port = await availablePort();
  const child = await startServer(port, path.join(dir, 'content.json'), { VERCEL: '1' });
  t.after(async () => {
    await stopServer(child);
    await fs.rm(dir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${port}`;
  const content = await fetch(`${base}/api/content`);
  assert.equal(content.status, 503);
  assert.match((await content.json()).error, /DATABASE_URL/);
  const setup = await fetch(`${base}/api/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ username: 'owner', password: 'a-long-test-password' })
  });
  assert.equal(setup.status, 403);
});

test('Cloudinary signs authenticated image and video uploads and accepts their URLs', async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-cloudinary-test-'));
    const port = await availablePort();
    const child = await startServer(port, path.join(dir, 'content.json'), {
      CLOUDINARY_CLOUD_NAME: 'test-cloud',
      CLOUDINARY_API_KEY: 'test-key',
      CLOUDINARY_API_SECRET: 'test-secret'
    });
    t.after(async () => {
      await stopServer(child);
      await fs.rm(dir, { recursive: true, force: true });
    });
    const base = `http://127.0.0.1:${port}`;
    const call = (url, options = {}) => fetch(base + url, options);
    const jsonHeaders = { 'Content-Type': 'application/json', Origin: base };
    assert.equal((await (await call('/api/setup')).json()).cloudinaryMedia, true);
    const setup = await call('/api/setup', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ username: 'owner', password: 'a-long-test-password' }) });
    const cookie = setup.headers.get('set-cookie').split(';')[0];
    const { csrf } = await setup.json();
    const headers = { ...jsonHeaders, Cookie: cookie, 'X-CSRF-Token': csrf };
    const body = JSON.stringify({ kind: 'image' });
    assert.equal((await call('/api/cloudinary-upload', { method: 'POST', headers: jsonHeaders, body })).status, 401);
    assert.equal((await call('/api/cloudinary-upload', { method: 'POST', headers: { ...headers, 'X-CSRF-Token': 'bad' }, body })).status, 403);
    assert.equal((await call('/api/cloudinary-upload', { method: 'POST', headers, body: JSON.stringify({ kind: 'resume' }) })).status, 200);
    const signed = await (await call('/api/cloudinary-upload', { method: 'POST', headers, body })).json();
    assert.equal(signed.cloudName, 'test-cloud');
    assert.equal(signed.apiKey, 'test-key');
    assert.match(signed.params.public_id, /^portfolio\/[a-f0-9]{64}$/);
    assert.equal(signed.params.allowed_formats, 'jpg,png,webp');
    assert.equal(signed.params.overwrite, 'false');
    assert.equal(signed.resourceType, 'image');
    // Cloudinary excludes resource_type from the string it verifies, so the
    // signed params must not contain it and the signature must match the
    // exact string Cloudinary builds from the remaining params.
    assert.equal(Object.hasOwn(signed.params, 'resource_type'), false);
    const stringToSign = `allowed_formats=jpg,png,webp&overwrite=false&public_id=${signed.params.public_id}&timestamp=${signed.params.timestamp}`;
    assert.equal(signed.signature, require('node:crypto').createHash('sha1').update(stringToSign + 'test-secret').digest('hex'));
    assert.equal(JSON.stringify(signed).includes('test-secret'), false);
    const resumeSigned = await (await call('/api/cloudinary-upload', { method: 'POST', headers, body: JSON.stringify({ kind: 'resume' }) })).json();
    assert.equal(resumeSigned.params.allowed_formats, 'pdf');
    assert.equal(resumeSigned.resourceType, 'raw');
    assert.equal(Object.hasOwn(resumeSigned.params, 'resource_type'), false);
    const videoSigned = await (await call('/api/cloudinary-upload', { method: 'POST', headers, body: JSON.stringify({ kind: 'video' }) })).json();
    assert.equal(videoSigned.params.allowed_formats, 'mp4,webm');
    assert.equal(videoSigned.resourceType, 'video');
    assert.equal(Object.hasOwn(videoSigned.params, 'resource_type'), false);
    const resume = `https://res.cloudinary.com/test-cloud/raw/upload/v123/${resumeSigned.params.public_id}.pdf`;
    const image = `https://res.cloudinary.com/test-cloud/image/upload/v123/${signed.params.public_id}.png`;
    const video = `https://res.cloudinary.com/test-cloud/video/upload/v123/${videoSigned.params.public_id}.mp4`;
    const initial = await (await call('/api/content')).json();
    const updated = { ...initial, profileImage: image, projects: [{ title: 'Video', category: '', description: '', url: '', year: '', image, video }] };
    for (const invalid of [
      image.replace('res.cloudinary.com', 'res.cloudinary.com.example.com'),
      image.replace('/image/upload/', '/video/upload/'),
      image.replace('/upload/', '/upload/w_100/'),
      `${image}?other=1`
    ]) {
      assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, profileImage: invalid }) })).status, 400);
    }
    assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(updated) })).status, 200);
    const page = await call('/');
    assert.match(page.headers.get('content-security-policy'), /https:\/\/res\.cloudinary\.com/);
    const html = await page.text();
    assert.ok(html.includes(image) && html.includes(video));
    const updatedResume = { ...updated, resume };
    assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(updatedResume) })).status, 200);
    // Legacy Vercel Blob media from before the Cloudinary move must still
    // save and display; lookalike hosts and query strings must not.
    const blobImage = `https://abc123.public.blob.vercel-storage.com/${'a'.repeat(64)}.jpg`;
    const blobVideo = `https://abc123.public.blob.vercel-storage.com/${'b'.repeat(64)}.mp4`;
    const legacy = { ...updatedResume, profileImage: blobImage, projects: [{ title: 'Legacy', category: '', description: '', url: '', year: '', image: '', video: blobVideo }] };
    for (const invalid of [
      blobImage.replace('public.blob.vercel-storage.com', 'public.blob.vercel-storage.com.example.com'),
      blobImage.replace('abc123.public', 'abc123.private'),
      `${blobImage}?other=1`,
      blobVideo
    ]) {
      assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...legacy, profileImage: invalid }) })).status, 400);
    }
    assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(legacy) })).status, 200);
    const legacyPage = await call('/');
    assert.match(legacyPage.headers.get('content-security-policy'), /img-src[^;]*https:\/\/\*\.public\.blob\.vercel-storage\.com/);
    assert.match(legacyPage.headers.get('content-security-policy'), /media-src[^;]*https:\/\/\*\.public\.blob\.vercel-storage\.com/);
    const legacyHtml = await legacyPage.text();
    assert.ok(legacyHtml.includes(blobImage) && legacyHtml.includes(blobVideo));
    // Removing legacy media on a later save must not fail the save.
    assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(updatedResume) })).status, 200);
});
