export interface MemeMediaSlide {
  url: string;
  thumbnailUrl?: string | null;
  mediaType: 'image' | 'video';
}

export interface MemeItem {
  id: string;
  title: string;
  imageUrl: string;
  thumbnailUrl?: string | null;
  mediaType?: 'image' | 'video';
  mediaItems?: MemeMediaSlide[];
  aspectRatio?: number; // width / height (e.g. 0.68 for tall pin, 1.0 for square, 1.3 for wide)
  tags: string[];
  uploaderNickname: string;
  uploaderAvatar?: string;
  rating: number; // 1 to 5
  ratingCount: number;
  description?: string;
  status?: 'PENDING' | 'ACTIVE' | 'PENDING_DELETE' | 'DELETED';
}

export interface SearchResultData {
  query: string;
  bestMatch: MemeItem;
  alternatives: MemeItem[];
  noExactMatch?: boolean;
}
