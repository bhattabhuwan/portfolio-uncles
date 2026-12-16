const test = require('node:test');
const assert = require('node:assert/strict');

test('same-origin checks use Vercel forwarded host and HTTPS protocol', async () => {
  const { sameOrigin } = await import('../lib/origin.mjs');
  const request = new Request('http://internal:3000/api/setup', {
    method: 'POST',
    headers: {
      Origin: 'https://portfolio-uncles.vercel.app',
      'X-Forwarded-Host': 'portfolio-uncles.vercel.app',
      'X-Forwarded-Proto': 'https'
    }
  });

  assert.equal(sameOrigin(request, true), true);
  assert.equal(sameOrigin(request, false), false);
});

test('same-origin checks reject a different public origin behind a proxy', async () => {
  const { sameOrigin } = await import('../lib/origin.mjs');
  const request = new Request('http://internal:3000/api/setup', {
    method: 'POST',
    headers: {
      Origin: 'https://attacker.example',
      'X-Forwarded-Host': 'portfolio-uncles.vercel.app',
      'X-Forwarded-Proto': 'https'
    }
  });

  assert.equal(sameOrigin(request, true), false);
});
