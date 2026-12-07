import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { extname } from 'node:path';
import type { AppConfig } from '../app.config.js';
import { MediaFiles } from './media-files.js';

export interface R2Settings {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** The bucket's public address (custom domain or r2.dev), without a trailing slash. */
  publicUrl: string;
}

/** The R2_* settings, or an error naming the ones that are missing. */
export function r2Settings({ r2 }: AppConfig): R2Settings {
  const missing = Object.entries({
    R2_ACCOUNT_ID: r2.accountId,
    R2_ACCESS_KEY_ID: r2.accessKeyId,
    R2_SECRET_ACCESS_KEY: r2.secretAccessKey,
    R2_BUCKET: r2.bucket,
    R2_PUBLIC_URL: r2.publicUrl,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length) {
    throw new Error(
      `Cloudflare R2 storage needs ${missing.join(', ')} (see .env.example)`,
    );
  }
  return r2 as R2Settings;
}

/**
 * MEDIA_STORAGE=r2: files in a Cloudflare R2 bucket, through its S3 API.
 * Clients fetch them straight from the bucket's public address, so books and
 * music don't pass through this server.
 */
export class R2MediaFiles extends MediaFiles {
  private readonly client: S3Client;

  constructor(private readonly settings: R2Settings) {
    super();
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${settings.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: settings.accessKeyId,
        secretAccessKey: settings.secretAccessKey,
      },
      // Cloudflare's advice for R2: only send and check the checksums S3
      // operations require, not the SDK's newer defaults.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  baseUrl() {
    return this.settings.publicUrl;
  }

  async read(path: string) {
    const { Body } = await this.client.send(
      new GetObjectCommand({ Bucket: this.settings.bucket, Key: path }),
    );
    if (!Body) throw new Error(`R2 returned no content for ${path}`);
    return Buffer.from(await Body.transformToByteArray());
  }

  /** Public here too, for `npm run media:to-r2`. */
  override async write(path: string, data: Buffer) {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.settings.bucket,
        Key: path,
        Body: data,
        ...headers(path),
      }),
    );
  }

  /** The stored file's size in bytes, or null if there's no such file. */
  async sizeOf(path: string) {
    try {
      const { ContentLength } = await this.client.send(
        new HeadObjectCommand({ Bucket: this.settings.bucket, Key: path }),
      );
      return ContentLength ?? 0;
    } catch (error) {
      if ((error as { name?: string }).name === 'NotFound') return null;
      throw error;
    }
  }

  protected async duplicate(from: string, to: string) {
    await this.client.send(
      new CopyObjectCommand({
        Bucket: this.settings.bucket,
        Key: to,
        CopySource: `${this.settings.bucket}/${from}`,
        MetadataDirective: 'REPLACE',
        ...headers(to),
      }),
    );
  }

  protected async delete(path: string) {
    // Succeeds whether or not the file is there.
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.settings.bucket, Key: path }),
    );
  }
}

// What the bucket sends with each file. A stored file never changes (a new
// version gets a new name), so browsers and Cloudflare's cache may keep it.
function headers(path: string) {
  return {
    ContentType:
      CONTENT_TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream',
    CacheControl: 'public, max-age=31536000, immutable',
  };
}

const CONTENT_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};
