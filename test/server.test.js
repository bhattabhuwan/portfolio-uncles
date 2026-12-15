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

async function startServer(port, dataFile) {
  const child = spawn(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, ADMIN_PASSWORD: 'a-long-test-password', PORT: String(port), PORTFOLIO_DATA_FILE: dataFile },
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

test('admin can securely update persistent portfolio content', async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-test-'));
  const file = path.join(dir, 'content.json');
  const port = await availablePort();
  let child;
  t.after(async () => {
    if (child) await stopServer(child);
    await fs.rm(dir, { recursive: true, force: true });
  });
  child = await startServer(port, file);
  const base = `http://127.0.0.1:${port}`;
  const call = (url, options = {}) => fetch(base + url, options);
  const jsonHeaders = { 'Content-Type': 'application/json', Origin: base };

  const initial = await (await call('/api/content')).json();
  assert.equal(initial.name, 'Narayan Datt Bhatt');
  assert.equal((await call('/')).status, 200);
  assert.equal((await call('/admin')).status, 200);
  assert.equal((await call('/api/content', { method: 'PUT', headers: jsonHeaders, body: JSON.stringify(initial) })).status, 401);
  assert.equal((await call('/api/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ password: 'wrong' }) })).status, 401);
  assert.equal((await call('/api/login', { method: 'POST', headers: { ...jsonHeaders, Origin: 'http://example.com' }, body: JSON.stringify({ password: 'a-long-test-password' }) })).status, 403);

  const login = await call('/api/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ password: 'a-long-test-password' }) });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const { csrf } = await login.json();
  const headers = { ...jsonHeaders, Cookie: cookie, 'X-CSRF-Token': csrf };
  const updated = {
    ...initial,
    headline: 'New headline',
    projects: [{ title: 'A project', category: 'Design', description: 'Details', url: 'https://example.com', year: '2026' }],
    experience: [{ title: 'Degree', organization: 'School', period: '2024', description: 'Study', type: 'Education' }]
  };
  assert.equal((await call('/api/content', { method: 'PUT', headers: { ...headers, 'X-CSRF-Token': 'invalid' }, body: JSON.stringify(updated) })).status, 403);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify({ ...updated, github: 'javascript:alert(1)' }) })).status, 400);
  assert.equal((await call('/api/content', { method: 'PUT', headers, body: JSON.stringify(updated) })).status, 200);
  assert.deepEqual(await (await call('/api/content')).json(), updated);
  assert.match(await (await call('/')).text(), /New headline/);
  assert.equal((await call('/api/logout', { method: 'POST', headers })).status, 200);
  assert.equal((await call('/api/session', { headers: { Cookie: cookie } })).status, 401);

  await stopServer(child);
  child = await startServer(port, file);
  assert.deepEqual(await (await call('/api/content')).json(), updated);
  assert.equal((await call('/api/session', { headers: { Cookie: cookie } })).status, 401);
});
