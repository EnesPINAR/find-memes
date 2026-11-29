export interface MemeSuggestion {
  id: string;
  requestId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  userBadge?: string;
  memeUrl: string;
  memeTitle?: string;
  comment?: string;
  createdAt: string;
  upvotes: number;
  hasUpvoted?: boolean;
  isCorrect: boolean;
}

export interface MemeRequestItem {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  title: string;
  description: string;
  tags: string[];
  createdAt: string;
  status: 'OPEN' | 'SOLVED';
  correctSuggestionId?: string;
  suggestions: MemeSuggestion[];
  addedToSystem?: boolean;
}
