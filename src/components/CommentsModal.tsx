import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import type { Post, PostComment } from '../types';
import { formatRelativeTime } from '../utils/feedLogic';
import { Avatar } from './Avatar';

interface CommentsModalProps {
  post: Post | null;
  comments: PostComment[];
  loading: boolean;
  onClose: () => void;
  onAddComment: (post: Post, text: string) => Promise<void> | void;
}

export const CommentsModal: React.FC<CommentsModalProps> = ({
  post,
  comments,
  loading,
  onClose,
  onAddComment,
}) => {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!post) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Write a comment before posting.');
      return;
    }
    if (trimmed.length > 500) {
      setError('Comment must be 500 characters or fewer.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onAddComment(post, trimmed);
      setText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="comments-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3" />

        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <h2
              id="comments-modal-title"
              className="font-display text-base font-bold text-slate-950 dark:text-white truncate"
            >
              Comments ({comments.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {post.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Loading comments...
            </div>
          ) : comments.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No comments yet. Start the conversation below.
            </div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-3">
                <Avatar
                  src={comment.authorAvatarUrl}
                  name={comment.authorDisplayName}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {comment.authorDisplayName}
                    </span>
                    <span className="text-slate-400">@{comment.authorUsername}</span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                    {comment.text}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-100 dark:border-slate-800 p-4 pb-safe bg-slate-50/70 dark:bg-[#0F1420]"
        >
          {error && (
            <p className="mb-2 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
          )}
          <div className="flex items-center gap-2">
            <label htmlFor="comment-input" className="sr-only">
              Write a comment
            </label>
            <input
              id="comment-input"
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add a comment..."
              maxLength={500}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none min-h-[44px]"
            />
            <button
              type="submit"
              disabled={submitting}
              aria-label="Send comment"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              <span>Post</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
