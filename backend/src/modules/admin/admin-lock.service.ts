import { ConflictException, Injectable } from '@nestjs/common';

export interface MemeModerationLockInfo {
  adminId: string;
  username: string;
  action: string;
  expiresAt: string;
}

interface InternalMemeLock {
  memeId: string;
  adminId: string;
  username: string;
  action: string;
  lockedAt: number;
  expiresAt: number;
}

const LOCK_TTL_MS = 90_000;

@Injectable()
export class AdminLockService {
  private readonly locks = new Map<string, InternalMemeLock>();

  private getActiveEntry(memeId: string): InternalMemeLock | null {
    const entry = this.locks.get(memeId);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.locks.delete(memeId);
      return null;
    }
    return entry;
  }

  getLock(memeId: string): MemeModerationLockInfo | null {
    const entry = this.getActiveEntry(memeId);
    if (!entry) return null;
    return {
      adminId: entry.adminId,
      username: entry.username,
      action: entry.action,
      expiresAt: new Date(entry.expiresAt).toISOString(),
    };
  }

  acquireLock(
    memeId: string,
    adminId: string,
    username: string,
    action = 'moderasyon',
  ): MemeModerationLockInfo {
    const existing = this.getActiveEntry(memeId);
    if (existing && existing.adminId !== adminId) {
      throw new ConflictException(
        `Bu meme şu anda @${existing.username} tarafından işleniyor (${existing.action}). Lütfen işlemin bitmesini bekleyin.`,
      );
    }

    const now = Date.now();
    const next: InternalMemeLock = {
      memeId,
      adminId,
      username: username || 'yönetici',
      action,
      lockedAt: existing?.lockedAt || now,
      expiresAt: now + LOCK_TTL_MS,
    };
    this.locks.set(memeId, next);

    return {
      adminId: next.adminId,
      username: next.username,
      action: next.action,
      expiresAt: new Date(next.expiresAt).toISOString(),
    };
  }

  releaseLock(memeId: string, adminId: string): { released: boolean } {
    const existing = this.getActiveEntry(memeId);
    if (!existing) {
      return { released: true };
    }
    if (existing.adminId === adminId) {
      this.locks.delete(memeId);
      return { released: true };
    }
    return { released: false };
  }

  assertCanActOnMeme(memeId: string, adminId?: string): void {
    if (!adminId || !memeId) return;
    const existing = this.getActiveEntry(memeId);
    if (existing && existing.adminId !== adminId) {
      throw new ConflictException(
        `Bu meme şu anda @${existing.username} tarafından işleniyor (${existing.action}). Lütfen işlemin bitmesini bekleyin.`,
      );
    }
  }
}
