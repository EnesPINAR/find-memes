import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { getStoredToken, usersApi } from './api';

export const SUPPORT_EMAIL = 'neydioapp@gmail.com';
export const FEEDBACK_EMAIL = 'feedback.neydioapp@gmail.com';
const STORAGE_KEY = 'neydio_moderation_state_v1';

export interface HiddenItemMeta {
  title: string;
  kind: 'meme' | 'detective';
  previewUrl?: string | null;
  mediaType?: 'image' | 'video';
}

export interface ModerationState {
  eulaAccepted: boolean;
  blockedUsernames: string[];
  hiddenMemeIds: string[];
  hiddenDetectiveIds: string[];
  hiddenItemsMeta: Record<string, HiddenItemMeta>;
}

const DEFAULT_STATE: ModerationState = {
  eulaAccepted: false,
  blockedUsernames: [],
  hiddenMemeIds: [],
  hiddenDetectiveIds: [],
  hiddenItemsMeta: {},
};

let currentState: ModerationState = { ...DEFAULT_STATE };
let initialized = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore subscriber errors
    }
  });
}

async function readPersistedState(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    }
    return await SecureStore.getItemAsync(STORAGE_KEY);
  } catch {
    return null;
  }
}

async function writePersistedState(state: ModerationState): Promise<void> {
  try {
    const raw = JSON.stringify(state);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, raw);
      }
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY, raw);
  } catch {
    // ignore storage write failures
  }
}

function normalizeUsername(username: string): string {
  return username.replace(/^@+/, '').trim().toLowerCase();
}

export async function initModerationStore(): Promise<ModerationState> {
  if (initialized) return currentState;
  const raw = await readPersistedState();
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      currentState = {
        eulaAccepted: Boolean(parsed?.eulaAccepted),
        blockedUsernames: Array.isArray(parsed?.blockedUsernames)
          ? parsed.blockedUsernames.map(normalizeUsername).filter(Boolean)
          : [],
        hiddenMemeIds: Array.isArray(parsed?.hiddenMemeIds)
          ? parsed.hiddenMemeIds.filter((id: unknown) => typeof id === 'string')
          : [],
        hiddenDetectiveIds: Array.isArray(parsed?.hiddenDetectiveIds)
          ? parsed.hiddenDetectiveIds.filter((id: unknown) => typeof id === 'string')
          : [],
        hiddenItemsMeta:
          parsed?.hiddenItemsMeta && typeof parsed.hiddenItemsMeta === 'object'
            ? parsed.hiddenItemsMeta
            : {},
      };
    } catch {
      currentState = { ...DEFAULT_STATE };
    }
  }
  initialized = true;
  notifyListeners();
  return currentState;
}

export function getModerationState(): ModerationState {
  return currentState;
}

export function subscribeModeration(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function acceptEula(): Promise<void> {
  if (currentState.eulaAccepted) return;
  currentState = {
    ...currentState,
    eulaAccepted: true,
  };
  notifyListeners();
  await writePersistedState(currentState);
}

export async function blockUsername(username: string, syncBackend = true): Promise<void> {
  const clean = normalizeUsername(username);
  if (!clean) return;
  if (!currentState.blockedUsernames.includes(clean)) {
    currentState = {
      ...currentState,
      blockedUsernames: [...currentState.blockedUsernames, clean],
    };
    notifyListeners();
    await writePersistedState(currentState);
  }
  if (syncBackend && (await getStoredToken())) {
    usersApi.blockUser(clean).catch(() => {});
  }
}

export async function unblockUsername(username: string, syncBackend = true): Promise<void> {
  const clean = normalizeUsername(username);
  if (!clean) return;
  if (currentState.blockedUsernames.includes(clean)) {
    currentState = {
      ...currentState,
      blockedUsernames: currentState.blockedUsernames.filter((u) => u !== clean),
    };
    notifyListeners();
    await writePersistedState(currentState);
  }
  if (syncBackend && (await getStoredToken())) {
    usersApi.unblockUser(clean).catch(() => {});
  }
}

export async function hideMemeId(
  memeId: string,
  title?: string,
  previewUrl?: string | null,
  mediaType?: 'image' | 'video'
): Promise<void> {
  if (!memeId) return;
  const alreadyHidden = currentState.hiddenMemeIds.includes(memeId);
  const nextIds = alreadyHidden
    ? currentState.hiddenMemeIds
    : [...currentState.hiddenMemeIds, memeId];
  const existing = currentState.hiddenItemsMeta[memeId];
  const nextMeta: Record<string, HiddenItemMeta> = {
    ...currentState.hiddenItemsMeta,
    [memeId]: {
      title: title?.trim() || existing?.title || 'Gizlenen Meme',
      kind: 'meme',
      previewUrl: previewUrl !== undefined ? previewUrl : existing?.previewUrl ?? null,
      mediaType: mediaType ?? existing?.mediaType ?? 'image',
    },
  };
  currentState = {
    ...currentState,
    hiddenMemeIds: nextIds,
    hiddenItemsMeta: nextMeta,
  };
  notifyListeners();
  await writePersistedState(currentState);
}

export async function updateHiddenItemMeta(id: string, meta: HiddenItemMeta): Promise<void> {
  if (!id) return;
  currentState = {
    ...currentState,
    hiddenItemsMeta: {
      ...currentState.hiddenItemsMeta,
      [id]: {
        ...currentState.hiddenItemsMeta[id],
        ...meta,
      },
    },
  };
  notifyListeners();
  await writePersistedState(currentState);
}

export async function unhideMemeId(memeId: string): Promise<void> {
  if (!memeId) return;
  const nextMeta = { ...currentState.hiddenItemsMeta };
  delete nextMeta[memeId];
  currentState = {
    ...currentState,
    hiddenMemeIds: currentState.hiddenMemeIds.filter((id) => id !== memeId),
    hiddenItemsMeta: nextMeta,
  };
  notifyListeners();
  await writePersistedState(currentState);
}

export async function hideDetectiveId(requestId: string, title?: string): Promise<void> {
  if (!requestId) return;
  const alreadyHidden = currentState.hiddenDetectiveIds.includes(requestId);
  const nextIds = alreadyHidden
    ? currentState.hiddenDetectiveIds
    : [...currentState.hiddenDetectiveIds, requestId];
  const nextMeta: Record<string, HiddenItemMeta> = {
    ...currentState.hiddenItemsMeta,
    [requestId]: {
      title:
        title?.trim() ||
        currentState.hiddenItemsMeta[requestId]?.title ||
        'Gizlenen Dedektif İsteği',
      kind: 'detective',
    },
  };
  currentState = {
    ...currentState,
    hiddenDetectiveIds: nextIds,
    hiddenItemsMeta: nextMeta,
  };
  notifyListeners();
  await writePersistedState(currentState);
}

export async function unhideDetectiveId(requestId: string): Promise<void> {
  if (!requestId) return;
  const nextMeta = { ...currentState.hiddenItemsMeta };
  delete nextMeta[requestId];
  currentState = {
    ...currentState,
    hiddenDetectiveIds: currentState.hiddenDetectiveIds.filter((id) => id !== requestId),
    hiddenItemsMeta: nextMeta,
  };
  notifyListeners();
  await writePersistedState(currentState);
}

export async function syncBlockedUsersFromBackend(): Promise<void> {
  if (!(await getStoredToken())) return;
  try {
    const list = await usersApi.getBlockedUsers();
    const remoteUsernames = Array.isArray(list)
      ? list.map((u) => normalizeUsername(u.username)).filter(Boolean)
      : [];
    const merged = Array.from(new Set([...currentState.blockedUsernames, ...remoteUsernames]));
    if (
      merged.length !== currentState.blockedUsernames.length ||
      merged.some((u, i) => u !== currentState.blockedUsernames[i])
    ) {
      currentState = {
        ...currentState,
        blockedUsernames: merged,
      };
      notifyListeners();
      await writePersistedState(currentState);
    }
  } catch {
    // ignore background sync failures
  }
}
