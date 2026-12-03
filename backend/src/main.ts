import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import * as express from 'express';
import * as path from 'path';

import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 3000);
  const nodeEnv = configService.get<string>('nodeEnv', 'development');
  const isProduction = nodeEnv === 'production';
  const corsOrigins = configService.get<string[]>('corsOrigins', []);
  const enableSwagger = configService.get<boolean>('enableSwagger', false);
  const uploadDir = configService.get<string>('storage.uploadDir', 'uploads');

  // Security Headers (Helmet)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows mobile app to display images
      contentSecurityPolicy: isProduction ? undefined : false,
      hsts: isProduction
        ? { maxAge: 31536000, includeSubDomains: true, preload: true }
        : false,
      referrerPolicy: { policy: 'no-referrer' },
      frameguard: { action: 'deny' },
      noSniff: true,
    }),
  );

  // Strict CORS configuration
  const devOriginPattern =
    /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|[^/]+\.(loca\.lt|trycloudflare\.com|exp\.direct))(:\d+)?$/i;

  app.enableCors({
    origin: (origin, callback) => {
      // Allow non-browser / native mobile requests with no Origin header
      if (!origin) {
        return callback(null, true);
      }
      if (corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (!isProduction && devOriginPattern.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS policy: Origin not allowed'), false);
    },
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'bypass-tunnel-reminder'],
    credentials: true,
  });

  // Serve static uploaded files locally
  const fullUploadPath = path.isAbsolute(uploadDir)
    ? uploadDir
    : path.join(process.cwd(), uploadDir);
  app.use('/uploads', express.static(fullUploadPath));

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger OpenAPI Documentation (disabled in production unless ENABLE_SWAGGER=true)
  if (!isProduction || enableSwagger) {
    const config = new DocumentBuilder()
      .setTitle("Meme'ini Bul RESTful API")
      .setDescription(
        "Meme'ini Bul (Pinterest tarzı görsel keşif, meme arama, puanlama ve koleksiyon mobil uygulaması) için geliştirilmiş RESTful API dokümantasyonu.",
      )
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: 'Bearer token giriniz',
          in: 'header',
        },
        'JWT-auth',
      )
      .addTag('Auth', 'Kimlik doğrulama, kayıt, giriş ve token yönetimi')
      .addTag('Memes', 'Keşfet akışı, meme yükleme, arama ve detaylar')
      .addTag('Search', 'Yapay zekamsı arama algoritması (bestMatch & alternatifler)')
      .addTag('Ratings', 'Yıldız puanlama ve atomik ortalama hesaplama')
      .addTag('Collections', 'Meme kaydetme ve favoriler')
      .addTag('Users', 'Kullanıcı profili ve koleksiyon sekmeleri (uploaded, starred, saved)')
      .addTag('Reports', 'Uygunsuz içerik şikayetleri')
      .addTag('Admin', 'Moderasyon ve iki aşamalı onay kuyrukları (Silme ve Etiket onayları)')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      customSiteTitle: "Meme'ini Bul API Docs",
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }

  await app.listen(port);
  logger.log(`🚀 Server running on http://localhost:${port}`);
  if (!isProduction || enableSwagger) {
    logger.log(`📚 Swagger documentation available at http://localhost:${port}/api/docs`);
  }
}
bootstrap();
