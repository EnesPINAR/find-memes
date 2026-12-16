import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

// Canlı / VPS HTTPS API adresi (EAS preview/production build'lerde EXPO_PUBLIC_API_URL üzerinden enjekte edilir)
export const PRODUCTION_API_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');

// Aktif tünel URL'i (npm run tunnel ile otomatik .env.local üzerinden enjekte edilir)
export const TUNNEL_URL = (process.env.EXPO_PUBLIC_TUNNEL_URL || '').trim().replace(/\/+$/, '');
export const LOCAL_SERVER_IP = '192.168.1.104';

// Metro/Expo'dan dinamik olarak geliştirici bilgisayarının IP adresini al
export function getExpoHost(): string | null {
  try {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
      (Constants as any).manifest?.debuggerHost;

    if (hostUri) {
      const host = hostUri.split(':')[0];
      // Skip tunnel domains and Hyper-V virtual adapter subnets (172.x)
      if (host && !host.includes('exp.direct') && !host.startsWith('172.') && !host.startsWith('169.254.')) {
        return host;
      }
    }
  } catch {
    // Ignore error
  }
  return null;
}

function isExpoTunnelActive(): boolean {
  try {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
      (Constants as any).manifest?.debuggerHost;

    return !!hostUri && hostUri.includes('exp.direct');
  } catch {
    return false;
  }
}

// Olası backend adreslerini öncelik sırasına göre listele
export function getBaseUrlCandidates(): string[] {
  if (Platform.OS === 'web') {
    return ['http://localhost:3000', 'http://127.0.0.1:3000'];
  }

  const candidates: string[] = [];
  const expoHost = getExpoHost();
  const isTunnel = isExpoTunnelActive();

  // Canlı / VPS HTTPS URL tanımlıysa standalone APK/IPA'da yalnızca buna bağlan (localhost'a düşme)
  if (PRODUCTION_API_URL) {
    return [PRODUCTION_API_URL];
  }

  // Expo --tunnel modu aktifse tünel URL'ini önceliklendir:
  if (isTunnel && TUNNEL_URL) {
    candidates.push(TUNNEL_URL);
  }

  // Standart yerel ağ / emülatör geliştirme modunda yerel adresler her zaman öncelikli:
  // 1. Expo Metro üzerinden otomatik algılanan bilgisayar IP'si
  if (expoHost && !candidates.includes(`http://${expoHost}:3000`)) {
    candidates.push(`http://${expoHost}:3000`);
  }

  // 2. Doğrudan fiziksel yerel IP
  if (LOCAL_SERVER_IP && !candidates.includes(`http://${LOCAL_SERVER_IP}:3000`)) {
    candidates.push(`http://${LOCAL_SERVER_IP}:3000`);
  }

  // 3. Android Emülatör (10.0.2.2)
  if (Platform.OS === 'android' && !candidates.includes('http://10.0.2.2:3000')) {
    candidates.push('http://10.0.2.2:3000');
  }

  // 4. iOS Simülatör (localhost)
  if (Platform.OS === 'ios' && !candidates.includes('http://localhost:3000')) {
    candidates.push('http://localhost:3000');
  }

  // 5. Son çare yedeği olarak tünel URL'i
  if (TUNNEL_URL && !candidates.includes(TUNNEL_URL)) {
    candidates.push(TUNNEL_URL);
  }

  return candidates;
}

let activeWorkingBaseUrl: string | null = null;

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  const preferredBase = activeWorkingBaseUrl || getBaseUrlCandidates()[0] || '';
  if (trimmed.startsWith('/uploads/')) {
    return preferredBase ? `${preferredBase}${trimmed}` : trimmed;
  }
  const localOriginMatch = trimmed.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i);
  if (localOriginMatch && preferredBase) {
    return `${preferredBase}${localOriginMatch[1]}`;
  }
  return trimmed;
}

export const API_BASE_URL =
  Platform.OS === 'web'
    ? 'http://localhost:3000'
    : (PRODUCTION_API_URL || (getExpoHost() ? `http://${getExpoHost()}:3000` : `http://${LOCAL_SERVER_IP}:3000`));

const TOKEN_KEY = 'memeini_auth_token';
const REFRESH_TOKEN_KEY = 'memeini_refresh_token';

let memoryToken: string | null = null;
let memoryRefreshToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

// ==================== TOKEN STORAGE ====================

export async function getStoredToken(): Promise<string | null> {
  if (memoryToken) return memoryToken;
  try {
    if (Platform.OS === 'web') {
      memoryToken = typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
    } else {
      memoryToken = await SecureStore.getItemAsync(TOKEN_KEY);
    }
  } catch {
    memoryToken = null;
  }
  return memoryToken;
}

export async function getStoredRefreshToken(): Promise<string | null> {
  if (memoryRefreshToken) return memoryRefreshToken;
  try {
    if (Platform.OS === 'web') {
      memoryRefreshToken =
        typeof localStorage !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null;
    } else {
      memoryRefreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    }
  } catch {
    memoryRefreshToken = null;
  }
  return memoryRefreshToken;
}

export async function saveTokens(accessToken: string, refreshToken?: string): Promise<void> {
  memoryToken = accessToken;
  if (refreshToken) memoryRefreshToken = refreshToken;
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(TOKEN_KEY, accessToken);
        if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      }
    } else {
      await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
      if (refreshToken) {
        await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
      }
    }
  } catch (err) {
    console.warn('Token kaydedilemedi:', err);
  }
}

export async function clearTokens(): Promise<void> {
  memoryToken = null;
  memoryRefreshToken = null;
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
      }
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    }
  } catch (err) {
    console.warn('Token silinemedi:', err);
  }
}

async function tryRefreshAccessToken(preferredBaseUrl?: string): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = await getStoredRefreshToken();
      if (!refreshToken) return null;

      const baseUrls = preferredBaseUrl
        ? [preferredBaseUrl, ...getBaseUrlCandidates().filter((u) => u !== preferredBaseUrl)]
        : getBaseUrlCandidates();

      for (const baseUrl of baseUrls) {
        const timeoutMs = baseUrl.startsWith('https://') ? 8000 : 4000;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetch(`${baseUrl}/api/auth/refresh`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'bypass-tunnel-reminder': 'true',
            },
            body: JSON.stringify({ refreshToken }),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);

          if (res.status === 401) {
            // Refresh token explicitly rejected by the live server
            break;
          }
          if (!res.ok) continue;

          const json = await res.json();
          const payload = json?.data ?? json;
          if (payload?.accessToken) {
            await saveTokens(payload.accessToken, payload.refreshToken);
            activeWorkingBaseUrl = baseUrl;
            return payload.accessToken as string;
          }
        } catch {
          clearTimeout(timeoutId);
          // Try next baseUrl
        }
      }
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ==================== HTTP CLIENT ====================

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

let onSessionInvalidated: ((reason: string) => void) | null = null;
let lastSessionInvalidatedAt = 0;

export function setUnauthorizedSessionHandler(
  handler: ((reason: string) => void) | null
): void {
  onSessionInvalidated = handler;
}

function notifySessionInvalidated(reason: string): void {
  if (!onSessionInvalidated) return;
  const now = Date.now();
  if (now - lastSessionInvalidatedAt < 3000) return;
  lastSessionInvalidatedAt = now;
  onSessionInvalidated(reason);
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {},
  isRetry = false
): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    'bypass-tunnel-reminder': 'true',
    ...(options.headers as Record<string, string>),
  };

  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const token = await getStoredToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const endpointPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const candidates = activeWorkingBaseUrl
    ? [activeWorkingBaseUrl, ...getBaseUrlCandidates().filter((u) => u !== activeWorkingBaseUrl)]
    : getBaseUrlCandidates();

  const isGetRequest = !options.method || options.method.toUpperCase() === 'GET';
  let response: Response | null = null;
  let lastNetworkError: any = null;
  let lastTriedUrl = '';

  for (let i = 0; i < candidates.length; i++) {
    const baseUrl = candidates[i];
    lastTriedUrl = `${baseUrl}${endpointPath}`;
    const isTunnel = baseUrl.startsWith('https://');
    const timeoutMs = isFormData ? 30000 : isTunnel ? 10000 : 8000;
    const maxAttempts = isGetRequest && baseUrl === activeWorkingBaseUrl ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetch(lastTriedUrl, {
          ...options,
          headers,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        // 502/503/504 gateway hataları tünelin kapalı olduğunu gösterir
        if (res.status >= 502 && res.status <= 504) {
          throw new Error(`Gateway Error ${res.status}`);
        }

        response = res;
        activeWorkingBaseUrl = baseUrl;
        break;
      } catch (err: any) {
        clearTimeout(timeoutId);
        lastNetworkError = err;
        if (attempt + 1 < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 300));
          continue;
        }
        if (baseUrl === activeWorkingBaseUrl) {
          activeWorkingBaseUrl = null;
        }
      }
    }

    if (response) break;
  }

  if (!response) {
    if (lastNetworkError?.name === 'AbortError') {
      throw new Error(`İstek zaman aşımına uğradı (${lastTriedUrl}). Lütfen internet ve sunucu bağlantınızı kontrol edin.`);
    }
    const detail = lastNetworkError?.message ? ` - ${lastNetworkError.message}` : '';
    throw new Error(`Sunucuya erişilemedi (${lastTriedUrl}${detail}). Aynı Wi-Fi'da olduğunuzdan ve backend'in açık olduğundan emin olun.`);
  }

  const isAuthPublicEndpoint = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/refresh',
    '/api/auth/forgot-password',
    '/api/auth/reset-password',
  ].includes(endpointPath);
  if (response.status === 401 && !isRetry && !isAuthPublicEndpoint) {
    const latestToken = await getStoredToken();
    if (latestToken && latestToken !== token) {
      return request<T>(endpoint, options, true);
    }
    const refreshedToken = await tryRefreshAccessToken(activeWorkingBaseUrl || candidates[0]);
    if (refreshedToken) {
      return request<T>(endpoint, options, true);
    }
  }

  const text = await response.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    if (!response.ok) {
      throw new Error(`Sunucu hatası (${response.status}): Lütfen tekrar deneyin.`);
    }
    return text as unknown as T;
  }

  if (!response.ok) {
    const errorMsg = Array.isArray(json?.message)
      ? json.message.join(', ')
      : json?.message || json?.error || 'Beklenmeyen bir hata oluştu';

    if (response.status === 401 && !isAuthPublicEndpoint && Boolean(token)) {
      await clearTokens();
      notifySessionInvalidated(errorMsg);
    }

    throw new Error(errorMsg);
  }

  if (json && typeof json === 'object' && 'data' in json) {
    return json.data as T;
  }

  return json as T;
}

function sendXhrFormData(url: string, formData: FormData, token: string | null): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.timeout = 180000;
    xhr.setRequestHeader('bypass-tunnel-reminder', 'true');
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    xhr.onload = () => {
      resolve({ status: xhr.status, text: xhr.responseText || '' });
    };
    xhr.onerror = () => {
      reject(new Error('Ağ bağlantısı hatası'));
    };
    xhr.ontimeout = () => {
      reject(new Error('Yükleme zaman aşımına uğradı'));
    };
    xhr.send(formData as any);
  });
}

async function uploadFormData<T>(endpoint: string, formData: FormData, isRetry = false): Promise<T> {
  const token = await getStoredToken();
  const endpointPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const candidates = activeWorkingBaseUrl
    ? [activeWorkingBaseUrl, ...getBaseUrlCandidates().filter((u) => u !== activeWorkingBaseUrl)]
    : getBaseUrlCandidates();

  let result: { status: number; text: string } | null = null;
  let lastErrorMsg = '';
  let lastTriedUrl = '';

  for (let i = 0; i < candidates.length; i++) {
    const baseUrl = candidates[i];
    lastTriedUrl = `${baseUrl}${endpointPath}`;
    try {
      const res = await sendXhrFormData(lastTriedUrl, formData, token);
      if (res.status >= 502 && res.status <= 504) {
        throw new Error(`Gateway Error ${res.status}`);
      }
      result = res;
      activeWorkingBaseUrl = baseUrl;
      break;
    } catch (err: any) {
      lastErrorMsg = err?.message || 'Bağlantı hatası';
      if (baseUrl === activeWorkingBaseUrl) {
        activeWorkingBaseUrl = null;
      }
    }
  }

  if (!result) {
    const detail = lastErrorMsg ? ` - ${lastErrorMsg}` : '';
    if (PRODUCTION_API_URL) {
      throw new Error(`Sunucuya erişilemedi (${lastTriedUrl}${detail}). İnternet bağlantınızı kontrol edip tekrar deneyin.`);
    }
    throw new Error(`Sunucuya erişilemedi (${lastTriedUrl}${detail}). Aynı Wi-Fi'da olduğunuzdan ve backend'in açık olduğundan emin olun.`);
  }

  if (result.status === 401 && !isRetry) {
    const latestToken = await getStoredToken();
    if (latestToken && latestToken !== token) {
      return uploadFormData<T>(endpoint, formData, true);
    }
    const refreshedToken = await tryRefreshAccessToken(activeWorkingBaseUrl || candidates[0]);
    if (refreshedToken) {
      return uploadFormData<T>(endpoint, formData, true);
    }
  }

  let json: any = null;
  try {
    json = JSON.parse(result.text);
  } catch {
    if (result.status < 200 || result.status >= 300) {
      throw new Error(`Sunucu hatası (${result.status}): Lütfen tekrar deneyin.`);
    }
    return result.text as unknown as T;
  }

  if (result.status < 200 || result.status >= 300) {
    const errorMsg = Array.isArray(json?.message)
      ? json.message.join(', ')
      : json?.message || json?.error || 'Beklenmeyen bir hata oluştu';
    throw new Error(errorMsg);
  }

  if (json && typeof json === 'object' && 'data' in json) {
    return json.data as T;
  }

  return json as T;
}

// ==================== AUTH API ====================

export interface AdminPermissions {
  manageUploads: boolean;
  manageDeletes: boolean;
  manageTags: boolean;
  manageReports: boolean;
}

export const DEFAULT_ADMIN_PERMISSIONS: AdminPermissions = {
  manageUploads: true,
  manageDeletes: true,
  manageTags: true,
  manageReports: true,
};

export interface AdminAccountSummary {
  id: string;
  email: string;
  username: string;
  fullName: string;
  avatarEmoji?: string;
  avatarBg?: string;
  role: string;
  adminPermissions: AdminPermissions;
  createdAt: string;
}

export interface UserBadgeTier {
  tier: number;
  tierName: 'Bronz' | 'Gümüş' | 'Altın' | 'Elmas';
  target: number;
  title: string;
  color: string;
  unlocked: boolean;
}

export interface UserBadgeProgress {
  key: 'uploads' | 'reports' | 'tags' | 'detective' | 'ratings' | 'saves';
  categoryTitle: string;
  description: string;
  emoji: string;
  currentCount: number;
  unlockedTier: number;
  currentTitle: string;
  currentTierName: string | null;
  badgeColor: string;
  nextTarget: number | null;
  tiers: UserBadgeTier[];
}

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  fullName: string;
  bio?: string;
  avatarEmoji?: string;
  avatarBg?: string;
  profileBgPattern?: string;
  profileBgThemeId?: string;
  role?: 'USER' | 'ADMIN' | 'CEO' | string;
  adminPermissions?: AdminPermissions | null;
  notificationsEnabled?: boolean;
  stats?: {
    uploadedCount: number;
    starredCount: number;
    savedCount: number;
  };
  badges?: UserBadgeProgress[];
}

export const isAdminOrCeo = (role?: string | null): boolean =>
  role === 'ADMIN' || role === 'CEO';

export const isCeoRole = (role?: string | null): boolean => role === 'CEO';

export const getEffectiveAdminPermissions = (
  user?: Pick<UserProfile, 'role' | 'adminPermissions'> | null,
): AdminPermissions => {
  if (!user) {
    return {
      manageUploads: false,
      manageDeletes: false,
      manageTags: false,
      manageReports: false,
    };
  }
  if (user.role === 'CEO') {
    return { ...DEFAULT_ADMIN_PERMISSIONS };
  }
  if (user.role !== 'ADMIN') {
    return {
      manageUploads: false,
      manageDeletes: false,
      manageTags: false,
      manageReports: false,
    };
  }
  const raw = user.adminPermissions;
  return {
    manageUploads: raw?.manageUploads ?? true,
    manageDeletes: raw?.manageDeletes ?? true,
    manageTags: raw?.manageTags ?? true,
    manageReports: raw?.manageReports ?? true,
  };
};

export interface AuthResponse {
  user: UserProfile;
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: string;
  };
}

export const authApi = {
  async login(identifier: string, password: string): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: identifier.trim(), password }),
    });

    if (res.tokens?.accessToken) {
      await saveTokens(res.tokens.accessToken, res.tokens.refreshToken);
    }
    return res;
  },

  async register(data: {
    email: string;
    username: string;
    password: string;
    fullName: string;
    avatarEmoji?: string;
    avatarBg?: string;
  }): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: data.email.trim(),
        username: data.username.toLowerCase().trim(),
        password: data.password,
        fullName: data.fullName.trim(),
        avatarEmoji: data.avatarEmoji || '🐹',
        avatarBg: data.avatarBg || '#FFE600',
      }),
    });

    if (res.tokens?.accessToken) {
      await saveTokens(res.tokens.accessToken, res.tokens.refreshToken);
    }
    return res;
  },

  async logout(): Promise<void> {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignored if network error on logout
    } finally {
      await clearTokens();
    }
  },

  async getMe(): Promise<UserProfile> {
    return request<UserProfile>('/api/users/me');
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return request<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  },

  async resetPassword(
    email: string,
    code: string,
    newPassword: string
  ): Promise<{ message: string }> {
    return request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        code: code.trim(),
        newPassword,
      }),
    });
  },
};

// ==================== MEMES & USER COLLECTIONS ====================

export const memesApi = {
  async getExplore(
    tags?: string,
    page: number = 1,
    limit: number = 20,
    sort?: 'trending' | 'latest' | 'top',
    seed?: string,
  ) {
    const params = new URLSearchParams();
    if (tags) params.append('tags', tags);
    if (sort) params.append('sort', sort);
    if (seed) params.append('seed', seed);
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    return request<any>(`/api/memes/explore?${params.toString()}`);
  },

  async getRandom() {
    return request<any>('/api/memes/random');
  },

  async getById(memeId: string): Promise<any> {
    return request<any>(`/api/memes/${memeId}`);
  },

  async getPopularTags(limit: number = 15): Promise<{ name: string; count: number }[]> {
    return request<{ name: string; count: number }[]>(
      `/api/memes/popular-tags?limit=${limit}`
    );
  },

  async search(query: string) {
    return request<any>(`/api/search?q=${encodeURIComponent(query)}`);
  },

  async rateMeme(memeId: string, score: number) {
    return request<any>(`/api/memes/${memeId}/rate`, {
      method: 'POST',
      body: JSON.stringify({ score }),
    });
  },

  async toggleSave(memeId: string) {
    return request<{ isSaved: boolean; message: string }>(`/api/collections/toggle/${memeId}`, {
      method: 'POST',
    });
  },

  async suggestTag(memeId: string, tagName: string) {
    return request<any>(`/api/memes/${memeId}/suggest-tag`, {
      method: 'POST',
      body: JSON.stringify({ tagName }),
    });
  },

  async deletePending(memeId: string) {
    return request<{ message: string; deletedDirectly: boolean }>(`/api/memes/${memeId}`, {
      method: 'DELETE',
    });
  },

  async deleteRequest(memeId: string, reason: string, note?: string) {
    return request<any>(`/api/memes/${memeId}/delete-request`, {
      method: 'POST',
      body: JSON.stringify({ reason, note }),
    });
  },

  async getUploadedMemes() {
    return request<any[]>('/api/users/me/uploaded');
  },

  async getStarredMemes() {
    return request<any[]>('/api/users/me/starred');
  },

  async getSavedMemes() {
    return request<any[]>('/api/users/me/saved');
  },

  async upload(
    data: FormData | { title: string; tags: string; mediaUrl?: string; mediaType?: string; aspectRatio?: number; detectiveSuggestionId?: string }
  ) {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      return uploadFormData<any>('/api/memes/upload', data);
    }
    return request<any>('/api/memes/upload', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// ==================== REPORTS API ====================

export const reportsApi = {
  async create(memeId: string, reason: string, description?: string) {
    return request<{ message: string; reportId: string }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify({ memeId, reason, description }),
    });
  },
};

// ==================== USERS API ====================

export interface PaginatedResponse<T = any> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface PublicUserProfileResponse {
  id: string;
  username: string;
  fullName: string;
  bio?: string;
  avatarEmoji?: string;
  avatarBg?: string;
  profileBgPattern?: string;
  profileBgThemeId?: string;
  role?: string;
  createdAt?: string;
  stats?: {
    uploadedCount: number;
    starredCount?: number;
    savedCount?: number;
  };
  badges?: UserBadgeProgress[];
  memes?: any[];
  starredMemes?: any[];
  savedMemes?: any[];
}

export const usersApi = {
  async getProfile(): Promise<UserProfile> {
    return request<UserProfile>('/api/users/me');
  },

  async updateProfile(data: {
    username?: string;
    fullName?: string;
    bio?: string;
    avatarEmoji?: string;
    avatarBg?: string;
    profileBgPattern?: string;
    profileBgThemeId?: string;
    notificationsEnabled?: boolean;
  }): Promise<UserProfile> {
    return request<UserProfile>('/api/users/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<{ message: string }> {
    return request<{ message: string }>('/api/users/me/password', {
      method: 'PUT',
      body: JSON.stringify({ oldPassword, newPassword }),
    });
  },

  async deleteAccount(password: string): Promise<{ message: string }> {
    const res = await request<{ message: string }>('/api/users/me', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
    await clearTokens();
    return res;
  },

  async getUploadedMemes(): Promise<any[]> {
    return request<any[]>('/api/users/me/uploaded');
  },

  async getUploadedMemesPage(page: number, limit = 24): Promise<PaginatedResponse<any>> {
    return request<PaginatedResponse<any>>(`/api/users/me/uploaded?page=${page}&limit=${limit}`);
  },

  async getStarredMemes(): Promise<any[]> {
    return request<any[]>('/api/users/me/starred');
  },

  async getStarredMemesPage(page: number, limit = 24): Promise<PaginatedResponse<any>> {
    return request<PaginatedResponse<any>>(`/api/users/me/starred?page=${page}&limit=${limit}`);
  },

  async getSavedMemes(): Promise<any[]> {
    return request<any[]>('/api/users/me/saved');
  },

  async getSavedMemesPage(page: number, limit = 24): Promise<PaginatedResponse<any>> {
    return request<PaginatedResponse<any>>(`/api/users/me/saved?page=${page}&limit=${limit}`);
  },

  async getNotifications(): Promise<
    {
      id: string;
      type: 'tag_approved' | 'meme_approved' | 'rating' | 'delete_request' | 'system';
      title: string;
      message: string;
      targetType?: string;
      targetId?: string;
      time: string;
      isRead: boolean;
    }[]
  > {
    return request('/api/users/me/notifications');
  },

  async setNotificationRead(id: string, isRead: boolean): Promise<{ id: string; isRead: boolean }> {
    return request(`/api/users/me/notifications/${id}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead }),
    });
  },

  async markAllNotificationsRead(): Promise<{ success: boolean }> {
    return request('/api/users/me/notifications/read-all', { method: 'POST' });
  },

  async deleteNotification(id: string): Promise<{ id: string }> {
    return request(`/api/users/me/notifications/${id}`, { method: 'DELETE' });
  },

  async clearNotifications(): Promise<{ success: boolean }> {
    return request('/api/users/me/notifications', { method: 'DELETE' });
  },

  async getPublicProfile(username: string): Promise<PublicUserProfileResponse> {
    const clean = username.replace(/^@+/, '').trim().toLowerCase();
    return request<PublicUserProfileResponse>(`/api/users/public/${encodeURIComponent(clean)}`);
  },

  async getPublicProfileMemes(
    username: string,
    tab: 'uploaded' | 'starred' | 'saved',
    page: number,
    limit = 24
  ): Promise<PaginatedResponse<any>> {
    const clean = username.replace(/^@+/, '').trim().toLowerCase();
    return request<PaginatedResponse<any>>(
      `/api/users/public/${encodeURIComponent(clean)}/memes?tab=${tab}&page=${page}&limit=${limit}`
    );
  },

  async getBlockedUsers(): Promise<
    {
      id: string;
      username: string;
      fullName: string;
      avatarEmoji: string;
      avatarBg: string;
      blockedAt: string;
    }[]
  > {
    return request('/api/users/me/blocked');
  },

  async blockUser(username: string): Promise<{ blocked: boolean; username: string }> {
    const clean = username.replace(/^@+/, '').trim().toLowerCase();
    return request<{ blocked: boolean; username: string }>(
      `/api/users/block/${encodeURIComponent(clean)}`,
      { method: 'POST' },
    );
  },

  async unblockUser(username: string): Promise<{ blocked: boolean; username: string }> {
    const clean = username.replace(/^@+/, '').trim().toLowerCase();
    return request<{ blocked: boolean; username: string }>(
      `/api/users/block/${encodeURIComponent(clean)}`,
      { method: 'DELETE' },
    );
  },

  async registerPushToken(token: string): Promise<{ registered: boolean }> {
    return request<{ registered: boolean }>('/api/users/me/push-token', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  async unregisterPushToken(): Promise<{ registered: boolean }> {
    return request<{ registered: boolean }>('/api/users/me/push-token', {
      method: 'DELETE',
    });
  },
};

// ==================== ADMIN API ====================

export interface AdminMemeLockInfo {
  adminId: string;
  username: string;
  action: string;
  expiresAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalActiveMemes: number;
  pendingQueues: {
    uploadRequests?: number;
    deleteRequests: number;
    suggestedTags: number;
    reports: number;
  };
}

export interface AdminPendingMeme {
  id: string;
  title: string;
  uploaderName: string;
  tags: string[];
  imageUrl: string;
  thumbnailUrl?: string | null;
  mediaType?: 'IMAGE' | 'VIDEO' | 'image' | 'video';
  mediaItems?: { url: string; thumbnailUrl?: string | null; mediaType: 'image' | 'video' }[];
  aspectRatio?: number;
  submittedAt: string;
  source?: 'direct_upload' | 'community_detective';
  cropPreset?: '1:1' | '4:5' | '16:9' | '9:16' | 'original';
  requestId?: string;
  suggestionId?: string;
  lockedBy?: AdminMemeLockInfo | null;
}

export interface AdminDeleteRequest {
  id: string;
  memeId: string;
  userId: string;
  reason: string;
  note?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
  meme: {
    id: string;
    title: string;
    mediaUrl: string;
    thumbnailUrl?: string | null;
    mediaType?: string;
    aspectRatio?: number;
    status: string;
    rating?: number;
    ratingCount?: number;
  };
  user: {
    id: string;
    username: string;
    fullName: string;
  };
  lockedBy?: AdminMemeLockInfo | null;
}

export interface AdminSuggestedTag {
  id: string;
  memeId: string;
  userId: string;
  tagName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
  meme: {
    id: string;
    title: string;
    mediaUrl: string;
    thumbnailUrl?: string | null;
    mediaType?: string;
  };
  user: {
    id: string;
    username: string;
    fullName: string;
  };
  lockedBy?: AdminMemeLockInfo | null;
}

export interface AdminReport {
  id: string;
  memeId: string;
  reporterId: string;
  reason: string;
  description?: string;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
  updatedAt: string;
  meme: {
    id: string;
    title: string;
    mediaUrl: string;
    thumbnailUrl?: string | null;
    mediaType?: string;
    status?: string;
    tags?: string[];
  };
  reporter: {
    id: string;
    username: string;
    fullName: string;
  };
  lockedBy?: AdminMemeLockInfo | null;
}

export interface AdminHistory {
  deletedMemes: AdminDeleteRequest[];
  addedTags: AdminSuggestedTag[];
  reportsHistory: AdminReport[];
  approvedMemes: {
    id: string;
    title: string;
    mediaUrl: string;
    thumbnailUrl?: string | null;
    uploader: {
      id: string;
      username: string;
      fullName: string;
    };
    approvedAt: string;
    tags: string[];
  }[];
}

export interface CeoAnalyticsResponse {
  rangeDays: 7 | 30 | 90;
  generatedAt: string;
  overview: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    activeSessionUsers: number;
    newUsersToday: number;
    newUsers7d: number;
    newUsersRange: number;
    notificationsEnabledCount: number;
    notificationsEnabledPct: number;
    totalActiveMemes: number;
    pendingMemes: number;
    totalRatings: number;
    totalSaves: number;
    totalInteractions: number;
    avgRatingScore: number;
    totalDetectiveRequests: number;
    totalDetectiveSuggestions: number;
    totalTagSuggestions: number;
    totalReports: number;
    totalBlocks: number;
  };
  habits: {
    peakHourLabel: string;
    peakDayLabel: string;
    hourlyBuckets: { label: string; count: number }[];
    weekdayBuckets: { label: string; fullLabel: string; count: number }[];
    dailyTrend: { date: string; label: string; newUsers: number; actions: number }[];
    mediaBreakdown: { image: number; video: number; carousel: number };
    ratingDistribution: { score: number; count: number }[];
    perUserAverages: {
      uploadsPerUser: number;
      ratingsPerUser: number;
      savesPerUser: number;
    };
  };
  topTags: { name: string; count: number }[];
  topUsers: {
    id: string;
    username: string;
    fullName: string;
    avatarEmoji?: string;
    avatarBg?: string;
    role: string;
    uploaded: number;
    ratings: number;
    saves: number;
    detective: number;
    activityScore: number;
  }[];
}

export const adminApi = {
  async getStats(): Promise<AdminStats> {
    return request<AdminStats>('/api/admin/stats');
  },

  async getCeoAnalytics(days: 7 | 30 | 90 = 30): Promise<CeoAnalyticsResponse> {
    return request<CeoAnalyticsResponse>(`/api/admin/ceo-analytics?days=${days}`);
  },

  async getPendingMemes(): Promise<AdminPendingMeme[]> {
    return request<AdminPendingMeme[]>('/api/admin/pending-memes');
  },

  async approvePendingMeme(
    id: string,
    data?: { title?: string; tags?: string[]; aspectRatio?: number },
  ): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/pending-memes/${id}/approve`, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  },

  async rejectPendingMeme(id: string, reason?: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/pending-memes/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  async getDeleteRequests(status: string = 'PENDING'): Promise<AdminDeleteRequest[]> {
    return request<AdminDeleteRequest[]>(`/api/admin/delete-requests?status=${status}`);
  },

  async approveDeleteRequest(id: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/delete-requests/${id}/approve`, {
      method: 'POST',
    });
  },

  async rejectDeleteRequest(id: string, note?: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/delete-requests/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  },

  async getSuggestedTags(status: string = 'PENDING'): Promise<AdminSuggestedTag[]> {
    return request<AdminSuggestedTag[]>(`/api/admin/suggested-tags?status=${status}`);
  },

  async approveSuggestedTag(id: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/suggested-tags/${id}/approve`, {
      method: 'POST',
    });
  },

  async rejectSuggestedTag(id: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/suggested-tags/${id}/reject`, {
      method: 'POST',
    });
  },

  async getReports(status?: string): Promise<AdminReport[]> {
    const query = status ? `?status=${status}` : '';
    return request<AdminReport[]>(`/api/admin/reports${query}`);
  },

  async updateReportStatus(
    id: string,
    status: 'RESOLVED' | 'DISMISSED',
    dismissReason?: string,
  ): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/reports/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, dismissReason }),
    });
  },

  async removeReportedMeme(id: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/reports/${id}/remove-meme`, {
      method: 'POST',
    });
  },

  async banReportedUser(id: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/reports/${id}/ban-user`, {
      method: 'POST',
    });
  },

  async acquireMemeLock(
    memeId: string,
    action: string = 'moderasyon',
  ): Promise<AdminMemeLockInfo> {
    return request<AdminMemeLockInfo>(`/api/admin/memes/${memeId}/lock`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
  },

  async releaseMemeLock(memeId: string): Promise<{ released: boolean }> {
    return request<{ released: boolean }>(`/api/admin/memes/${memeId}/lock`, {
      method: 'DELETE',
    });
  },

  async updateMeme(
    id: string,
    data: { title?: string; tags?: string[] },
  ): Promise<{ id: string; title: string }> {
    return request<{ id: string; title: string }>(`/api/admin/memes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async deleteMeme(
    id: string,
    reason: string,
    note?: string,
  ): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/admin/memes/${id}/delete`, {
      method: 'POST',
      body: JSON.stringify({ reason, ...(note ? { note } : {}) }),
    });
  },

  async getAdminAccounts(): Promise<AdminAccountSummary[]> {
    return request<AdminAccountSummary[]>('/api/admin/admins');
  },

  async createAdminAccount(data: {
    email: string;
    username: string;
    password: string;
    fullName: string;
    avatarEmoji?: string;
    avatarBg?: string;
  }): Promise<AdminAccountSummary> {
    return request<AdminAccountSummary>('/api/admin/admins', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateAdminPermissions(
    adminId: string,
    permissions: Partial<AdminPermissions>,
  ): Promise<AdminAccountSummary> {
    return request<AdminAccountSummary>(`/api/admin/admins/${adminId}/permissions`, {
      method: 'PATCH',
      body: JSON.stringify(permissions),
    });
  },

  async getHistory(): Promise<AdminHistory> {
    return request<AdminHistory>('/api/admin/history');
  },
};

// ==================== DETECTIVE API ====================

export const detectiveApi = {
  async uploadSuggestionImage(
    fileUri: string,
    options?: {
      mediaType?: 'image' | 'video';
      fileName?: string | null;
      mimeType?: string | null;
    },
  ): Promise<{ url: string; thumbnailUrl?: string | null }> {
    const isVideo =
      options?.mediaType === 'video' ||
      Boolean(options?.mimeType?.startsWith('video/')) ||
      /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(fileUri.trim());
    const fileName =
      options?.fileName || (isVideo ? 'suggestion.mp4' : 'suggestion.jpg');
    const mimeType =
      options?.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg');

    const formData = new FormData();
    if (Platform.OS === 'web') {
      const blobRes = await fetch(fileUri);
      const blob = await blobRes.blob();
      formData.append('file', blob, fileName);
    } else {
      formData.append('file', {
        uri: fileUri,
        name: fileName,
        type: mimeType,
      } as any);
    }
    return uploadFormData<{ url: string; thumbnailUrl?: string | null }>(
      '/api/detective/upload',
      formData,
    );
  },

  async getRequests(): Promise<any[]> {
    return request<any[]>('/api/detective/requests');
  },

  async createRequest(data: {
    title: string;
    description: string;
  }): Promise<any> {
    return request<any>('/api/detective/requests', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async addSuggestion(
    requestId: string,
    data: { memeUrl: string; memeTitle?: string; comment?: string },
  ): Promise<any> {
    return request<any>(`/api/detective/requests/${requestId}/suggestions`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async markAsCorrect(requestId: string, suggestionId: string): Promise<any> {
    return request<any>(
      `/api/detective/requests/${requestId}/suggestions/${suggestionId}/mark-correct`,
      { method: 'POST' },
    );
  },

  async unmarkCorrect(requestId: string): Promise<any> {
    return request<any>(`/api/detective/requests/${requestId}/unmark-correct`, {
      method: 'POST',
    });
  },

  async toggleUpvote(
    requestId: string,
    suggestionId: string,
  ): Promise<{ upvotes: number; hasUpvoted: boolean }> {
    return request<{ upvotes: number; hasUpvoted: boolean }>(
      `/api/detective/requests/${requestId}/suggestions/${suggestionId}/upvote`,
      { method: 'POST' },
    );
  },

  async markAddedToSystem(requestId: string): Promise<any> {
    return request<any>(`/api/detective/requests/${requestId}/mark-added`, {
      method: 'POST',
    });
  },

  async deleteRequest(requestId: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/api/detective/requests/${requestId}`, {
      method: 'DELETE',
    });
  },
};

