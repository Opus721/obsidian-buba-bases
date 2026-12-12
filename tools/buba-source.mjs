import {readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const bubaVersion = '1.7.1';
export const bubaCommit = '34ff2046fb9f5aead99b8a97de643680f0b9a65b';
export const frozenBubaSource = fileURLToPath(new URL('../vendor/buba-obsidian/', import.meta.url));

export async function requireFrozenBubaSource(directory = frozenBubaSource) {
  const source = resolve(directory);
  const commit = (await readFile(join(source, 'SOURCE_COMMIT'), 'utf8')).trim();
  if (commit !== bubaCommit) throw Error(`Expected Buba ${bubaVersion} source at ${bubaCommit}: ${source}`);
  return source;
}
