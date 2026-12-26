// Updates an untouched published package to a candidate one, through a local copy of the release feed and the real signing key.
// The packages of this test are the ones players download, so it covers the updater that is already installed on their computers.
// The feed is a local copy, and up to 0.0.3 the game used another network function with a local feed: see updater-live.mjs for the real thing.
// Usage (Linux): UPDATE_SIGNING_KEY=$(cat key.pem) node Tests/updater-published.mjs --old <v0.0.2 tar.gz> --new <v0.0.3 tar.gz> [--dir <work folder>]
// With --signed <folder> it serves the files of a release exactly as they were published, signed list included, and needs no key.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import { join, dirname, basename } from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawn, spawnSync } from 'node:child_process'; import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), C = createRequire(import.meta.url)('../Desktop/src/updater/core.cjs'), arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; }, sleep = ms => new Promise(r => setTimeout(r, ms));
const T = arg('dir') || fs.mkdtempSync(join(os.tmpdir(), 'ptow-pub-')), OLD = arg('old'), NEW = arg('new'), ver = f => /-v(\d+\.\d+\.\d+)-/.exec(basename(f))[1], A = ver(OLD), B = ver(NEW), dist = join(T, 'dist'), prev = join(T, 'prev'), results = [];
const check = (n, ok, d) => { results.push(!!ok); console.log(ok ? '✓' : '✗', n, ok ? '' : JSON.stringify(d)?.slice(0, 900)); };
for (const d of [dist, prev]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); } fs.copyFileSync(NEW, join(dist, basename(NEW))); fs.copyFileSync(OLD, join(prev, basename(OLD)));
const SIGNED = arg('signed'); if (SIGNED) for (const f of fs.readdirSync(SIGNED)) fs.copyFileSync(join(SIGNED, f), join(dist, f));
const m = SIGNED ? { stdout: 'Published signed list', stderr: '', status: 0 } : spawnSync(process.execPath, [join(here, '../Tools/Release/manifest.mjs'), '--dist', dist, '--version', B, '--prev', prev], { encoding: 'utf8' }); console.log(m.stdout.trim(), m.stderr.trim()); if (m.status || !fs.existsSync(join(dist, 'update-manifest.sig'))) process.exit(2);
const M = JSON.parse(fs.readFileSync(join(dist, 'update-manifest.json'))), P = M.platforms['linux-x64'], S = { manifest: true, spoil: false, down: false, hits: [] }; console.log('whole', P.full.size, 'changes', P.deltas.map(d => [d.from, d.size, d.files]));
const srv = http.createServer((q, r) => {
  S.hits.push(q.url); if (S.down) return r.destroy(); const base = `http://127.0.0.1:${srv.address().port}`;
  if (q.url.startsWith('/releases')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify([{ tag_name: 'v' + B, prerelease: true, draft: false, published_at: new Date().toISOString(), body: '', assets: fs.readdirSync(dist).filter(n => S.manifest || !/^update-manifest/.test(n)).map(n => ({ name: n, browser_download_url: `${base}/dl/${n}` })) }])); }
  if (q.url.startsWith('/dl/')) { r.writeHead(302, { location: `${base}/file/${q.url.slice(4)}` }); return r.end(); } // like GitHub
  const f = join(dist, q.url.slice(6)); if (!/^\/file\/[\w.-]+$/.test(q.url) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } const d = fs.readFileSync(f); if (S.spoil && !/manifest/.test(f)) d[d.length >> 1] ^= 255; r.writeHead(200, { 'content-length': d.length }); r.end(d);
}); await new Promise(r => srv.listen(0, '127.0.0.1', r));
const root = join(T, 'installed'), user = join(T, 'user'), log = join(T, 'log.jsonl'), read = () => { try { return fs.readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l)); } catch { return []; } };
fs.rmSync(root, { recursive: true, force: true }); fs.rmSync(user, { recursive: true, force: true }); fs.mkdirSync(root); spawnSync('tar', ['xzf', OLD, '-C', root, '--strip-components=1']);
const tree = () => Object.fromEntries(fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => { const p = join(e.parentPath, e.name); return [p.slice(root.length + 1), C.sha256(fs.readFileSync(p))]; })), before = tree();
const xv = process.env.DISPLAY ? null : spawn('Xvfb', [':96', '-screen', '0', '1280x800x24'], { stdio: 'ignore' }), env = { ...process.env, SMOKE_OUT: T, ...(xv ? { DISPLAY: ':96' } : {}) }; delete env.UPDATE_SIGNING_KEY; await sleep(1500);
const start = () => { fs.rmSync(log, { force: true }); S.hits = []; return spawn(join(root, 'puertollano-openworld'), [`--user-data-dir=${user}`, `--update-feed=http://127.0.0.1:${srv.address().port}/releases`, `--update-test=${log}`, '--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'], { cwd: root, env, stdio: 'ignore', detached: true }); };
const until = async (f, s) => { for (let i = 0; i < s; i++) { if (f()) return true; await sleep(1000); } return false; }, stop = async c => { try { process.kill(-c.pid); } catch { /* it closed by itself */ } await sleep(2500); }, same = () => JSON.stringify(tree()) === JSON.stringify(before);
const only = (process.argv.includes('--quick'));
if (!only) {
  S.manifest = false; let c = start(); await until(() => S.hits.length && read().some(l => l.step === 'offered'), 420); check('A release without the signed list is not offered and nothing changes', read().some(l => l.step === 'offered' && !l.shown) && same(), [read(), S.hits]); await stop(c);
  S.manifest = true; S.down = true; c = start(); await until(() => read().some(l => l.step === 'offered'), 420); check('Without a connection the game opens and plays as always', read().some(l => l.step === 'offered' && !l.shown) && same(), [read(), S.hits]); await stop(c);
  S.down = false; S.spoil = true; c = start(); await until(() => read().some(l => l.step === 'downloaded') || c.exitCode !== null, 420); check('A damaged download is refused and nothing changes', read().some(l => l.step === 'downloaded' && /No se ha podido/.test(l.text)) && same(), [read(), S.hits]); await stop(c); S.spoil = false;
}
{
  const c = start(); await until(() => read().some(l => l.step === 'after'), 700); await sleep(4000); const L = read(), of = s => L.find(l => l.step === s), a = of('after'), w = L.filter(l => l.step === 'loaded').pop();
  check(`The published ${A} offers ${B} in Spanish`, of('offered')?.shown && of('offered').version === A && /Nueva actualización disponible/i.test(of('offered').text), of('offered')); check('It checks the signature with the key it was published with, and downloads', of('downloaded')?.ok && !/No se ha podido/.test(of('downloaded').text), [of('downloaded'), S.hits]);
  check(`${B} opens by itself and says so`, a?.version === B && /actualizad/i.test(a.told || ''), a); check('The save and the settings of the old version are still there', w?.version === B && w.money === 4321 && w.navaja === 1 && w.vol === .33, w);
  const now = tree(); check('Every installed file is the published one', P.files.every(f => now[f.p] === f.h) && fs.existsSync(join(user, 'save-backups')), P.files.filter(f => now[f.p] !== f.h)); console.log('downloaded', S.hits.filter(h => /\/dl\/P/.test(h))); await stop(c);
}
srv.close(); xv?.kill(); fs.writeFileSync(join(T, 'published.json'), JSON.stringify({ from: A, to: B, results }, null, 1)); console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`); process.exit(results.every(Boolean) ? 0 : 1);
