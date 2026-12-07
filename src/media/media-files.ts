import { randomUUID } from 'node:crypto';

/**
 * Stores uploaded files (books, pictures, music) under fresh UUID names, so a
 * replaced file never shares a URL with its successor. Files are known by
 * their relative path, like `covers/<uuid>.jpg`: that's what the database
 * keeps. Where the bytes live is MEDIA_STORAGE's choice (see MediaModule):
 * LocalMediaFiles keeps them on this server's disk, R2MediaFiles in a
 * Cloudflare R2 bucket.
 */
export abstract class MediaFiles {
  /**
   * Where clients fetch stored files from: a file's URL is
   * `<baseUrl>/<path>`. `origin` is this server's, for files it serves itself.
   */
  abstract baseUrl(origin: string): string;

  abstract read(path: string): Promise<Buffer>;

  protected abstract write(path: string, data: Buffer): Promise<void>;
  protected abstract duplicate(from: string, to: string): Promise<void>;
  protected abstract delete(path: string): Promise<void>;

  /** Writes `data` to `<folder>/<uuid><extension>` and returns that relative path. */
  async save(folder: string, data: Buffer, extension: string) {
    const path = newPath(folder, extension);
    await this.write(path, data);
    return path;
  }

  /** Copies a stored file into `folder` under a new name and returns that path. */
  async copy(path: string, folder: string) {
    const target = newPath(folder, path.slice(path.lastIndexOf('.')));
    await this.duplicate(path, target);
    return target;
  }

  /** Deletes the files; missing ones (and nulls) are ignored. */
  async remove(...paths: (string | null | undefined)[]) {
    await Promise.all(
      paths
        .filter((path): path is string => !!path)
        .map((path) => this.delete(path)),
    );
  }
}

const newPath = (folder: string, extension: string) =>
  `${folder}/${randomUUID()}${extension}`;
