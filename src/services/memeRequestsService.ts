import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { detectiveApi, resolveMediaUrl } from './api';
import { MemeRequestItem, MemeSuggestion } from '../types/memeRequest';

function isLocalMediaUri(uri: string): boolean {
  return /^(file|content|ph|assets-library|blob|data):/i.test(uri.trim());
}

function isVideoMedia(
  uri: string,
  mediaType?: 'image' | 'video',
  mimeType?: string | null,
): boolean {
  return (
    mediaType === 'video' ||
    Boolean(mimeType?.startsWith('video/')) ||
    /\.(mp4|mov|webm|mkv|avi|m4v)(\?.*)?$/i.test(uri.trim())
  );
}

async function prepareAndUploadSuggestionMedia(
  rawUri: string,
  mediaMeta?: {
    mediaType?: 'image' | 'video';
    fileName?: string | null;
    mimeType?: string | null;
  },
): Promise<string> {
  const trimmed = rawUri.trim();
  if (!isLocalMediaUri(trimmed)) {
    return trimmed;
  }

  const isVideo = isVideoMedia(trimmed, mediaMeta?.mediaType, mediaMeta?.mimeType);
  let uploadUri = trimmed;
  if (!isVideo) {
    try {
      const context = ImageManipulator.manipulate(trimmed);
      context.resize({ width: 1080 });
      const rendered = await context.renderAsync();
      const saved = await rendered.saveAsync({
        compress: 0.8,
        format: SaveFormat.JPEG,
      });
      if (saved?.uri) {
        uploadUri = saved.uri;
      }
    } catch (err) {
      console.warn('Detective image compress skipped:', err);
    }
  }

  const uploaded = await detectiveApi.uploadSuggestionImage(uploadUri, {
    mediaType: isVideo ? 'video' : 'image',
    fileName: mediaMeta?.fileName,
    mimeType: mediaMeta?.mimeType,
  });
  return uploaded.url;
}

function formatSuggestionUrls(sug: MemeSuggestion): MemeSuggestion {
  return {
    ...sug,
    memeUrl: resolveMediaUrl(sug.memeUrl),
  };
}

function formatRequestUrls(req: MemeRequestItem): MemeRequestItem {
  return {
    ...req,
    suggestions: Array.isArray(req.suggestions)
      ? req.suggestions.map(formatSuggestionUrls)
      : [],
  };
}

export const memeRequestsService = {
  async getRequests(): Promise<MemeRequestItem[]> {
    const data = await detectiveApi.getRequests();
    return Array.isArray(data) ? data.map(formatRequestUrls) : [];
  },

  async createRequest(data: {
    title: string;
    description: string;
    userId: string;
    userName: string;
    userAvatar: string;
  }): Promise<MemeRequestItem> {
    const created = await detectiveApi.createRequest({
      title: data.title,
      description: data.description,
    });
    return formatRequestUrls(created);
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
      mediaType?: 'image' | 'video';
      fileName?: string | null;
      mimeType?: string | null;
    },
  ): Promise<MemeSuggestion> {
    const remoteOrExistingUrl = await prepareAndUploadSuggestionMedia(data.memeUrl, {
      mediaType: data.mediaType,
      fileName: data.fileName,
      mimeType: data.mimeType,
    });
    const created = await detectiveApi.addSuggestion(requestId, {
      memeUrl: remoteOrExistingUrl,
      memeTitle: data.memeTitle,
      comment: data.comment,
    });
    return formatSuggestionUrls(created);
  },

  async markAsCorrect(requestId: string, suggestionId: string): Promise<MemeRequestItem> {
    const updated = await detectiveApi.markAsCorrect(requestId, suggestionId);
    return formatRequestUrls(updated);
  },

  async unmarkCorrect(requestId: string): Promise<MemeRequestItem> {
    const updated = await detectiveApi.unmarkCorrect(requestId);
    return formatRequestUrls(updated);
  },

  async toggleUpvote(requestId: string, suggestionId: string): Promise<void> {
    await detectiveApi.toggleUpvote(requestId, suggestionId);
  },

  async markAddedToSystem(requestId: string): Promise<MemeRequestItem> {
    const updated = await detectiveApi.markAddedToSystem(requestId);
    return formatRequestUrls(updated);
  },

  async deleteRequest(requestId: string): Promise<void> {
    await detectiveApi.deleteRequest(requestId);
  },
};
