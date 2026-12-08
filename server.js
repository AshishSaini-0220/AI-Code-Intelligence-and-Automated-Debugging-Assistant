import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = process.env.PORT || 5173;
const runs = new Map();

const demoRun = {
  id: 'run-4821', repo: 'payment-service', branch: 'main', status: 'completed',
  startedAt: 'Today, 10:42 AM', duration: '1m 48s', score: 92,
  summary: 'A null access in the refund retry path can cause a production crash when a gateway response is incomplete.',
  findings: [
    { severity: 'critical', title: 'Unsafe gateway response access', file: 'src/refunds/retryRefund.ts', line: 38, confidence: 96, text: 'response.error.code is read before validating response.error. The Stripe timeout payload does not include an error object.', evidence: ['GatewayClient.request() returns Partial<GatewayResponse>', 'retryRefund() dereferences response.error.code on line 38', 'Observed in test fixture: stripe-timeout.json'] },
    { severity: 'medium', title: 'Missing regression coverage', file: 'tests/refunds/retryRefund.test.ts', line: 14, confidence: 88, text: 'The suite covers declined payments but does not model a timeout response without an error payload.', evidence: ['2/3 branches are covered', 'No fixture for network timeout', 'Existing mock always includes error.code'] }
  ],
  fix: { title: 'Guard the error payload before reading its code', diff: '-  if (response.error.code === "timeout") {\n+  if (response.error?.code === "timeout") {\n     return retryWithBackoff(paymentId);\n   }', rationale: 'Optional chaining preserves the existing retry behavior while safely handling gateway responses that omit the error object.' },
  tests: [{ name: 'retries when gateway timeout omits error payload', status: 'passed', duration: '42ms' }, { name: 'returns declined result for hard decline', status: 'passed', duration: '38ms' }, { name: 'propagates unknown gateway failure', status: 'passed', duration: '31ms' }]
};
runs.set(demoRun.id, demoRun);

function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); }
function parseBody(req) { return new Promise(resolve => { let body=''; req.on('data', c => body += c); req.on('end', () => { try { resolve(JSON.parse(body || '{}')); } catch { resolve({}); } }); }); }

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname === '/api/health') return json(res, 200, { ok: true, service: 'CodePulse AI' });
  if (url.pathname === '/api/runs' && req.method === 'GET') return json(res, 200, { runs: [...runs.values()] });
  if (url.pathname === '/api/analyze' && req.method === 'POST') {
    const body = await parseBody(req);
    const id = `run-${Math.floor(1000 + Math.random() * 9000)}`;
    const run = { ...demoRun, id, repo: body.repo || 'payment-service', branch: body.branch || 'main', status: 'completed', startedAt: 'Just now' };
    runs.set(id, run);
    return json(res, 201, run);
  }
  if (url.pathname.startsWith('/api/runs/') && req.method === 'GET') {
    const run = runs.get(url.pathname.split('/').pop());
    return run ? json(res, 200, run) : json(res, 404, { error: 'Run not found' });
  }
  let file = url.pathname === '/' ? '/public/index.html' : `/public${url.pathname}`;
  try { const ext = path.extname(file); const type = ext === '.html' ? 'text/html' : ext === '.css' ? 'text/css' : 'text/javascript'; res.writeHead(200, { 'Content-Type': type }); res.end(await readFile(path.join(root, file))); }
  catch { json(res, 404, { error: 'Not found' }); }
});
server.listen(port, '0.0.0.0', () => console.log(`CodePulse AI running at http://localhost:${port}`));
