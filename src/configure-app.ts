import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { appConfig, type AppConfig } from './app.config.js';

// Shared by main.ts and the e2e tests so both run the same app.
export function configureApp(app: NestExpressApplication) {
  const { mediaStorage, mediaRoot, r2 } = app.get<AppConfig>(appConfig.KEY);
  // On Railway https ends at its proxy, and requests arrive here as plain
  // http. Trusting the one proxy in front makes request.protocol https (so the
  // links to books, pictures and music are too: store builds of the app refuse
  // http) and request.ip the caller's own rather than the proxy's.
  app.set('trust proxy', 1);
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  if (mediaStorage === 'r2') {
    // New links point at the bucket itself; links handed out while files
    // were served from here (and the website's /media rewrite) follow on.
    app.use(
      '/media',
      (request: Request, response: Response, next: NextFunction) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          return next();
        }
        response.redirect(302, `${r2.publicUrl}${request.path}`);
      },
    );
  } else {
    app.useStaticAssets(mediaRoot, { prefix: '/media/' });
  }
  return app;
}
