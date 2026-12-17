import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Node's TS loader needs the explicit entry point Next normally resolves.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === 'next/server' ? 'next/server.js' : specifier, context);
  },
});
const { POST } = await import('../app/api/token/route.ts');
hooks.deregister();

const url = 'http://127.0.0.1:3000/api/token';
const origin = new URL(url).origin;
const fixture = {
  NODE_ENV: 'development',
  LIVEKIT_URL: 'ws://127.0.0.1:9',
  LIVEKIT_API_KEY: 'offline-test-key',
  LIVEKIT_API_SECRET: 'offline-test-secret-for-local-signing-only',
  AGENT_NAME: 'agent-py',
  AGENT_DEPLOYMENT: '',
};
Object.assign(process.env, fixture);

function request(headers = { origin }, body) {
  return new Request(url, { method: 'POST', headers, body });
}

test('development tokens require a same-origin browser request', async () => {
  assert.equal((await POST(request({ origin: 'https://example.invalid' }))).status, 403);
  assert.equal((await POST(request({}))).status, 403);
});

test('development rejects client-supplied dispatch data', async () => {
  assert.equal(
    (await POST(request({ origin }, JSON.stringify({ roomName: 'client-chosen' })))).status,
    400
  );
});

test('same-origin requests mint isolated microphone-only rooms without caching', async () => {
  const first = await POST(request());
  const second = await POST(request());
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.match(first.headers.get('cache-control'), /no-store/);
  const a = await first.json();
  const b = await second.json();
  assert.notEqual(a.roomName, b.roomName);
  const claims = (response) =>
    JSON.parse(Buffer.from(response.participantToken.split('.')[1], 'base64url'));
  const one = claims(a);
  assert.notEqual(one.sub, claims(b).sub);
  assert.equal(one.video.room, a.roomName);
  assert.deepEqual(one.video.canPublishSources, ['microphone']);
});

test('production still denies even a same-origin request', async () => {
  process.env.NODE_ENV = 'production';
  try {
    assert.equal((await POST(request())).status, 403);
  } finally {
    process.env.NODE_ENV = fixture.NODE_ENV;
  }
});

test('Next-normalized localhost accepts the actual browser Host and empty stream', async () => {
  const normalized = new Request('http://localhost:3000/api/token', {
    method: 'POST',
    headers: { host: '127.0.0.1:3000', origin },
    body: new ReadableStream({
      start(controller) {
        controller.close();
      },
    }),
    duplex: 'half',
  });
  assert.equal((await POST(normalized)).status, 200);
});
