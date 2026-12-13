import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IStorageService, UploadResult } from './storage.interface';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const imageSizeMod = require('image-size');
const imageSize = imageSizeMod.imageSize || imageSizeMod.default || imageSizeMod;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const sharpMod = require('sharp');
const sharp = sharpMod.default || sharpMod;
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ffmpegPath: string | null = require('ffmpeg-static');
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

const execFileAsync = promisify(execFile);

@Injectable()
export class StorageService implements IStorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly driver: string;
  private readonly uploadDir: string;
  private readonly appUrl: string;
  private s3Client: S3Client | null = null;
  private readonly bucketName: string;
  private readonly publicDomain?: string;

  constructor(private configService: ConfigService) {
    this.driver = this.configService.get<string>('storage.driver', 'local');
    this.uploadDir = this.configService.get<string>('storage.uploadDir', 'uploads');
    this.appUrl = this.configService.get<string>('appUrl', 'http://localhost:3000');
    this.bucketName = this.configService.get<string>('storage.aws.bucketName', 'memeini-media');
    this.publicDomain = this.configService.get<string>('storage.aws.publicDomain');

    if (this.driver === 's3') {
      const region = this.configService.get<string>('storage.aws.region', 'eu-central-1');
      const accessKeyId = this.configService.get<string>('storage.aws.accessKeyId');
      const secretAccessKey = this.configService.get<string>('storage.aws.secretAccessKey');
      const endpoint = this.configService.get<string>('storage.aws.endpoint');

      if (accessKeyId && secretAccessKey) {
        this.s3Client = new S3Client({
          region,
          endpoint: endpoint || undefined,
          credentials: {
            accessKeyId,
            secretAccessKey,
          },
          forcePathStyle: !!endpoint,
        });
        this.logger.log(`Initialized S3 storage driver for bucket: ${this.bucketName}`);
      } else {
        this.logger.warn('AWS S3 credentials not provided. Falling back to local storage driver.');
        this.driver = 'local';
      }
    }

    if (this.driver === 'local') {
      const fullPath = path.isAbsolute(this.uploadDir)
        ? this.uploadDir
        : path.join(process.cwd(), this.uploadDir);

      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        this.logger.log(`Created uploads directory at: ${fullPath}`);
      }
    }
  }

  private getLocalPath(filename: string): string {
    return path.isAbsolute(this.uploadDir)
      ? path.join(this.uploadDir, filename)
      : path.join(process.cwd(), this.uploadDir, filename);
  }

  private async saveBuffer(
    filename: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<string> {
    if (this.driver === 's3' && this.s3Client) {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: filename,
          Body: buffer,
          ContentType: contentType,
          ACL: 'public-read',
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );

      return this.publicDomain
        ? `${this.publicDomain}/${filename}`
        : `https://${this.bucketName}.s3.${this.configService.get('storage.aws.region')}.amazonaws.com/${filename}`;
    }

    fs.writeFileSync(this.getLocalPath(filename), buffer);
    return `${this.appUrl}/uploads/${filename}`;
  }

  private async processImage(
    file: Express.Multer.File,
    uuid: string,
  ): Promise<{
    mainBuffer: Buffer;
    mainFilename: string;
    mainContentType: string;
    thumbBuffer?: Buffer;
    thumbFilename?: string;
    aspectRatio: number;
  }> {
    try {
      const rotated = sharp(file.buffer).rotate();
      const fullBuffer = await rotated
        .clone()
        .resize({ width: 1080, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

      const thumbBuffer = await rotated
        .clone()
        .resize({ width: 400, withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer();

      const meta = await sharp(fullBuffer).metadata();
      const aspectRatio =
        meta.width && meta.height
          ? parseFloat((meta.width / meta.height).toFixed(2))
          : 1.0;

      return {
        mainBuffer: fullBuffer,
        mainFilename: `${uuid}.webp`,
        mainContentType: 'image/webp',
        thumbBuffer,
        thumbFilename: `${uuid}_thumb.webp`,
        aspectRatio,
      };
    } catch (err: any) {
      this.logger.warn(`Sharp image optimization failed, using original: ${err.message}`);
      let aspectRatio = 1.0;
      try {
        const dimensions = imageSize(file.buffer);
        if (dimensions?.width && dimensions?.height) {
          aspectRatio = parseFloat((dimensions.width / dimensions.height).toFixed(2));
        }
      } catch {
        // Ignore dimension fallback errors
      }
      const ext = path.extname(file.originalname) || '.jpg';
      return {
        mainBuffer: file.buffer,
        mainFilename: `${uuid}${ext}`,
        mainContentType: file.mimetype || 'image/jpeg',
        aspectRatio,
      };
    }
  }

  private async processVideo(
    file: Express.Multer.File,
    uuid: string,
  ): Promise<{
    mainBuffer: Buffer;
    mainFilename: string;
    mainContentType: string;
    thumbBuffer?: Buffer;
    thumbFilename?: string;
    aspectRatio: number;
  }> {
    const ext = path.extname(file.originalname) || '.mp4';
    const tmpIn = path.join(os.tmpdir(), `${uuid}_in${ext}`);
    const tmpOut = path.join(os.tmpdir(), `${uuid}_out.mp4`);
    const tmpFrame = path.join(os.tmpdir(), `${uuid}_frame.jpg`);

    let mainBuffer = file.buffer;
    let mainFilename = `${uuid}${ext}`;
    let mainContentType = file.mimetype || 'video/mp4';
    let thumbBuffer: Buffer | undefined;
    let thumbFilename: string | undefined;
    let aspectRatio = 1.0;

    if (!ffmpegPath) {
      return { mainBuffer, mainFilename, mainContentType, aspectRatio };
    }

    try {
      fs.writeFileSync(tmpIn, file.buffer);

      // 1. Transcode to 720p H.264 MP4 with faststart & max 180s
      try {
        await execFileAsync(
          ffmpegPath,
          [
            '-y',
            '-i',
            tmpIn,
            '-t',
            '180',
            '-vf',
            "scale='min(720,iw)':-2",
            '-c:v',
            'libx264',
            '-pix_fmt',
            'yuv420p',
            '-preset',
            'veryfast',
            '-crf',
            '28',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            '-movflags',
            '+faststart',
            tmpOut,
          ],
          { timeout: 90000 },
        );

        if (fs.existsSync(tmpOut)) {
          mainBuffer = fs.readFileSync(tmpOut);
          mainFilename = `${uuid}.mp4`;
          mainContentType = 'video/mp4';
        }
      } catch (ffErr: any) {
        this.logger.warn(`FFmpeg video transcode skipped: ${ffErr.message}`);
      }

      // 2. Extract poster frame at 1s (fallback 0s) and convert to 400px WebP
      const sourceForThumb = fs.existsSync(tmpOut) ? tmpOut : tmpIn;
      try {
        await execFileAsync(
          ffmpegPath,
          ['-y', '-ss', '00:00:01', '-i', sourceForThumb, '-vframes', '1', '-q:v', '2', tmpFrame],
          { timeout: 15000 },
        );
      } catch {
        // Ignore 1s seek error and fall back to 0s
      }

      if (!fs.existsSync(tmpFrame)) {
        try {
          await execFileAsync(
            ffmpegPath,
            ['-y', '-ss', '00:00:00', '-i', sourceForThumb, '-vframes', '1', '-q:v', '2', tmpFrame],
            { timeout: 15000 },
          );
        } catch {
          // Ignore thumbnail extraction failure
        }
      }

      if (fs.existsSync(tmpFrame)) {
        const rawFrame = fs.readFileSync(tmpFrame);
        thumbBuffer = await sharp(rawFrame)
          .resize({ width: 400, withoutEnlargement: true })
          .webp({ quality: 75 })
          .toBuffer();
        thumbFilename = `${uuid}_thumb.webp`;

        const meta = await sharp(rawFrame).metadata();
        if (meta.width && meta.height) {
          aspectRatio = parseFloat((meta.width / meta.height).toFixed(2));
        }
      }
    } finally {
      for (const tmpFile of [tmpIn, tmpOut, tmpFrame]) {
        try {
          if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
        } catch {
          // Ignore cleanup errors
        }
      }
    }

    return {
      mainBuffer,
      mainFilename,
      mainContentType,
      thumbBuffer,
      thumbFilename,
      aspectRatio,
    };
  }

  async uploadFile(file: Express.Multer.File): Promise<UploadResult> {
    const isVideo =
      file.mimetype.startsWith('video/') ||
      /\.(mp4|mov|webm|mkv|avi)$/i.test(file.originalname || '');
    const mediaType: 'IMAGE' | 'VIDEO' = isVideo ? 'VIDEO' : 'IMAGE';
    const uuid = crypto.randomUUID();

    const processed = isVideo
      ? await this.processVideo(file, uuid)
      : await this.processImage(file, uuid);

    const url = await this.saveBuffer(
      processed.mainFilename,
      processed.mainBuffer,
      processed.mainContentType,
    );

    let thumbnailUrl: string | undefined;
    if (processed.thumbBuffer && processed.thumbFilename) {
      thumbnailUrl = await this.saveBuffer(
        processed.thumbFilename,
        processed.thumbBuffer,
        'image/webp',
      );
    }

    return {
      url,
      thumbnailUrl,
      filename: processed.mainFilename,
      mediaType,
      aspectRatio: processed.aspectRatio,
      size: processed.mainBuffer.length,
    };
  }

  async deleteFile(fileUrl: string): Promise<boolean> {
    try {
      const filename = fileUrl.split('/').pop();
      if (!filename) return false;

      const baseName = filename.replace(/\.[^.]+$/, '');
      const thumbFilename = `${baseName}_thumb.webp`;

      if (this.driver === 's3' && this.s3Client) {
        await this.s3Client.send(
          new DeleteObjectCommand({
            Bucket: this.bucketName,
            Key: filename,
          }),
        );
        try {
          await this.s3Client.send(
            new DeleteObjectCommand({
              Bucket: this.bucketName,
              Key: thumbFilename,
            }),
          );
        } catch {
          // Ignore missing thumbnail
        }
        return true;
      }

      const fullPath = this.getLocalPath(filename);
      const thumbPath = this.getLocalPath(thumbFilename);

      let deleted = false;
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        deleted = true;
      }
      if (fs.existsSync(thumbPath)) {
        fs.unlinkSync(thumbPath);
      }
      return deleted;
    } catch (err: any) {
      this.logger.error(`Error deleting file ${fileUrl}: ${err.message}`);
      return false;
    }
  }
}
