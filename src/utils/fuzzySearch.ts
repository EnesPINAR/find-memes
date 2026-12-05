export interface SearchableMemeFields {
  title?: string | null;
  tags?: string[] | null;
  uploaderUsername?: string | null;
  uploaderFullName?: string | null;
}

export function normalizeSearchText(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[üÜ]/g, 'u')
    .replace(/[şŞ]/g, 's')
    .replace(/[öÖ]/g, 'o')
    .replace(/[çÇ]/g, 'c')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function tokenizeSearchText(text?: string | null): string[] {
  const normalized = normalizeSearchText(text);
  if (!normalized) return [];
  return normalized
    .split(/[\s,#\-_./\\|()[\]{}!?:;"']+/)
    .filter(Boolean);
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n];
}

function getCommonPrefixLength(a: string, b: string): number {
  const limit = Math.min(a.length, b.length);
  let i = 0;
  while (i < limit && a.charCodeAt(i) === b.charCodeAt(i)) {
    i++;
  }
  return i;
}

export function scoreTokenSimilarity(
  queryToken: string,
  candidateToken: string
): number {
  if (!queryToken || !candidateToken) return 0;
  if (queryToken === candidateToken) return 100;

  if (
    candidateToken.startsWith(queryToken) ||
    (queryToken.length >= 3 && queryToken.startsWith(candidateToken))
  ) {
    return 78;
  }

  if (queryToken.length >= 3 && candidateToken.includes(queryToken)) {
    return 65;
  }

  const minLen = Math.min(queryToken.length, candidateToken.length);
  const maxLen = Math.max(queryToken.length, candidateToken.length);
  if (minLen <= 2) return 0;

  const dist = levenshteinDistance(queryToken, candidateToken);
  const similarity = 1 - dist / maxLen;
  const commonPrefix = getCommonPrefixLength(queryToken, candidateToken);

  if (maxLen <= 4) {
    if (dist <= 1) {
      return Math.round(45 + similarity * 15);
    }
    return 0;
  }

  if (maxLen <= 7) {
    if (dist <= 2 && (similarity >= 0.58 || commonPrefix >= 2)) {
      return Math.round(35 + similarity * 23);
    }
    return 0;
  }

  const maxAllowedDist = Math.min(3, Math.floor(maxLen * 0.35));
  if (dist <= maxAllowedDist && similarity >= 0.6) {
    return Math.round(35 + similarity * 23);
  }
  return 0;
}

export function scoreMemeMatch(
  meme: SearchableMemeFields,
  query: string
): number {
  const cleanQuery = normalizeSearchText(query);
  const queryTokens = tokenizeSearchText(query);
  if (!cleanQuery || queryTokens.length === 0) return 0;

  const titleNormalized = normalizeSearchText(meme.title);
  const titleTokens = tokenizeSearchText(meme.title);
  const tagList = (meme.tags || []).map((t) => normalizeSearchText(t)).filter(Boolean);
  const tagTokens = tagList.flatMap((t) => tokenizeSearchText(t));
  const uploaderTokens = [
    ...tokenizeSearchText(meme.uploaderUsername),
    ...tokenizeSearchText(meme.uploaderFullName),
  ];

  let totalScore = 0;
  let matchedTokens = 0;

  for (const qTok of queryTokens) {
    let bestForToken = 0;

    for (const tTok of titleTokens) {
      bestForToken = Math.max(bestForToken, scoreTokenSimilarity(qTok, tTok));
    }
    for (const tgTok of tagTokens) {
      bestForToken = Math.max(bestForToken, scoreTokenSimilarity(qTok, tgTok) * 0.9);
    }
    for (const uTok of uploaderTokens) {
      bestForToken = Math.max(bestForToken, scoreTokenSimilarity(qTok, uTok) * 0.55);
    }

    if (bestForToken > 0) {
      matchedTokens += 1;
      totalScore += bestForToken;
    }
  }

  if (matchedTokens === 0) return 0;

  // Full-query bonus on title or tags
  if (titleNormalized === cleanQuery) {
    totalScore += 80;
  } else if (titleNormalized.startsWith(cleanQuery)) {
    totalScore += 40;
  } else if (titleNormalized.includes(cleanQuery)) {
    totalScore += 25;
  }

  if (tagList.some((t) => t === cleanQuery)) {
    totalScore += 60;
  } else if (tagList.some((t) => t.includes(cleanQuery))) {
    totalScore += 20;
  }

  // Coverage bonus when multi-word queries match more tokens
  if (queryTokens.length > 1) {
    totalScore += (matchedTokens / queryTokens.length) * 30;
  }

  return totalScore;
}

export function rankMemesByQuery<T>(
  items: T[],
  query: string,
  extractor: (item: T) => SearchableMemeFields
): T[] {
  const queryTokens = tokenizeSearchText(query);
  if (queryTokens.length === 0) return items;

  return items
    .map((item) => ({
      item,
      score: scoreMemeMatch(extractor(item), query),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}

export function matchesFuzzyText(text: string, query: string): boolean {
  return scoreMemeMatch({ title: text }, query) > 0;
}
