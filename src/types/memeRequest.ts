export type DetectiveAddedStatus = 'NONE' | 'PENDING' | 'APPROVED';

export interface MemeSuggestion {
  id: string;
  requestId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  userAvatarBg?: string;
  userBadge?: string;
  memeUrl: string;
  memeTitle?: string;
  comment?: string;
  createdAt: string;
  upvotes: number;
  hasUpvoted?: boolean;
  isCorrect: boolean;
  addedToSystem?: boolean;
  addedMemeStatus?: DetectiveAddedStatus;
  addedMemeId?: string;
}

export interface MemeRequestItem {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  userAvatarBg?: string;
  title: string;
  description: string;
  createdAt: string;
  status: 'OPEN' | 'SOLVED';
  correctSuggestionId?: string;
  suggestions: MemeSuggestion[];
  addedToSystem?: boolean;
  addedMemeStatus?: DetectiveAddedStatus;
  addedMemeId?: string;
}
