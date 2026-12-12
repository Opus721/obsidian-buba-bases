import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createDocument, openDocument, readRow } from '../src/model/document.mjs';
import { saveAndroidVaultEdit } from '../src/storage/android-vault.mjs';
import { fileIO } from '../src/storage/mobile-session.mjs';

async function fixture(bytes, replacement) {
  const file = { path: 'Test.bubabase' };
  const state = await openDocument(fileIO(new Blob([bytes])));
  const statsAtAppend = [];
  let stats = 0;
  let mtime = 1;
  let ctime = 1;
  function replace(nextBytes) {
    bytes = nextBytes;
    mtime++;
    ctime++;
  }
  const vault = {
    getFileByPath: path => path === file.path ? file : null,
    adapter: {
      async stat() {
        if (++stats === replacement?.at) replace(replacement.bytes);
        return { type: 'file', size: bytes.length, mtime, ctime };
      },
    },
    readBinary: async () => bytes.slice().buffer,
    async appendBinary(_file, part) {
      statsAtAppend.push(stats);
      bytes = new Uint8Array(await new Blob([bytes, part]).arrayBuffer());
      mtime++;
    },
  };
  function save(request, attachment) {
    return saveAndroidVaultEdit({
      vault, file, path: file.path, state, attachment,
      request: { ...request, documentId: state.doc.id, expectedHead: state.doc.head },
      active: () => true, scope: 'test', locks: { request: (_name, run) => run() },
    });
  }
  return { bytes: () => bytes.slice(), replace, save, statsAtAppend, vault };
}

const addRow = (operationId, rowId, title) => ({ op: 'row.add', operationId, rowId, title });

test('Android preserves a same-size sibling revision received at the final stat before append', async () => {
  const initial = createDocument('Android test');
  const a = await fixture(initial);
  const b = await fixture(initial);
  const savedA = await a.save(addRow('sibling-a', 'record', 'Alpha'));
  const savedB = await b.save(addRow('sibling-b', 'record', 'Bravo'));
  assert.notEqual(savedA.head, savedB.head);
  assert.equal(a.bytes().length, b.bytes().length);

  const attempt = addRow('local-edit', 'new-row', 'Local');
  const stable = await fixture(a.bytes());
  const saved = await stable.save(attempt);
  const after = await openDocument(saved.io);
  assert.equal((await readRow(saved.io, after, 'new-row')).values.title, 'Local');
  assert.equal(stable.statsAtAppend.length, 1);

  // Inject the replacement at the final stat this backend actually uses before append.
  const raced = await fixture(a.bytes(), { at: stable.statsAtAppend[0], bytes: b.bytes() });
  await assert.rejects(raced.save(attempt), /Файл изменился/);
  assert.equal(raced.statsAtAppend.length, 0);
  assert.deepEqual(raced.bytes(), b.bytes());
  const io = fileIO(new Blob([raced.bytes()]));
  const reopened = await openDocument(io);
  assert.equal(reopened.doc.head, savedB.head);
  assert.equal((await readRow(io, reopened, 'record')).values.title, 'Bravo');
});

test('Android acknowledges a committed edit after the append call rejects', async () => {
  const f = await fixture(createDocument('Android test'));
  const append = f.vault.appendBinary;
  f.vault.appendBinary = async (...args) => {
    await append(...args);
    throw Error('Provider close failed');
  };

  const result = await f.save(addRow('one', 'record', 'One'));
  assert.equal(f.statsAtAppend.length, 1);
  assert.equal((await openDocument(result.io)).doc.head, result.head);
});

test('Android checks file metadata between attachment parts and reopens a normal import', async () => {
  const seed = await fixture(createDocument('Android test'));
  await seed.save(addRow('row', 'record', 'Owner'));
  const content = new Uint8Array([1, 2, 3, 4]);
  const sha256 = createHash('sha256').update(content).digest('hex');
  const request = {
    op: 'attachment.import', operationId: 'import', rowId: 'record',
    assetId: 'attachment', name: 'sample.bin', bytes: content.length, sha256,
  };

  const stable = await fixture(seed.bytes());
  const imported = await stable.save(request, new Blob([content]));
  assert.equal(stable.statsAtAppend.length, 3);
  assert.equal(imported.asset.sha256, sha256);
  assert.equal((await openDocument(imported.io)).doc.head, imported.head);

  const raced = await fixture(seed.bytes());
  let replacement;
  const attachment = {
    size: async () => content.length,
    async read() {
      if (raced.statsAtAppend.length === 1) {
        replacement = raced.bytes();
        replacement[replacement.length - 1] ^= 1;
        raced.replace(replacement);
      }
      return content;
    },
  };
  await assert.rejects(raced.save(request, attachment), /Файл изменился/);
  assert.equal(raced.statsAtAppend.length, 1);
  assert.deepEqual(raced.bytes(), replacement);
});
