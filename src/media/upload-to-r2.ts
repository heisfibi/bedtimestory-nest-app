import { existsSync } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { appConfig } from '../app.config.js';
import { R2MediaFiles, r2Settings } from './r2-media-files.js';

// `npm run media:to-r2` (after `npm run build`): copies the files under
// MEDIA_ROOT into the R2 bucket at the same paths, so the books, pictures and
// music the database already lists are there when MEDIA_STORAGE becomes r2.
// Files the bucket already has at the same size are skipped, so it's safe to
// run again.
if (existsSync('.env')) process.loadEnvFile();
const config = appConfig();
const r2 = new R2MediaFiles(r2Settings(config));
const root = config.mediaRoot;

const paths = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
  .map((entry) =>
    relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'),
  );

let uploaded = 0;
for (const path of paths) {
  const { size } = await stat(join(root, path));
  if ((await r2.sizeOf(path)) === size) continue;
  await r2.write(path, await readFile(join(root, path)));
  uploaded++;
  console.log(`Uploaded ${path}`);
}
console.log(
  `${uploaded} uploaded, ${paths.length - uploaded} already in ${config.r2.bucket}.`,
);
