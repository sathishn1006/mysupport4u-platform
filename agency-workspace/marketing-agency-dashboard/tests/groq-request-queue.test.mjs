import test from 'node:test';
import assert from 'node:assert/strict';
import { createGroqRequestQueue, groqRetryDelayMs } from '../groq-request-queue.mjs';

test('serializes requests from separate tasks', async () => {
  let active = 0;
  let maximum = 0;
  const schedule = createGroqRequestQueue({ wait: async () => {} });
  const request = async value => schedule(async () => {
    active += 1;
    maximum = Math.max(maximum, active);
    await new Promise(resolve => setTimeout(resolve, 5));
    active -= 1;
    return value;
  });
  assert.deepEqual(await Promise.all([request('a'), request('b'), request('c')]), ['a', 'b', 'c']);
  assert.equal(maximum, 1);
});

test('retries 429 responses using provider delay', async () => {
  const delays = [];
  const schedule = createGroqRequestQueue({ wait: async ms => delays.push(ms), maxRetries: 2 });
  let attempts = 0;
  const result = await schedule(async () => {
    attempts += 1;
    if (attempts < 3) {
      const error = new Error('Rate limit. Try again in 2.5s');
      error.status = 429;
      error.retryAfterMs = 2500;
      throw error;
    }
    return 'success';
  });
  assert.equal(result, 'success');
  assert.equal(attempts, 3);
  assert.deepEqual(delays, [2500, 2500]);
});

test('does not retry non-rate-limit errors', async () => {
  const schedule = createGroqRequestQueue({ wait: async () => { throw new Error('should not wait'); } });
  let attempts = 0;
  await assert.rejects(schedule(async () => {
    attempts += 1;
    throw new Error('invalid API key');
  }), /invalid API key/);
  assert.equal(attempts, 1);
});

test('parses provider retry hints', () => {
  assert.equal(groqRetryDelayMs({ message: 'Please try again in 4.965s' }), 4965);
  assert.equal(groqRetryDelayMs({ retryAfter: '3' }), 3000);
});
