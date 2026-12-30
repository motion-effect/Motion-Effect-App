require('./www/update.js'); const assert = require('assert');
const good = { version: '1.0.1', bundleId: '1.0.1', url: 'https://motion-effect-app.web.app/updates/b.zip', checksum: 'a'.repeat(64), signature: 's', minimumNativeVersion: 1 };
function make({ man = good, failDl, offline, rolled, version = '1.0.0' } = {}) {
  const data = { me_projects: '[1]' }, calls = [], ids = [];
  const plugin = { getVersionCode: async () => ({ versionCode: '1' }), addListener: async () => ({ remove() {} }),
    getBundles: async () => ({ bundleIds: ids }), downloadBundle: async o => { if (failDl) throw new Error(failDl); ids.push(o.bundleId); },
    getCurrentBundle: async () => ({ bundleId: null }), setNextBundle: async o => calls.push(o.bundleId), reload: async () => calls.push('reload'),
    ready: async () => ({ rollback: !!rolled, currentBundleId: null }), deleteBundle: async () => {} };
  const up = MEUpdate.create({ plugin, version, store: { getItem: k => data[k] ?? null, setItem: (k, v) => data[k] = v },
    fetch: async () => { if (offline) throw new Error('offline'); return { ok: true, json: async () => man }; } });
  return { up, calls, data };
}
(async () => {
  assert.equal((await make({ version: '1.0.1' }).up.check()).available, false);
  const a = make(); const m = await a.up.check(); assert(m.available); await a.up.download(m); assert.deepStrictEqual(a.calls, ['1.0.1']);
  for (const why of ['koneksi putus', 'checksum tidak cocok']) { const f = make({ failDl: why }); await assert.rejects(f.up.download(m)); assert.equal(f.calls.length, 0); }
  await assert.rejects(make({ offline: true }).up.check());
  await assert.rejects(make({ man: { ...good, url: 'https://jahat.example/b.zip' } }).up.check());
  assert((await make({ man: { ...good, minimumNativeVersion: 2 } }).up.check()).needsApk);
  const r = make({ rolled: true }); await r.up.ready(); assert(r.up.history()[0].status.includes('dikembalikan'));
  await a.up.rollback(); assert.deepStrictEqual(a.calls.slice(-2), [null, 'reload']); assert.equal(a.data.me_projects, '[1]');
  console.log('LULUS update');
})().catch(e => { console.error(e); process.exit(1); });
