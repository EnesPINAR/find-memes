import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { AdminPendingMeme } from './api';

const STORAGE_KEY = 'memeini_pending_uploads_v1';

const INITIAL_PENDING_UPLOADS: AdminPendingMeme[] = [
  {
    id: 'req-1',
    title: 'Pazartesi Kahvesi Olmadan Asla',
    uploaderName: 'enes',
    tags: ['kahve', 'pazartesi', 'ofis', 'komik'],
    imageUrl:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&h=600&auto=format&fit=crop&q=80',
    submittedAt: 'Bugün, 22:45',
    source: 'direct_upload',
  },
  {
    id: 'req-2',
    title: 'Prod Ortamında Hotfix Atınca Ben',
    uploaderName: 'dev_mehmet',
    tags: ['yazılımcı', 'hotfix', 'prod', 'stres'],
    imageUrl:
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600&h=480&auto=format&fit=crop&q=80',
    submittedAt: 'Bugün, 21:10',
    source: 'direct_upload',
  },
];

let memoryUploads: AdminPendingMeme[] | null = null;

async function saveToStorage(items: AdminPendingMeme[]): Promise<void> {
  memoryUploads = items;
  try {
    const raw = JSON.stringify(items);
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, raw);
      }
    } else {
      await SecureStore.setItemAsync(STORAGE_KEY, raw);
    }
  } catch (err) {
    console.warn('Failed to save pending uploads to storage:', err);
  }
}

export const pendingUploadsService = {
  async getPendingUploads(): Promise<AdminPendingMeme[]> {
    if (memoryUploads) return memoryUploads;
    try {
      let raw: string | null = null;
      if (Platform.OS === 'web') {
        raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      } else {
        raw = await SecureStore.getItemAsync(STORAGE_KEY);
      }

      if (raw) {
        memoryUploads = JSON.parse(raw);
        return memoryUploads || [];
      }
    } catch (err) {
      console.warn('Failed to load pending uploads from storage:', err);
    }

    memoryUploads = [...INITIAL_PENDING_UPLOADS];
    await saveToStorage(memoryUploads);
    return memoryUploads;
  },

  async addPendingUpload(item: AdminPendingMeme): Promise<void> {
    const all = await this.getPendingUploads();
    // Prepend new upload so it appears at top of admin approval screen
    const updated = [item, ...all.filter((x) => x.id !== item.id)];
    await saveToStorage(updated);
  },

  async removePendingUpload(id: string): Promise<void> {
    const all = await this.getPendingUploads();
    const updated = all.filter((x) => x.id !== id);
    await saveToStorage(updated);
  },

  async updatePendingUpload(id: string, updates: Partial<AdminPendingMeme>): Promise<void> {
    const all = await this.getPendingUploads();
    const updated = all.map((x) => (x.id === id ? { ...x, ...updates } : x));
    await saveToStorage(updated);
  },
};
