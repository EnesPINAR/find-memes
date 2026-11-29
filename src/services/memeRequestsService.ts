import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { MemeRequestItem, MemeSuggestion } from '../types/memeRequest';

const STORAGE_KEY = 'memeini_lost_meme_requests_v1';

const INITIAL_REQUESTS: MemeRequestItem[] = [
  {
    id: 'req-1',
    userId: 'user-ahmet',
    userName: 'Ahmet Y.',
    userAvatar: '🐱',
    title: 'Masada sebze tabağı önünde oturan kediye bağıran kadın',
    description:
      'Sol tarafta ağlayarak parmağını sallayan sarışın bir kadın var, arkadaşı onu sakinleştirmeye çalışıyor. Sağ tarafta ise akşam yemeği masasında tabağın önünde oturan şaşkın beyaz bir kedi var. Kedi "ben ne alaka" der gibi bakıyor.',
    tags: ['kedi', 'bağıran kadın', 'masadaki kedi', 'smudge', 'tartışma'],
    createdAt: '10 dk önce',
    status: 'SOLVED',
    correctSuggestionId: 'sug-1-2',
    suggestions: [
      {
        id: 'sug-1-2',
        requestId: 'req-1',
        userId: 'user-enes',
        userName: 'enes',
        userAvatar: '🐹',
        userBadge: 'Meme Ustası',
        memeUrl:
          'https://images.unsplash.com/photo-1548767797-d8c844163c4c?w=600&h=860&auto=format&fit=crop&q=80',
        memeTitle: 'Woman Yelling at a Cat (Smudge the Cat)',
        comment:
          'Aynen aradığın meme bu! Masadaki kedinin adı Smudge the Cat, sol taraftaki de Real Housewives dizisinden Taylor Armstrong sahnesi.',
        createdAt: '5 dk önce',
        upvotes: 42,
        hasUpvoted: true,
        isCorrect: true,
      },
      {
        id: 'sug-1-1',
        requestId: 'req-1',
        userId: 'user-zeynep',
        userName: 'Zeynep K.',
        userAvatar: '🦊',
        memeUrl:
          'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&h=600&auto=format&fit=crop&q=80',
        memeTitle: 'Şaşıran Kedi ve Matematik',
        comment: 'Bunu mu arıyordun acaba? Bu da masada şaşıran kediydi.',
        createdAt: '8 dk önce',
        upvotes: 4,
        isCorrect: false,
      },
      {
        id: 'sug-1-3',
        requestId: 'req-1',
        userId: 'user-can',
        userName: 'Can D.',
        userAvatar: '😎',
        memeUrl:
          'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&h=780&auto=format&fit=crop&q=80',
        memeTitle: 'Uykulu Kedi',
        comment: 'Belki uykulu olan versiyonuydu?',
        createdAt: '2 dk önce',
        upvotes: 2,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'req-2',
    userId: 'user-mehmet',
    userName: 'Mehmet B.',
    userAvatar: '🤖',
    title: 'İki kırmızı buton arasında terleyen uzaylı / süper kahraman adam',
    description:
      'Kırmızı kıyafetli bir çizgi karakter elinde beyaz mendille alnındaki terleri siliyor. Önünde iki büyük kırmızı düğme var ve hangisine basacağına karar veremiyor, aşırı stresli ve panik görünüyor.',
    tags: ['terleme', 'iki buton', 'kararsızlık', 'seçim', 'stres', 'düğme'],
    createdAt: '45 dk önce',
    status: 'OPEN',
    suggestions: [
      {
        id: 'sug-2-1',
        requestId: 'req-2',
        userId: 'user-selin',
        userName: 'Selin Y.',
        userAvatar: '🍕',
        memeUrl:
          'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600&h=480&auto=format&fit=crop&q=80',
        memeTitle: 'Daily Struggle / Two Buttons',
        comment:
          'Daily Struggle memei bu kanka! Butonlara genelde iki zor seçenek yazılır (Örn: Erken uyu vs 1 bölüm daha dizi izle).',
        createdAt: '25 dk önce',
        upvotes: 11,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'req-3',
    userId: 'user-fatma',
    userName: 'Fatma S.',
    userAvatar: '🐸',
    title: 'Gözlüklü köpek bilgisayar başında kod yazıyor',
    description:
      'Numaralı kalın gözlük takmış akıllı bir köpek ofis koltuğunda oturuyor, patileri klavyede ve monitöre çok ciddi bakıyor. "I have no idea what I am doing" yazıyordu altında.',
    tags: ['köpek', 'gözlük', 'yazılımcı', 'ofis', 'doge', 'kod'],
    createdAt: '2 saat önce',
    status: 'OPEN',
    suggestions: [
      {
        id: 'sug-3-1',
        requestId: 'req-3',
        userId: 'user-burak',
        userName: 'Burak T.',
        userAvatar: '🚀',
        memeUrl:
          'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=600&h=920&auto=format&fit=crop&q=80',
        memeTitle: 'Doge: Çok Havlı, Çok Zengin',
        comment: 'Bu Doge varyasyonu olabilir mi?',
        createdAt: '1 saat önce',
        upvotes: 5,
        isCorrect: false,
      },
    ],
  },
  {
    id: 'req-4',
    userId: 'user-eren',
    userName: 'Eren G.',
    userAvatar: '😎',
    title: 'Sevgilisiyle el ele yürürken yoldan geçen diğer kıza bakan çocuk',
    description:
      'Mavi ekose gömlekli bir çocuk kız arkadaşının elini tutarak yolda yürüyor ama arkasını dönmüş kırmızı elbiseli başka bir kıza hayran hayran bakıyor. Kız arkadaşı da çocuğa şok olmuş ve sinirli bir şekilde bakıyor.',
    tags: ['distracted boyfriend', 'aldatma', 'dikkat dağınıklığı', 'kızgın sevgili', 'bakış'],
    createdAt: '1 gün önce',
    status: 'SOLVED',
    correctSuggestionId: 'sug-4-1',
    suggestions: [
      {
        id: 'sug-4-1',
        requestId: 'req-4',
        userId: 'user-elif',
        userName: 'Elif M.',
        userAvatar: '🐱',
        userBadge: 'Meme Dedektifi',
        memeUrl:
          'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600&h=480&auto=format&fit=crop&q=80',
        memeTitle: 'Distracted Boyfriend (Stock Fotoğraf)',
        comment:
          'Dünyanın en popüler stock fotoğrafı: Distracted Boyfriend! Fotoğrafçı Antonio Guillem tarafından çekilmişti.',
        createdAt: '22 saat önce',
        upvotes: 68,
        hasUpvoted: true,
        isCorrect: true,
      },
      {
        id: 'sug-4-2',
        requestId: 'req-4',
        userId: 'user-kemal',
        userName: 'Kemal A.',
        userAvatar: '🤖',
        memeUrl:
          'https://images.unsplash.com/photo-1548767797-d8c844163c4c?w=600&h=860&auto=format&fit=crop&q=80',
        memeTitle: 'Alternatif Çift Memei',
        comment: 'Başka bir versiyon da vardı sanki.',
        createdAt: '20 saat önce',
        upvotes: 3,
        isCorrect: false,
      },
    ],
  },
];

let memoryRequests: MemeRequestItem[] | null = null;

async function saveToStorage(items: MemeRequestItem[]): Promise<void> {
  memoryRequests = items;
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
    console.warn('Failed to save meme requests to storage:', err);
  }
}

export const memeRequestsService = {
  async getRequests(): Promise<MemeRequestItem[]> {
    if (memoryRequests) return memoryRequests;
    try {
      let raw: string | null = null;
      if (Platform.OS === 'web') {
        raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      } else {
        raw = await SecureStore.getItemAsync(STORAGE_KEY);
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          memoryRequests = parsed;
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Failed to load meme requests from storage:', err);
    }

    memoryRequests = [...INITIAL_REQUESTS];
    await saveToStorage(memoryRequests);
    return memoryRequests;
  },

  async createRequest(data: {
    title: string;
    description: string;
    tags: string[];
    userId: string;
    userName: string;
    userAvatar: string;
  }): Promise<MemeRequestItem> {
    const all = await this.getRequests();
    const newRequest: MemeRequestItem = {
      id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: data.userId || 'guest-user',
      userName: data.userName || 'İsimsiz Dedektif',
      userAvatar: data.userAvatar || '🕵️‍♂️',
      title: data.title.trim(),
      description: data.description.trim(),
      tags: data.tags.filter((t) => t.trim().length > 0),
      createdAt: 'Az önce',
      status: 'OPEN',
      suggestions: [],
    };

    const updated = [newRequest, ...all];
    await saveToStorage(updated);
    return newRequest;
  },

  async addSuggestion(
    requestId: string,
    data: {
      userId: string;
      userName: string;
      userAvatar: string;
      memeUrl: string;
      memeTitle?: string;
      comment?: string;
    }
  ): Promise<MemeSuggestion> {
    const all = await this.getRequests();
    const target = all.find((r) => r.id === requestId);
    if (!target) throw new Error('İstek bulunamadı.');

    const newSug: MemeSuggestion = {
      id: `sug-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      requestId,
      userId: data.userId || 'guest-user',
      userName: data.userName || 'Yardımsever Üye',
      userAvatar: data.userAvatar || '💡',
      userBadge: 'Meme Arayıcısı',
      memeUrl: data.memeUrl.trim(),
      memeTitle: data.memeTitle?.trim() || 'Önerilen Meme',
      comment: data.comment?.trim() || '',
      createdAt: 'Az önce',
      upvotes: 1,
      hasUpvoted: true,
      isCorrect: false,
    };

    target.suggestions.unshift(newSug);
    await saveToStorage(all);
    return newSug;
  },

  async markAsCorrect(requestId: string, suggestionId: string): Promise<MemeRequestItem> {
    const all = await this.getRequests();
    const target = all.find((r) => r.id === requestId);
    if (!target) throw new Error('İstek bulunamadı.');

    target.status = 'SOLVED';
    target.correctSuggestionId = suggestionId;
    target.suggestions = target.suggestions.map((s) => ({
      ...s,
      isCorrect: s.id === suggestionId,
    }));

    await saveToStorage(all);
    return target;
  },

  async unmarkCorrect(requestId: string): Promise<MemeRequestItem> {
    const all = await this.getRequests();
    const target = all.find((r) => r.id === requestId);
    if (!target) throw new Error('İstek bulunamadı.');

    target.status = 'OPEN';
    target.correctSuggestionId = undefined;
    target.addedToSystem = false;
    target.suggestions = target.suggestions.map((s) => ({
      ...s,
      isCorrect: false,
    }));

    await saveToStorage(all);
    return target;
  },

  async markAddedToSystem(requestId: string): Promise<void> {
    const all = await this.getRequests();
    const target = all.find((r) => r.id === requestId);
    if (target) {
      target.addedToSystem = true;
      await saveToStorage(all);
    }
  },

  async getApprovedDetectiveMemes(): Promise<
    { request: MemeRequestItem; suggestion: MemeSuggestion }[]
  > {
    const all = await this.getRequests();
    const results: { request: MemeRequestItem; suggestion: MemeSuggestion }[] = [];
    for (const req of all) {
      if (req.status === 'SOLVED' && req.correctSuggestionId && !req.addedToSystem) {
        const sug = req.suggestions.find((s) => s.id === req.correctSuggestionId);
        if (sug && sug.memeUrl) {
          results.push({ request: req, suggestion: sug });
        }
      }
    }
    return results;
  },

  async toggleUpvote(requestId: string, suggestionId: string): Promise<void> {
    const all = await this.getRequests();
    const target = all.find((r) => r.id === requestId);
    if (!target) return;

    const sug = target.suggestions.find((s) => s.id === suggestionId);
    if (!sug) return;

    if (sug.hasUpvoted) {
      sug.upvotes = Math.max(0, sug.upvotes - 1);
      sug.hasUpvoted = false;
    } else {
      sug.upvotes += 1;
      sug.hasUpvoted = true;
    }

    await saveToStorage(all);
  },
};
