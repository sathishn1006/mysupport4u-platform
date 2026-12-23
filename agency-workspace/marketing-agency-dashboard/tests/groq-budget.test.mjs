// Consolidated test suite. Original test cases are retained in isolated scopes.
// Merged from groq-budget.test.mjs; isolated scope preserves its original test helpers.
{
const test = (await import('node:test')).default;
const assert = (await import('node:assert/strict')).default;
const {
  assertGroqRequestBudget,
  compactPromptText,
  estimateGroqRequestTokens,
  GROQ_TPM_LIMIT,
  GROQ_TPM_SAFETY_LIMIT
} = await import('../groq-budget.mjs');
test('compactPromptText preserves short content unchanged', () => {
  assert.equal(compactPromptText('short task', 100), 'short task');
});

test('compactPromptText bounds long content and retains its ending', () => {
  const value = 'A'.repeat(500) + 'IMPORTANT END';
  const compact = compactPromptText(value, 120);
  assert.ok(compact.length <= 120);
  assert.ok(compact.includes('IMPORTANT END'));
  assert.ok(compact.includes('[trimmed]'));
});

test('request estimate includes input, response allowance and safety margin', () => {
  assert.equal(estimateGroqRequestTokens({ system: 'a'.repeat(300), prompt: 'b'.repeat(300), maxTokens: 100 }), 550);
});

test('normal compact specialist request is allowed below safe tier limit', () => {
  const result = assertGroqRequestBudget({ system: 's'.repeat(5000), prompt: 'p'.repeat(9000), maxTokens: 900 });
  assert.ok(result.estimatedTokens <= GROQ_TPM_SAFETY_LIMIT);
  assert.equal(result.providerLimit, GROQ_TPM_LIMIT);
});

test('oversized request is stopped before provider call', () => {
  assert.throws(
    () => assertGroqRequestBudget({ system: 's'.repeat(18000), prompt: 'p'.repeat(18000), maxTokens: 1800 }),
    /stopped before sending/
  );
});

test('final review allowance is included in request budget', () => {
  const small = estimateGroqRequestTokens({ system: 's'.repeat(9000), prompt: 'p'.repeat(9000), maxTokens: 900 });
  const large = estimateGroqRequestTokens({ system: 's'.repeat(9000), prompt: 'p'.repeat(9000), maxTokens: 1800 });
  assert.equal(large - small, 900);
});

}

// Merged from server-security.test.mjs; isolated scope preserves its original test helpers.
{
const assert = (await import('node:assert/strict')).default;
const { spawn } = await import('node:child_process');
const { once } = await import('node:events');
const { createServer } = await import('node:net');
const { randomBytes } = await import('node:crypto');
const { mkdtemp, rm } = await import('node:fs/promises');
const { tmpdir } = await import('node:os');
const { dirname, resolve } = await import('node:path');
const { fileURLToPath } = await import('node:url');
const test = (await import('node:test')).default;
const {
  dashboardHost,
  dashboardRequestAuthorized,
  isLoopbackRequest
} = await import('../security.mjs');
const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(TEST_DIR, '../../..');
const SERVER_PATH = resolve(TEST_DIR, '../server.mjs');
const REPORT_ID = 'agency-overview';

async function unusedPort() {
  const listener = createServer();
  await new Promise((resolveListen, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', resolveListen);
  });
  const { port } = listener.address();
  await new Promise((resolveClose, reject) => listener.close(error => error ? reject(error) : resolveClose()));
  return port;
}

async function startServer(password, dataDir) {
  const port = await unusedPort();
  const env = { ...process.env, PORT: String(port), DATA_DIR: dataDir };
  delete env.HOST;
  delete env.AGENCY_DASHBOARD_PORT;
  delete env.GROQ_API_KEY;
  delete env.AGENCY_SHEETS_WEBAPP_URL;
  delete env.AGENCY_SHEETS_SHARED_SECRET;
  if (password) env.DASHBOARD_PASSWORD = password;
  else delete env.DASHBOARD_PASSWORD;

  const child = spawn(process.execPath, [SERVER_PATH], {
    cwd: REPO_ROOT,
    env,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  child.stdout.on('data', chunk => { logs += chunk.toString(); });
  child.stderr.on('data', chunk => { logs += chunk.toString(); });
  const baseUrl = `http://127.0.0.1:${port}`;

  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null) throw new Error('Dashboard server exited before becoming ready.');
    try {
      const response = await fetch(`${baseUrl}/api/state`);
      if (response.status === 401 || response.status === 200) {
        return { child, baseUrl, port, getLogs: () => logs };
      }
    } catch { /* The listener is not ready yet. */ }
    await new Promise(resolveWait => setTimeout(resolveWait, 50));
  }

  child.kill();
  throw new Error('Dashboard server did not become ready in time.');
}

async function stopServer(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const stopped = once(child, 'exit');
  child.kill();
  await stopped;
}

function basicHeader(password) {
  return `Basic ${Buffer.from(`test-user:${password}`).toString('base64')}`;
}

test('dashboard server security', async t => {
  assert.equal(dashboardHost(undefined), '127.0.0.1');
  assert.equal(dashboardHost(''), '127.0.0.1');
  assert.equal(dashboardHost('0.0.0.0'), '0.0.0.0');

  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '127.0.0.1' } }), true);
  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '127.42.1.9' } }), true);
  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '::1' } }), true);
  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '::ffff:127.0.0.1' } }), true);
  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '192.0.2.10' } }), false);

  const remoteRequest = {
    socket: { remoteAddress: '192.0.2.10' },
    headers: {}
  };
  assert.equal(dashboardRequestAuthorized(remoteRequest, ''), false,
    'a non-loopback client must be denied when no password is configured');
  assert.equal(dashboardRequestAuthorized(remoteRequest, undefined),
    dashboardRequestAuthorized(remoteRequest, ''));

  const dataDir = await mkdtemp(resolve(tmpdir(), 'mysupport4u-security-'));
  const password = randomBytes(24).toString('hex');
  let running;
  t.after(async () => {
    if (running) await stopServer(running.child);
    await rm(dataDir, { recursive: true, force: true });
  });

  running = await startServer(password, dataDir);

  assert.match(running.getLogs(), /listening on 127\.0\.0\.1:/,
    'the server process must use the default loopback binding');

  const protectedPaths = [
    ['/api/state', 'GET'],
    ['/api/clients', 'GET'],
    ['/api/daily-summary', 'GET'],
    ['/api/integrations', 'GET'],
    ['/api/integrations/sheets/check', 'POST'],
    ['/api/reports/' + REPORT_ID, 'GET'],
    ['/api/reports/' + REPORT_ID + '/pdf', 'GET'],
    ['/api/tasks/plan', 'POST'],
    ['/api/tasks', 'POST'],
    ['/api/tasks/start', 'POST'],
    ['/api/tasks/approve', 'POST'],
    ['/api/tasks/retry', 'POST'],
    ['/api/clients', 'POST'],
    ['/', 'GET']
  ];

  for (const [pathname, method] of protectedPaths) {
    const response = await fetch(`${running.baseUrl}${pathname}`, { method });
    const body = await response.text();
    assert.equal(response.status, 401, `${method} ${pathname} must require authentication`);
    assert.equal(body, 'Authentication required.');
    assert.equal(body.includes(password), false);
    assert.ok(response.headers.get('www-authenticate'));
  }

  const wrongPassword = await fetch(`${running.baseUrl}/api/state`, {
    headers: { Authorization: basicHeader(randomBytes(24).toString('hex')) }
  });
  assert.equal(wrongPassword.status, 401);
  assert.equal((await wrongPassword.text()).includes(password), false);

  const auth = { Authorization: basicHeader(password) };
  const stateResponse = await fetch(`${running.baseUrl}/api/state`, { headers: auth });
  assert.equal(stateResponse.status, 200);
  const stateText = await stateResponse.text();
  assert.doesNotMatch(stateText, new RegExp(password));

  const clientsResponse = await fetch(`${running.baseUrl}/api/clients`, { headers: auth });
  assert.equal(clientsResponse.status, 200);

  const reportResponse = await fetch(`${running.baseUrl}/api/reports/${REPORT_ID}`, { headers: auth });
  assert.equal(reportResponse.status, 200);
  assert.equal((await reportResponse.json()).format, 'pdf');

  const pdfResponse = await fetch(`${running.baseUrl}/api/reports/${REPORT_ID}/pdf?download=1`, { headers: auth });
  assert.equal(pdfResponse.status, 200);
  assert.match(pdfResponse.headers.get('content-type') || '', /application\/pdf/i);
  assert.equal(pdfResponse.headers.get('content-disposition')?.startsWith('attachment;'), true);
  assert.equal(pdfResponse.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await pdfResponse.arrayBuffer()).byteLength > 0, true);

  await stopServer(running.child);
  assert.equal(running.getLogs().includes(password), false,
    'the configured password must not appear in server logs');
});

}
