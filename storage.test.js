import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { build } from 'esbuild';
import { initial } from './src/model.js';

// Run the actual client against a stand-in for Apps Script's property store.
const bundle = await build({
  entryPoints: ['src/storage.jsx'],
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'browser',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const { exchange, backup, restore } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);

function server() {
  const values = {};
  const digest = (s) => createHash('sha256').update(s).digest();
  const ctx = {
    Utilities: {
      computeDigest: (a, b) => digest(b),
      base64Encode: (v) => v.toString('base64'),
      DigestAlgorithm: { SHA_256: '' },
      getUuid: () => crypto.randomUUID(),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => values[k],
        setProperties: (x) => Object.assign(values, x),
        setProperty: (k, v) => (values[k] = v),
        getProperties: () => ({ ...values }),
        deleteProperty: (k) => delete values[k],
      }),
    },
    ContentService: {
      createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }),
      MimeType: { JSON: '' },
    },
  };
  vm.runInNewContext(
    readFileSync('public/cloud.txt', 'utf8').replace(
      'HASH_DA_CONFIGURARE',
      digest('sample').toString('base64'),
    ),
    ctx,
  );
  return { values, request: (contents) => ctx.doPost({ postData: { contents } }) };
}

test('Cloud simulato · cifratura, scambio sui due telefoni, conflitto e codice errato', async (t) => {
  const { request, values } = server();
  t.mock.method(globalThis, 'fetch', async (url, args) => ({
    ok: true,
    json: async () => request(args.body),
  }));
  const p = {
    auth: 'sample',
    key: Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64'),
    url: 'https://script.google.com/macros/s/test/exec',
  };
  const db = initial();
  await exchange(p, db);
  const a = await exchange(p, {
    ...db,
    x: { group: 'entry', id: 'x', t: 1, name: 'esempio riservato' },
  });
  const b = await exchange(p, { ...db, y: { group: 'entry', id: 'y', t: 1, name: 'secondo' } });
  assert.equal(b.x.name, 'esempio riservato');
  assert.equal((await exchange(p, a)).y.name, 'secondo');
  assert.ok(!JSON.stringify(values).includes('esempio riservato'));
  assert.equal(request(JSON.stringify({ auth: p.auth, rev: '0', put: 'vecchio' })).error, 'retry');
  await assert.rejects(exchange({ ...p, auth: 'wrong' }, db));
  await assert.rejects(exchange({ ...p, key: btoa('00000000000000000000000000000000') }, db));
});
test('Backup · recupero, separazione degli spazi e frase errata', async (t) => {
  let file;
  globalThis.document = { createElement: () => ({ click() {} }) };
  t.mock.method(URL, 'createObjectURL', (x) => {
    file = x;
    return 'blob:test';
  });
  t.mock.method(globalThis, 'setTimeout', () => {});
  const data = initial();
  await backup(data, 'frase di prova', 'me');
  assert.deepEqual(await restore(file, 'frase di prova', 'me'), data);
  await assert.rejects(restore(file, 'frase di prova', 'family'));
  await assert.rejects(restore(file, 'errata', 'me'));
  delete globalThis.document;
});
