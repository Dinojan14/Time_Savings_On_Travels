import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, fetchJson, isNetworkFetchError } from './http';

test('isNetworkFetchError recognizes TypeError and common fetch messages', () => {
  assert.equal(isNetworkFetchError(new TypeError('Failed to fetch')), true);
  assert.equal(isNetworkFetchError(new Error('NetworkError when attempting to fetch resource.')), true);
  assert.equal(isNetworkFetchError(new Error('Invalid email or password.')), false);
});

test('fetchJson attaches Authorization header and parses JSON', async () => {
  let capturedAuth = '';
  const data = await fetchJson<{ ok: boolean }>('/api/health', {
    token: 'tok-123',
    fetchImpl: async (_url, init) => {
      capturedAuth = (init?.headers as Record<string, string>)?.Authorization || '';
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
  });
  assert.deepEqual(data, { ok: true });
  assert.equal(capturedAuth, 'Bearer tok-123');
});

test('fetchJson retries idempotent GET once on transient network error', async () => {
  let calls = 0;
  const data = await fetchJson<{ ok: boolean }>('/api/buses', {
    retryDelayMs: 1,
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
  });
  assert.equal(calls, 2);
  assert.deepEqual(data, { ok: true });
});

test('fetchJson does not retry POST and converts network errors to friendly ApiError', async () => {
  let calls = 0;
  await assert.rejects(
    () =>
      fetchJson('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: 'A' }),
        retryDelayMs: 1,
        fetchImpl: async () => {
          calls += 1;
          throw new TypeError('Failed to fetch');
        },
      }),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.isNetworkError, true);
      assert.equal(err.status, 0);
      assert.match(err.message, /Unable to reach the server/i);
      return true;
    }
  );
  assert.equal(calls, 1);
});

test('fetchJson throws ApiError with server message and HTTP status on failure', async () => {
  await assert.rejects(
    () =>
      fetchJson('/api/auth/register', {
        method: 'POST',
        fetchImpl: async () =>
          new Response(JSON.stringify({ error: 'Account already exists' }), { status: 409 }),
      }),
    (err: unknown) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 409);
      assert.equal(err.isNetworkError, false);
      assert.equal(err.message, 'Account already exists');
      return true;
    }
  );
});
