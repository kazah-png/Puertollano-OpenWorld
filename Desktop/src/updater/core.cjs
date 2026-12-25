// Update rules without network, windows or Electron: versions, signed manifests, choosing what to download, checking and unpacking files.
// Covered by Tests/updater.mjs. Nothing here trusts anything that has not been signed with one of the keys in keys.json.
// Electron's own fs opens .asar files as folders; original-fs is the plain one. Outside Electron it does not exist.
const crypto = require('node:crypto'), fs = (() => { try { return require('original-fs'); } catch { return require('node:fs'); } })(), path = require('node:path'), zlib = require('node:zlib');

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;
const parse = v => { const m = SEMVER.exec(String(v)); return m ? { n: [+m[1], +m[2], +m[3]], pre: m[4] ? m[4].split('.') : null, text: String(v).replace(/^v/, '') } : null; };
/** Semantic order: negative when a is older than b. Throws on anything that is not a version. */
function compare(a, b) {
  const A = parse(a), B = parse(b); if (!A || !B) throw new Error('not a version'); for (let i = 0; i < 3; i++) if (A.n[i] !== B.n[i]) return A.n[i] - B.n[i]; if (!A.pre || !B.pre) return A.pre ? -1 : B.pre ? 1 : 0;
  for (let i = 0; i < Math.max(A.pre.length, B.pre.length); i++) { const x = A.pre[i], y = B.pre[i]; if (x === undefined) return -1; if (y === undefined) return 1; if (x === y) continue; const p = /^\d+$/.test(x), q = /^\d+$/.test(y); return p && q ? x - y : p ? -1 : q ? 1 : x < y ? -1 : 1; } return 0;
}
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const hashFile = f => new Promise((ok, no) => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', d => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', no); });
/** Same, for the installer process, which works without waiting. */
const hashFileSync = f => { const h = crypto.createHash('sha256'), b = Buffer.alloc(1 << 20), fd = fs.openSync(f, 'r'); try { for (let n; (n = fs.readSync(fd, b, 0, b.length, null)) > 0;) h.update(b.subarray(0, n)); } finally { fs.closeSync(fd); } return h.digest('hex'); };

const platformOf = (p = process.platform, a = process.arch, env = process.env) => p === 'linux' && env.APPIMAGE ? `linux-${a}-appimage` : `${{ win32: 'windows', darwin: 'macos' }[p] || p}-${a}`;
/** A path inside a package: relative, with no way out of the folder, no drive, no odd names. */
function safePath(p) { if (typeof p !== 'string' || !p || p.length > 240 || /[\0-\x1f<>:"|?*\\]/.test(p) || p.startsWith('/')) return false; return p.split('/').every(s => s && s !== '.' && s !== '..' && !/[ .]$/.test(s) && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s)); }

/** Checks the signature first and only then reads the manifest. keys: {id: base64 of a raw Ed25519 public key}. */
function readManifest(text, sig, keys) {
  const buf = Buffer.isBuffer(text) ? text : Buffer.from(text), S = JSON.parse(String(sig)); const k = keys[S.key]; if (!k || S.alg !== 'ed25519') throw fail('signature', 'unknown key'); const pub = crypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(k, 'base64')]), format: 'der', type: 'spki' }); if (!crypto.verify(null, buf, pub, Buffer.from(S.sig, 'base64'))) throw fail('signature', 'bad signature');
  let M; try { M = JSON.parse(buf.toString('utf8')); } catch { throw fail('manifest', 'not JSON'); } return checkManifest(M);
}
function checkManifest(M) {
  const bad = w => { throw fail('manifest', w); }, hex = h => /^[0-9a-f]{64}$/.test(h || ''), file = f => typeof f?.name === 'string' && /^[A-Za-z0-9._-]{1,140}$/.test(f.name) && !f.name.startsWith('.') && Number.isSafeInteger(f.size) && f.size > 0 && f.size < 2e9 && hex(f.sha256); if (M?.format !== 1) bad('format'); if (!parse(M.version)) bad('version'); if (!['alpha', 'stable'].includes(M.channel)) bad('channel'); if (!M.platforms || typeof M.platforms !== 'object') bad('platforms');
  for (const k in M.platforms) { const p = M.platforms[k]; if (!/^[a-z0-9-]+$/.test(k) || !file(p.full)) bad('package ' + k); if (!Array.isArray(p.files) || p.files.length > 5000) bad('files ' + k); for (const f of p.files) if (!safePath(f.p) || !Number.isSafeInteger(f.s) || f.s < 0 || !hex(f.h)) bad('file ' + k); for (const d of p.deltas || []) if (!parse(d.from) || !file(d) || !Array.isArray(d.files) || !d.files.every(safePath) || !Array.isArray(d.remove || []) || !(d.remove || []).every(safePath) || !Array.isArray(d.patched || []) || !(d.patched || []).every(q => d.files.includes(q))) bad('delta ' + k); } if (M.minVersion && !parse(M.minVersion)) bad('minVersion'); return M;
}
const fail = (code, msg) => Object.assign(new Error(msg || code), { code });

/** The newest published release that this copy may use. Drafts, releases without a signed manifest and older ones are left out. */
function pickRelease(list, current, channel) {
  const ok = (Array.isArray(list) ? list : []).filter(r => r && !r.draft && parse(r.tag_name) && (channel === 'alpha' || !r.prerelease) && compare(r.tag_name, current) > 0 && r.assets?.some(a => a.name === 'update-manifest.json') && r.assets.some(a => a.name === 'update-manifest.sig')); ok.sort((a, b) => compare(b.tag_name, a.tag_name)); return ok[0] || null;
}
/** Decides between the changed files and the whole package. */
function plan(M, platform, current, whole) {
  const P = M.platforms[platform]; if (!P) throw fail('platform', platform); if (compare(M.version, current) <= 0) throw fail('older', M.version); if (M.minVersion && compare(current, M.minVersion) < 0) throw fail('manual', M.minVersion); const d = !whole && (P.deltas || []).find(d => compare(d.from, current) === 0 && d.size < P.full.size * .8); return d ? { mode: 'delta', asset: d, files: d.files, remove: d.remove || [], patched: d.patched || [], all: P.files } : { mode: 'full', asset: P.full, files: P.files.map(f => f.p), remove: [], all: P.files, single: !!P.full.single };
}

// ---- archives ---------------------------------------------------------------------------------------------------------------------
/** Reads a ZIP from disk, one entry at a time, and gives each to `each(name, data, mode)`. Links, encryption and unsafe names are refused. */
function unzip(file, each) {
  const fd = fs.openSync(file, 'r'); try {
    const size = fs.fstatSync(fd).size, rd = (pos, n) => { const b = Buffer.alloc(n); let got = 0; while (got < n) { const r = fs.readSync(fd, b, got, n - got, pos + got); if (!r) throw fail('archive', 'cut short'); got += r; } return b; }, tail = rd(Math.max(0, size - 66000), Math.min(size, 66000)); let e = tail.length - 22; while (e >= 0 && tail.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw fail('archive', 'no directory'); const n = tail.readUInt16LE(e + 10), cs = tail.readUInt32LE(e + 12), co = tail.readUInt32LE(e + 16); if (n === 0xffff || co === 0xffffffff) throw fail('archive', 'too large'); const C = rd(co, cs); let p = 0, total = 0;
    for (let i = 0; i < n; i++) { if (C.readUInt32LE(p) !== 0x02014b50) throw fail('archive', 'directory'); const flag = C.readUInt16LE(p + 8), m = C.readUInt16LE(p + 10), crc = C.readUInt32LE(p + 16), zs = C.readUInt32LE(p + 20), us = C.readUInt32LE(p + 24), nl = C.readUInt16LE(p + 28), xl = C.readUInt16LE(p + 30), cl = C.readUInt16LE(p + 32), ext = C.readUInt32LE(p + 38), lo = C.readUInt32LE(p + 42), name = C.toString('utf8', p + 46, p + 46 + nl).replace(/\\/g, '/'); p += 46 + nl + xl + cl; if (name.endsWith('/')) continue; const mode = ext >>> 16; if (flag & 1 || (mode & 0xf000) === 0xa000) throw fail('archive', 'entry type'); if (!safePath(name)) throw fail('path', name); total += us; if (total > 3e9) throw fail('archive', 'too large'); const L = rd(lo, 30); if (L.readUInt32LE(0) !== 0x04034b50) throw fail('archive', 'entry'); const z = rd(lo + 30 + L.readUInt16LE(26) + L.readUInt16LE(28), zs), d = m === 0 ? z : m === 8 ? zlib.inflateRawSync(z, { maxOutputLength: Math.max(1, us) }) : null; if (!d || d.length !== us || (zlib.crc32 && zlib.crc32(d) !== crc)) throw fail('archive', 'damaged ' + name); each(name, d, mode & 0o777); }
  } finally { fs.closeSync(fd); }
}
/** Reads a .tar.gz in the same way. */
function untar(file, each) {
  const b = zlib.gunzipSync(fs.readFileSync(file), { maxOutputLength: 3e9 }); let p = 0, long = null; while (p + 512 <= b.length) { const h = b.subarray(p, p + 512); if (h.every(v => v === 0)) break; const str = (o, n) => { const s = h.subarray(o, o + n), z = s.indexOf(0); return s.toString('utf8', 0, z < 0 ? n : z); }, oct = (o, n) => parseInt(str(o, n).trim() || '0', 8), size = oct(124, 12), type = String.fromCharCode(h[156] || 48), pre = str(257, 5) === 'ustar' ? str(345, 155) : ''; let name = long || (pre ? pre + '/' : '') + str(0, 100); const d = b.subarray(p + 512, p + 512 + size); p += 512 + Math.ceil(size / 512) * 512; if (type === 'L') { long = d.toString('utf8').replace(/\0.*$/, ''); continue; } if (type === 'x' || type === 'g') { const m = /(?:^|\n)\d+ path=([^\n]+)/.exec(d.toString('utf8')); if (m && type === 'x') long = m[1]; continue; } long = null; name = name.replace(/^\.\//, ''); if (type === '5' || !name) continue; if (type !== '0' && type !== '\0') throw fail('archive', 'entry type'); if (!safePath(name)) throw fail('path', name); each(name, Buffer.from(d), oct(100, 8) & 0o777); }
}
/** Minimal ZIP writer for the packages of changed files. files: [{name, data, mode}]. */
function zip(files) {
  const out = [], dir = []; let off = 0; for (const f of files) { const n = Buffer.from(f.name), z = zlib.deflateRawSync(f.data, { level: 9 }), use = z.length < f.data.length ? z : f.data, m = use === z ? 8 : 0, crc = zlib.crc32(f.data), h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(m, 8); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(use.length, 18); h.writeUInt32LE(f.data.length, 22); h.writeUInt16LE(n.length, 26); const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x314, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(m, 10); c.writeUInt16LE(0x21, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(use.length, 20); c.writeUInt32LE(f.data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(((0o100000 | (f.mode || 0o644)) << 16) >>> 0, 38); c.writeUInt32LE(off, 42); out.push(h, n, use); dir.push(c, n); off += 30 + n.length + use.length; } const D = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(D.length, 12); e.writeUInt32LE(off, 16); return Buffer.concat([...out, D, e]);
}
// ---- big files of which only a little changes: the Windows program carries its version inside, so all of it would travel for a few hundred bytes ------------
const BLOCK = 65536;
/** The blocks of `now` that differ from `was`, or null when sending the whole file costs about the same. */
function diffBlocks(was, now) {
  const L = []; let n = 0; for (let i = 0; i * BLOCK < now.length; i++) { const a = now.subarray(i * BLOCK, (i + 1) * BLOCK), b = was.subarray(i * BLOCK, (i + 1) * BLOCK); if (a.equals(b)) continue; const h = Buffer.alloc(4); h.writeUInt32LE(i); L.push(h, a); n += a.length; if (n > now.length * .4) return null; }
  const h = Buffer.alloc(16); h.write('PTB1'); h.writeUInt32LE(BLOCK, 4); h.writeUInt32LE(now.length, 8); h.writeUInt32LE(L.length / 2, 12); return Buffer.concat([h, ...L]);
}
/** Rebuilds the new file. Whoever calls this checks the hash of the result, so a changed or damaged original can never get through. */
function patchBlocks(was, d) {
  const bad = () => fail('hash', 'blocks'); if (d.length < 16 || d.toString('latin1', 0, 4) !== 'PTB1') throw bad(); const B = d.readUInt32LE(4), size = d.readUInt32LE(8), n = d.readUInt32LE(12); if (B !== BLOCK || size > 2e9) throw bad(); const o = Buffer.alloc(size); was.copy(o, 0, 0, Math.min(size, was.length)); let p = 16; for (let k = 0; k < n; k++) { if (p + 4 > d.length) throw bad(); const at = d.readUInt32LE(p) * B, len = Math.min(B, size - at); p += 4; if (len <= 0 || p + len > d.length) throw bad(); d.copy(o, at, p, p + len); p += len; } return o;
}
/** Unpacks into an empty folder and checks every file against the signed list. */
function unpack(file, dir, P, root) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const want = new Map(P.all.map(f => [f.p, f])), left = new Set(P.files); const put = (name, data, mode) => { if (root && name.endsWith('.blocks') && (P.patched || []).includes(name.slice(0, -7))) { name = name.slice(0, -7); let was; try { was = fs.readFileSync(path.join(root, ...name.split('/'))); } catch { throw fail('hash', name); } data = patchBlocks(was, data); } const f = want.get(name); if (!f || !left.has(name)) return; if (data.length !== f.s || sha256(data) !== f.h) throw fail('hash', name); const t = path.join(dir, ...name.split('/')); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.writeFileSync(t, data, { mode: f.x || mode & 0o111 ? 0o755 : 0o644 }); left.delete(name); };
  if (P.single) { const f = P.all[0]; put(f.p, fs.readFileSync(file), 0o755); } else if (/\.tar\.gz$/.test(P.asset.name)) { let root = null; untar(file, (n, d, m) => { const i = n.indexOf('/'); if (i < 0) return; root ??= n.slice(0, i); if (n.slice(0, i) === root) put(n.slice(i + 1), d, m); }); } else unzip(file, put); if (left.size) throw fail('incomplete', [...left][0]); return dir;
}
module.exports = { parse, compare, sha256, hashFile, hashFileSync, platformOf, safePath, readManifest, checkManifest, pickRelease, plan, unzip, untar, zip, unpack, diffBlocks, patchBlocks, fail };
