import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Flag,
  Heart,
  MessageCircle,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { Post } from '../types';
import { formatCompactCount, formatRelativeTime } from '../utils/feedLogic';
import { getPlatformDisplayInfo, getSmartLaunchHref } from '../utils/platformDetector';
import { Avatar } from './Avatar';
import { PlatformIcon } from './PlatformIcon';

interface PostCardProps {
  post: Post;
  isLiked: boolean;
  isFollowingAuthor: boolean;
  isOwnPost: boolean;
  canDelete: boolean;
  onLike: (post: Post) => void;
  onOpenComments: (post: Post) => void;
  onShare: (post: Post) => Promise<void> | void;
  onReport: (post: Post) => void;
  onDelete?: (post: Post) => void;
  onToggleFollow: (authorId: string) => void;
  onSelectUser: (userId: string) => void;
  onSelectHashtag: (tag: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  isLiked,
  isFollowingAuthor,
  isOwnPost,
  canDelete,
  onLike,
  onOpenComments,
  onShare,
  onReport,
  onDelete,
  onToggleFollow,
  onSelectUser,
  onSelectHashtag,
}) => {
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  const hasExternalLink = Boolean(post.externalUrl);
  const smartLaunch = hasExternalLink ? getSmartLaunchHref(post.externalUrl) : null;
  const platformInfo = getPlatformDisplayInfo(post.platform);
  const cleanedDescription =
    post.hashtags.length > 0
      ? post.description.replace(/(?:\s+#[a-zA-Z0-9_]{2,31})+\s*$/, '').trim()
      : post.description;

  const handleShareClick = async () => {
    await onShare(post);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article
      className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] overflow-hidden transition-colors"
      data-testid={`post-card-${post.id}`}
    >
      {/* Author Header */}
      <div className="flex items-center justify-between gap-2.5 px-4 pt-4 pb-3 sm:px-5">
        <button
          type="button"
          onClick={() => onSelectUser(post.authorId)}
          className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 text-left group min-h-[44px]"
        >
          <Avatar src={post.authorAvatarUrl} name={post.authorDisplayName} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {post.authorDisplayName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <span className="truncate">@{post.authorUsername}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap shrink-0">
                {formatRelativeTime(post.createdAt)}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline whitespace-nowrap shrink-0">{post.category}</span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {!isOwnPost && (
            <button
              type="button"
              onClick={() => onToggleFollow(post.authorId)}
              aria-label={
                isFollowingAuthor
                  ? `Unfollow ${post.authorDisplayName}`
                  : `Follow ${post.authorDisplayName}`
              }
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors min-h-[38px] whitespace-nowrap ${
                isFollowingAuthor
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isFollowingAuthor ? (
                <>
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5 shrink-0" />
                  <span>Follow</span>
                </>
              )}
            </button>
          )}

          {canDelete && onDelete ? (
            <button
              type="button"
              onClick={() => onDelete(post)}
              aria-label={`Delete post ${post.title}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onReport(post)}
              aria-label={`Report post ${post.title}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
            >
              <Flag className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Original Platform Metadata Row (Clean Unboxed Typography) */}
      {hasExternalLink && smartLaunch && (
        <div className="px-4 pb-2 sm:px-5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 text-slate-600 dark:text-slate-300">
            <PlatformIcon platform={post.platform} className="h-4 w-4 shrink-0" />
            <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {smartLaunch.detection.platformName}
            </span>
            <span aria-hidden="true" className="text-slate-400">
              ·
            </span>
            <span className="truncate text-slate-500 dark:text-slate-400">
              {smartLaunch.detection.contentLabel}
            </span>
          </div>
          <span className="font-mono-num text-[11px] text-slate-400 dark:text-slate-500 truncate max-w-[140px]">
            {smartLaunch.detection.hostname}
          </span>
        </div>
      )}

      {/* Title & Body */}
      <div className="px-4 pb-3 sm:px-5">
        <h3 className="font-display text-base sm:text-[17px] font-bold leading-snug text-slate-950 dark:text-white">
          {post.title}
        </h3>
        {cleanedDescription && (
          <p className="mt-1.5 text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
            {cleanedDescription}
          </p>
        )}
        {post.hashtags.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {post.hashtags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectHashtag(tag)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline py-0.5"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Media Preview or Link Preview Surface */}
      {post.mediaType === 'image' && post.mediaUrl && !imgError && (
        <div className="relative bg-slate-100 dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800/80">
          <img
            src={post.mediaUrl}
            alt={post.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full max-h-[420px] object-cover block"
          />
          {hasExternalLink && smartLaunch && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end justify-between px-4 pb-3">
              <div className="flex items-center gap-2 text-white text-xs font-medium">
                <PlatformIcon platform={post.platform} className="h-4 w-4 shrink-0" />
                <span>{smartLaunch.detection.contentLabel}</span>
              </div>
              <span className="text-[11px] text-white/85 font-medium">
                Opens in original app
              </span>
            </div>
          )}
        </div>
      )}

      {post.mediaType === 'video' && post.mediaUrl && (
        <div className="bg-slate-950 border-y border-slate-200/70 dark:border-slate-800">
          <video
            src={post.mediaUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-[420px] object-contain mx-auto"
          />
        </div>
      )}

      {hasExternalLink && (!post.mediaUrl || imgError || post.mediaType === 'none') && smartLaunch && (
        <div className="mx-4 sm:mx-5 mb-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-4 py-3.5 flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-[#131926] border border-slate-200/80 dark:border-slate-700">
            <PlatformIcon platform={post.platform} className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              {smartLaunch.detection.contentLabel}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate font-mono-num">
              {smartLaunch.detection.normalizedUrl}
            </div>
          </div>
        </div>
      )}

      {/* Smart Original Platform Open Button */}
      {hasExternalLink && smartLaunch && (
        <div className="px-4 pt-3 sm:px-5">
          <a
            href={smartLaunch.href}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-between gap-3 rounded-xl bg-slate-950 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[46px]"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <PlatformIcon platform={post.platform} className="h-4 w-4 shrink-0" />
              <span className="truncate">Open Original Post</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 whitespace-nowrap shrink-0">
              <span>{platformInfo.name}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </a>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 mt-1 sm:px-4 border-t border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onLike(post)}
            aria-label={isLiked ? `Unlike ${post.title}` : `Like ${post.title}`}
            aria-pressed={isLiked}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors min-h-[44px] ${
              isLiked
                ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
            <span className="font-mono-num">{formatCompactCount(post.likesCount)}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenComments(post)}
            aria-label={`Comments on ${post.title}`}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="font-mono-num">{formatCompactCount(post.commentsCount)}</span>
          </button>

          <button
            type="button"
            onClick={handleShareClick}
            aria-label={`Share ${post.title}`}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            <span className="font-mono-num">
              {copied ? 'Copied' : formatCompactCount(post.sharesCount)}
            </span>
          </button>
        </div>

        <span className="text-[11px] text-slate-400 dark:text-slate-500 pr-2 hidden sm:inline">
          {post.platform === 'native' ? 'Uploaded on N SUPPORT' : `Source: ${platformInfo.name}`}
        </span>
      </div>
    </article>
  );
};
