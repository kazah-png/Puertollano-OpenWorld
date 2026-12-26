// Requests of the updater through Electron's network stack, which respects the proxy and the certificates of the computer.
// net.fetch cannot be used with redirect: 'manual': it fails with "Redirect was cancelled" instead of returning the answer, and every download of a
// GitHub release starts with a redirect. This returns the redirect like the standard fetch, so the updater can check where it is being sent.
const { Readable } = require('node:stream');
module.exports = net => (url, { headers = {}, signal } = {}) => new Promise((ok, no) => {
  if (signal?.aborted) return no(signal.reason); const q = net.request({ url, redirect: 'manual', cache: 'no-store', credentials: 'omit' }); let done = 0, body = null;
  const end = (f, v) => { if (!done) { done = 1; f(v); } }, stop = () => { const e = signal.reason || new Error('aborted'); body?.destroy(e); end(no, e); q.abort(); }, free = () => signal?.removeEventListener('abort', stop);
  for (const [k, v] of Object.entries(headers)) q.setHeader(k, v); signal?.addEventListener('abort', stop, { once: true });
  const pack = (status, H, b) => { const h = new Headers(); for (const [k, v] of Object.entries(H)) for (const x of [].concat(v)) try { h.append(k, x); } catch { /* a header fetch does not accept */ } return new Response(b, { status, headers: h }); };
  q.on('redirect', (status, method, to, H) => { free(); end(ok, pack(status, { ...H, location: to }, null)); q.abort(); });
  q.on('response', r => { body = r; r.on('end', free); r.on('error', free); end(ok, pack(r.statusCode, r.headers, [204, 205, 304].includes(r.statusCode) ? null : Readable.toWeb(r))); });
  q.on('error', e => { free(); body?.destroy?.(e); end(no, e); }); q.end();
});
