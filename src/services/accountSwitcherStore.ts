import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  getStoredRefreshToken,
  getStoredToken,
  UserProfile,
} from './api';

export interface SavedAccountMeta {
  id: string;
  username: string;
  fullName: string;
  role: string;
  avatarEmoji?: string;
  avatarBg?: string;
  lastUsedAt: number;
}

export interface SavedAccountTokens {
  accessToken: string;
  refreshToken?: string;
}

const META_STORAGE_KEY = 'neydio_saved_accounts_meta_v1';
const TOKEN_KEY_PREFIX = 'neydio_acc_tokens_v1_';

let savedAccounts: SavedAccountMeta[] = [];
let modalOpen = false;
let hasLoadedFromStorage = false;
const listeners = new Set<() => void>();

function sanitizeKeyPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function readStorageValue(key: string): Promise<string | null> {
  const safeKey = sanitizeKeyPart(key);
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(safeKey);
    }
    return await SecureStore.getItemAsync(safeKey);
  } catch {
    return null;
  }
}

async function writeStorageValue(key: string, value: string): Promise<void> {
  const safeKey = sanitizeKeyPart(key);
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(safeKey, value);
      return;
    }
    await SecureStore.setItemAsync(safeKey, value);
  } catch {
    // ignore storage write failures
  }
}

async function deleteStorageValue(key: string): Promise<void> {
  const safeKey = sanitizeKeyPart(key);
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(safeKey);
      return;
    }
    await SecureStore.deleteItemAsync(safeKey);
  } catch {
    // ignore storage delete failures
  }
}

function notifyListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore subscriber errors
    }
  });
}

export function getSavedAccounts(): SavedAccountMeta[] {
  return savedAccounts;
}

export function isAccountSwitcherOpen(): boolean {
  return modalOpen;
}

export function openAccountSwitcher(): void {
  if (modalOpen) return;
  modalOpen = true;
  notifyListeners();
}

export function closeAccountSwitcher(): void {
  if (!modalOpen) return;
  modalOpen = false;
  notifyListeners();
}

export function subscribeAccountSwitcher(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function loadSavedAccounts(): Promise<SavedAccountMeta[]> {
  const raw = await readStorageValue(META_STORAGE_KEY);
  hasLoadedFromStorage = true;
  if (!raw) {
    savedAccounts = [];
    notifyListeners();
    return savedAccounts;
  }

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      savedAccounts = parsed
        .filter((item) => item && typeof item.id === 'string' && typeof item.username === 'string')
        .sort((a, b) => Number(b.lastUsedAt || 0) - Number(a.lastUsedAt || 0));
    } else {
      savedAccounts = [];
    }
  } catch {
    savedAccounts = [];
  }

  notifyListeners();
  return savedAccounts;
}

export async function saveAccountSession(
  user: UserProfile,
  explicitAccessToken?: string | null,
  explicitRefreshToken?: string | null
): Promise<void> {
  if (!user?.id || !user?.username) return;
  if (!hasLoadedFromStorage) {
    await loadSavedAccounts();
  }

  const accessToken = explicitAccessToken ?? (await getStoredToken());
  const refreshToken = explicitRefreshToken ?? (await getStoredRefreshToken());
  if (!accessToken) return;

  const tokenPayload: SavedAccountTokens = {
    accessToken,
    ...(refreshToken ? { refreshToken } : {}),
  };
  await writeStorageValue(
    `${TOKEN_KEY_PREFIX}${sanitizeKeyPart(user.id)}`,
    JSON.stringify(tokenPayload)
  );

  const meta: SavedAccountMeta = {
    id: user.id,
    username: user.username,
    fullName: user.fullName || user.username,
    role: user.role || 'USER',
    avatarEmoji: user.avatarEmoji,
    avatarBg: user.avatarBg,
    lastUsedAt: Date.now(),
  };

  const nextList = [
    meta,
    ...savedAccounts.filter((item) => item.id !== user.id),
  ].sort((a, b) => b.lastUsedAt - a.lastUsedAt);

  savedAccounts = nextList;
  await writeStorageValue(META_STORAGE_KEY, JSON.stringify(nextList));
  notifyListeners();
}

export async function getAccountTokens(
  accountId: string
): Promise<SavedAccountTokens | null> {
  if (!accountId) return null;
  const raw = await readStorageValue(
    `${TOKEN_KEY_PREFIX}${sanitizeKeyPart(accountId)}`
  );
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.accessToken === 'string' && parsed.accessToken) {
      return {
        accessToken: parsed.accessToken,
        refreshToken:
          typeof parsed.refreshToken === 'string' ? parsed.refreshToken : undefined,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export async function removeSavedAccount(accountId: string): Promise<void> {
  if (!accountId) return;
  if (!hasLoadedFromStorage) {
    await loadSavedAccounts();
  }
  await deleteStorageValue(`${TOKEN_KEY_PREFIX}${sanitizeKeyPart(accountId)}`);
  savedAccounts = savedAccounts.filter((item) => item.id !== accountId);
  await writeStorageValue(META_STORAGE_KEY, JSON.stringify(savedAccounts));
  notifyListeners();
}
