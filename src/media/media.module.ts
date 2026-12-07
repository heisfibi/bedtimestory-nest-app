import { Global, Module } from '@nestjs/common';
import { appConfig, type AppConfig } from '../app.config.js';
import { LocalMediaFiles } from './local-media-files.js';
import { MediaFiles } from './media-files.js';
import { R2MediaFiles, r2Settings } from './r2-media-files.js';

/** Provides MediaFiles everywhere, kept where MEDIA_STORAGE says. */
@Global()
@Module({
  providers: [
    {
      provide: MediaFiles,
      inject: [appConfig.KEY],
      useFactory: (config: AppConfig): MediaFiles =>
        config.mediaStorage === 'r2'
          ? new R2MediaFiles(r2Settings(config))
          : new LocalMediaFiles(config.mediaRoot),
    },
  ],
  exports: [MediaFiles],
})
export class MediaModule {}
