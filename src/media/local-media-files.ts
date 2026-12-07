import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { MediaFiles } from './media-files.js';

/** MEDIA_STORAGE=local: files under MEDIA_ROOT, which this server serves at /media. */
export class LocalMediaFiles extends MediaFiles {
  constructor(private readonly root: string) {
    super();
  }

  baseUrl(origin: string) {
    return `${origin}/media`;
  }

  read(path: string) {
    return readFile(join(this.root, path));
  }

  protected async write(path: string, data: Buffer) {
    await mkdir(dirname(join(this.root, path)), { recursive: true });
    await writeFile(join(this.root, path), data);
  }

  protected async duplicate(from: string, to: string) {
    await mkdir(dirname(join(this.root, to)), { recursive: true });
    await copyFile(join(this.root, from), join(this.root, to));
  }

  protected async delete(path: string) {
    await rm(join(this.root, path), { force: true });
  }
}
