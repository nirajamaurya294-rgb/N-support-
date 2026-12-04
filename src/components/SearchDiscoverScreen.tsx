import React, { useMemo } from 'react';
import { Hash, Search, TrendingUp, UserCheck, UserPlus, X } from 'lucide-react';
import {
  POST_CATEGORIES,
  type Post,
  type PostCategory,
  type PublicProfile,
} from '../types';
import { formatCompactCount, searchAppContent } from '../utils/feedLogic';
import { Avatar } from './Avatar';
import { PostCard } from './PostCard';

interface SearchDiscoverScreenProps {
  query: string;
  selectedCategory: PostCategory | 'All';
  posts: Post[];
  profiles: PublicProfile[];
  currentUserId: string | null;
  isAdmin: boolean;
  likedPostIds: Set<string>;
  followingIds: Set<string>;
  onQueryChange: (q: string) => void;
  onCategoryChange: (c: PostCategory | 'All') => void;
  onLike: (post: Post) => void;
  onOpenComments: (post: Post) => void;
  onShare: (post: Post) => void;
  onReport: (post: Post) => void;
  onDelete: (post: Post) => void;
  onToggleFollow: (userId: string) => void;
  onSelectUser: (userId: string) => void;
}

export const SearchDiscoverScreen: React.FC<SearchDiscoverScreenProps> = ({
  query,
  selectedCategory,
  posts,
  profiles,
  currentUserId,
  isAdmin,
  likedPostIds,
  followingIds,
  onQueryChange,
  onCategoryChange,
  onLike,
  onOpenComments,
  onShare,
  onReport,
  onDelete,
  onToggleFollow,
  onSelectUser,
}) => {
  const results = useMemo(
    () => searchAppContent(query, posts, profiles, selectedCategory),
    [query, posts, profiles, selectedCategory]
  );

  return (
    <div className="space-y-6">
      {/* Search Bar & Categories */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-4 sm:p-5 space-y-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-950 dark:text-white">
            Search &amp; Discover
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Find creators, shared links, categories, and trending topics.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <label htmlFor="discover-search-input" className="sr-only">
            Search users, posts, categories, and topics
          </label>
          <input
            id="discover-search-input"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search creators, Instagram reels, YouTube, #topics..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] pl-10 pr-10 py-2.5 text-sm text-slate-950 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:focus:bg-[#0B0F17] focus:outline-none min-h-[46px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search query"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Category Filter Buttons */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Filter by category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'All'}
            onClick={() => onCategoryChange('All')}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
              selectedCategory === 'All'
                ? 'bg-slate-950 dark:bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All Categories
          </button>
          {POST_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              onClick={() => onCategoryChange(cat)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                selectedCategory === cat
                  ? 'bg-slate-950 dark:bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Trending Topics */}
        {results.trendingTopics.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              <TrendingUp className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>Trending Topics</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {results.trendingTopics.map((topic) => (
                <button
                  key={topic.tag}
                  type="button"
                  onClick={() => onQueryChange(topic.tag)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 py-1 transition-colors"
                >
                  <Hash className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                  <span>{topic.tag}</span>
                  <span className="font-mono-num text-[11px] font-normal text-slate-400">
                    ({topic.count})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Matching Users */}
      {results.users.length > 0 && (
        <section aria-labelledby="discover-users-heading">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2
              id="discover-users-heading"
              className="font-display text-base font-bold text-slate-900 dark:text-white"
            >
              {query ? 'Matching Creators' : 'Creators to Follow'}
            </h2>
            <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
              {results.users.length} accounts
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] divide-y divide-slate-100 dark:divide-slate-800/80">
            {results.users.slice(0, 6).map((user) => {
              const isSelf = currentUserId === user.uid;
              const isFollowing = followingIds.has(user.uid);
              return (
                <div
                  key={user.uid}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectUser(user.uid)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left group min-h-[44px]"
                  >
                    <Avatar src={user.avatarUrl} name={user.displayName} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {user.displayName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        @{user.username} ·{' '}
                        <span className="font-mono-num">
                          {formatCompactCount(user.followersCount)}
                        </span>{' '}
                        followers
                      </div>
                      {user.bio && (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {user.bio}
                        </p>
                      )}
                    </div>
                  </button>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => onToggleFollow(user.uid)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap shrink-0 ${
                        isFollowing
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Discover Posts */}
      <section aria-labelledby="discover-posts-heading" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2
            id="discover-posts-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-white"
          >
            {query ? `Post Results (${results.posts.length})` : 'Discover Popular & Trending'}
          </h2>
          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => onCategoryChange('All')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Reset filter
            </button>
          )}
        </div>

        {results.posts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-10 text-center">
            <p className="font-display text-base font-bold text-slate-900 dark:text-white">
              No matching posts found
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try a different search term or switch categories.
            </p>
          </div>
        ) : (
          results.posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isLiked={likedPostIds.has(post.id)}
              isFollowingAuthor={followingIds.has(post.authorId)}
              isOwnPost={currentUserId === post.authorId}
              canDelete={isAdmin || currentUserId === post.authorId}
              onLike={onLike}
              onOpenComments={onOpenComments}
              onShare={onShare}
              onReport={onReport}
              onDelete={onDelete}
              onToggleFollow={onToggleFollow}
              onSelectUser={onSelectUser}
              onSelectHashtag={(tag) => onQueryChange(tag)}
            />
          ))
        )}
      </section>
    </div>
  );
};
