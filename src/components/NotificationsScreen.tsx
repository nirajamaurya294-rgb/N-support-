import React, { useMemo, useState } from 'react';
import {
  AtSign,
  Bell,
  CheckCheck,
  Heart,
  Megaphone,
  MessageCircle,
  UserPlus,
} from 'lucide-react';
import type { NotificationItem, NotificationType } from '../types';
import { formatRelativeTime } from '../utils/feedLogic';
import { Avatar } from './Avatar';

interface NotificationsScreenProps {
  notifications: NotificationItem[];
  onMarkRead: (notificationId: string) => void;
  onMarkAllRead: () => void;
  onOpenUser: (userId: string) => void;
}

type FilterMode = 'all' | 'unread' | 'announcement';

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'like':
      return <Heart className="h-4 w-4 text-rose-500" />;
    case 'comment':
      return <MessageCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />;
    case 'follow':
      return <UserPlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    case 'mention':
      return <AtSign className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />;
    case 'announcement':
      return <Megaphone className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
  }
}

function getTypeLabel(type: NotificationType): string {
  switch (type) {
    case 'like':
      return 'Like';
    case 'comment':
      return 'Comment';
    case 'follow':
      return 'New Follower';
    case 'mention':
      return 'Mention';
    case 'announcement':
      return 'Admin Announcement';
  }
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onOpenUser,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const visible = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    if (filter === 'announcement') return notifications.filter((n) => n.type === 'announcement');
    return notifications;
  }, [notifications, filter]);

  return (
    <section
      aria-labelledby="notifications-heading"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] overflow-hidden"
    >
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1
              id="notifications-heading"
              className="font-display text-xl font-bold text-slate-950 dark:text-white"
            >
              Notifications
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Likes, comments, new followers, mentions, and N SUPPORT announcements.
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors min-h-[40px] whitespace-nowrap shrink-0"
            >
              <CheckCheck className="h-4 w-4" />
              <span>Mark all read</span>
            </button>
          )}
        </div>

        <div
          className="flex items-center gap-1.5"
          role="tablist"
          aria-label="Filter notifications"
        >
          {(
            [
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'announcement', label: 'Announcements' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors min-h-[38px] whitespace-nowrap ${
                filter === item.id
                  ? 'bg-slate-950 dark:bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
            <Bell className="h-6 w-6" />
          </div>
          <p className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
            You&apos;re all caught up
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            New activity and announcements will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {visible.map((notif) => (
            <div
              key={notif.id}
              className={`flex items-start gap-3.5 px-4 py-4 sm:px-5 transition-colors ${
                notif.read
                  ? 'bg-white dark:bg-[#131926]'
                  : 'bg-blue-50/50 dark:bg-blue-950/20'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (notif.actorId && notif.actorId !== 'admin_system') {
                    onOpenUser(notif.actorId);
                  }
                }}
                aria-label={`View ${notif.actorUsername}`}
                className="relative shrink-0 mt-0.5"
              >
                <Avatar src={notif.actorAvatarUrl} name={notif.actorUsername} size="md" />
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-white dark:bg-[#131926] border border-slate-200 dark:border-slate-700">
                  {getNotificationIcon(notif.type)}
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {getTypeLabel(notif.type)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(notif.createdAt)}</span>
                  {!notif.read && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-blue-600 dark:text-blue-400">New</span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {notif.message}
                </p>
              </div>

              {!notif.read && (
                <button
                  type="button"
                  onClick={() => onMarkRead(notif.id)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-100/60 dark:hover:bg-blue-950/50 min-h-[36px] whitespace-nowrap shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
