import type { FeedTab, Post, PostCategory, PublicProfile } from '../types';
import { POST_CATEGORIES } from '../types';

export function extractHashtags(text: string, maxCount = 8): string[] {
  const matches = text.match(/#[a-zA-Z0-9_]{2,31}/g) ?? [];
  const unique: string[] = [];
  for (const raw of matches) {
    const cleaned = raw.slice(1).toLowerCase();
    if (!unique.includes(cleaned)) {
      unique.push(cleaned);
    }
    if (unique.length >= maxCount) break;
  }
  return unique;
}

export function computeTrendingScore(post: Post, nowMs = Date.now()): number {
  const ageHours = Math.max(0.5, (nowMs - post.createdAt) / (1000 * 60 * 60));
  const engagement = post.likesCount * 1.5 + post.commentsCount * 3 + post.sharesCount * 4;
  return engagement / Math.pow(ageHours + 2, 1.15);
}

export function computePopularScore(post: Post): number {
  return post.likesCount + post.commentsCount * 2 + post.sharesCount * 3;
}

export function filterAndSortFeed(
  posts: Post[],
  tab: FeedTab,
  followingIds: Set<string>,
  selectedCategory: PostCategory | 'All' = 'All',
  nowMs = Date.now()
): Post[] {
  let visible = posts.filter((p) => p.status === 'published');

  if (selectedCategory !== 'All') {
    visible = visible.filter((p) => p.category === selectedCategory);
  }

  if (tab === 'following') {
    visible = visible.filter((p) => followingIds.has(p.authorId));
  }

  const copy = [...visible];

  switch (tab) {
    case 'latest':
      copy.sort((a, b) => b.createdAt - a.createdAt);
      break;
    case 'trending':
      copy.sort((a, b) => computeTrendingScore(b, nowMs) - computeTrendingScore(a, nowMs));
      break;
    case 'popular':
      copy.sort((a, b) => computePopularScore(b) - computePopularScore(a));
      break;
    case 'following':
      copy.sort((a, b) => b.createdAt - a.createdAt);
      break;
    case 'recommended':
      copy.sort((a, b) => {
        const aBoost = followingIds.has(a.authorId) ? 1.2 : 1.0;
        const bBoost = followingIds.has(b.authorId) ? 1.2 : 1.0;
        const aExternal = a.platform !== 'native' ? 1.15 : 1.0;
        const bExternal = b.platform !== 'native' ? 1.15 : 1.0;
        return (
          computeTrendingScore(b, nowMs) * bBoost * bExternal -
          computeTrendingScore(a, nowMs) * aBoost * aExternal
        );
      });
      break;
  }

  return copy;
}

export interface SearchResults {
  posts: Post[];
  users: PublicProfile[];
  matchingCategories: PostCategory[];
  trendingTopics: { tag: string; count: number }[];
}

export function searchAppContent(
  query: string,
  posts: Post[],
  users: PublicProfile[],
  categoryFilter: PostCategory | 'All' = 'All'
): SearchResults {
  const q = query.trim().toLowerCase();
  const publishedPosts = posts.filter((p) => p.status === 'published');
  const activeUsers = users.filter((u) => u.status === 'active');

  const tagCounts = new Map<string, number>();
  for (const post of publishedPosts) {
    for (const tag of post.hashtags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const trendingTopics = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, 8);

  const filteredByCategory =
    categoryFilter === 'All'
      ? publishedPosts
      : publishedPosts.filter((p) => p.category === categoryFilter);

  if (!q) {
    return {
      posts: [...filteredByCategory].sort((a, b) => computePopularScore(b) - computePopularScore(a)),
      users: activeUsers,
      matchingCategories: POST_CATEGORIES,
      trendingTopics,
    };
  }

  const matchedPosts = filteredByCategory.filter((post) => {
    const haystack = [
      post.title,
      post.description,
      post.category,
      post.platform,
      post.authorUsername,
      post.authorDisplayName,
      ...post.hashtags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const matchedUsers = activeUsers.filter((user) => {
    const haystack = `${user.username} ${user.displayName} ${user.bio}`.toLowerCase();
    return haystack.includes(q);
  });

  const matchingCategories = POST_CATEGORIES.filter((cat) =>
    cat.toLowerCase().includes(q)
  );

  return {
    posts: matchedPosts,
    users: matchedUsers,
    matchingCategories,
    trendingTopics: trendingTopics.filter((t) => t.tag.includes(q)),
  };
}

export interface CreatePostValidationInput {
  title: string;
  description: string;
  externalUrl: string;
  category: string;
  hasMedia: boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateCreatePostInput(input: CreatePostValidationInput): ValidationResult {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const description = input.description.trim();
  const externalUrl = input.externalUrl.trim();

  if (title.length < 1) {
    errors.title = 'Enter a post title.';
  } else if (title.length > 140) {
    errors.title = 'Title must be 140 characters or fewer.';
  }

  if (description.length > 1200) {
    errors.description = 'Description must be 1,200 characters or fewer.';
  }

  if (!description && !externalUrl && !input.hasMedia) {
    errors.description = 'Add a description, paste a social link, or upload media.';
  }

  if (externalUrl.length > 2048) {
    errors.externalUrl = 'Link URL is too long (max 2,048 characters).';
  } else if (externalUrl.length > 0) {
    const candidate = /^https?:\/\//i.test(externalUrl)
      ? externalUrl
      : `https://${externalUrl}`;
    try {
      const parsed = new URL(candidate);
      if (!parsed.hostname.includes('.')) {
        errors.externalUrl = 'Enter a valid social media or website URL.';
      }
    } catch {
      errors.externalUrl = 'Enter a valid social media or website URL.';
    }
  }

  if (!POST_CATEGORIES.includes(input.category as PostCategory)) {
    errors.category = 'Select a valid post category.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateProfileEditInput(input: {
  username: string;
  displayName: string;
  bio: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const username = input.username.trim();
  const displayName = input.displayName.trim();
  const bio = input.bio.trim();

  if (username.length < 2 || username.length > 32) {
    errors.username = 'Username must be between 2 and 32 characters.';
  } else if (!/^[a-zA-Z0-9_.]+$/.test(username)) {
    errors.username = 'Use only letters, numbers, underscores, and periods.';
  }

  if (displayName.length < 1 || displayName.length > 60) {
    errors.displayName = 'Display name must be between 1 and 60 characters.';
  }

  if (bio.length > 240) {
    errors.bio = 'Bio must be 240 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatRelativeTime(timestampMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestampMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatCompactCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(value);
}
