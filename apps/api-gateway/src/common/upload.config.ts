import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import * as crypto from 'crypto';
import * as fs from 'fs';
import { diskStorage } from 'multer';
import * as path from 'path';

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export function resolveUploadDir(): string {
  const configured = process.env.UPLOAD_DIR;
  if (configured && path.isAbsolute(configured)) {
    return configured;
  }
  const repoRoot = path.resolve(__dirname, '../../../..');
  return path.resolve(repoRoot, configured || 'uploads');
}

export function createAttendanceUploadOptions(): MulterOptions {
  const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB) || 5;

  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        const targetDir = path.join(resolveUploadDir(), 'attendance');
        fs.mkdirSync(targetDir, { recursive: true });
        cb(null, targetDir);
      },
      filename: (_req, file, cb) => {
        const ext = ALLOWED_MIME_TYPES[file.mimetype] || '.jpg';
        cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
      },
    }),
    limits: {
      fileSize: maxFileSizeMb * 1024 * 1024,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME_TYPES[file.mimetype]) {
        return cb(
          new BadRequestException('Format foto harus berupa JPG, PNG, atau WebP'),
          false,
        );
      }
      cb(null, true);
    },
  };
}

export function safeUnlinkFile(filePath?: string) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // ignore cleanup failure
  }
}
