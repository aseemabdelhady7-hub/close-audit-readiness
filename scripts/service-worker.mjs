import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Writes sw.js with the exact file list of a build and the hash of each file. */
export function writeServiceWorker(/** @type {string} */ outDir, /** @type {string} */ version) {
  const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
    .map((entry) => relative(outDir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .sort()
    .map((path) => {
      const hash = createHash('sha384').update(readFileSync(join(outDir, path))).digest('base64');
      return [path, `sha384-${hash}`];
    });
  const list = JSON.stringify(files, null, 2);
  const tag = createHash('sha256').update(list).digest('hex').slice(0, 12);
  const template = readFileSync(new URL('./sw-template.js', import.meta.url), 'utf8');
  writeFileSync(
    join(outDir, 'sw.js'),
    template.replace('__VERSION__', () => `${version}-${tag}`).replace('__FILES__', () => list),
  );
}
