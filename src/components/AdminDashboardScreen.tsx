import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Flag,
  Lock,
  Megaphone,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import type { AppSettings, Post, PublicProfile, Report } from '../types';
import { formatCompactCount, formatRelativeTime } from '../utils/feedLogic';
import { Avatar } from './Avatar';
import { PlatformIcon } from './PlatformIcon';

interface AdminDashboardScreenProps {
  isAdmin: boolean;
  profiles: PublicProfile[];
  posts: Post[];
  reports: Report[];
  appSettings: AppSettings;
  onToggleUserStatus: (user: PublicProfile) => Promise<void>;
  onDeletePost: (post: Post) => Promise<void>;
  onResolveReport: (report: Report, action: 'delete_post' | 'dismiss') => Promise<void>;
  onSaveSettings: (
    next: Omit<AppSettings, 'id' | 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
  onBroadcastAnnouncement: (message: string) => Promise<void>;
  onOpenAdminLogin: () => void;
}

type AdminTab = 'users' | 'posts' | 'reports' | 'settings';

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({
  isAdmin,
  profiles,
  posts,
  reports,
  appSettings,
  onToggleUserStatus,
  onDeletePost,
  onResolveReport,
  onSaveSettings,
  onBroadcastAnnouncement,
  onOpenAdminLogin,
}) => {
  const [tab, setTab] = useState<AdminTab>('users');
  const [maintenanceMode, setMaintenanceMode] = useState(appSettings.maintenanceMode);
  const [allowNewRegistrations, setAllowNewRegistrations] = useState(
    appSettings.allowNewRegistrations
  );
  const [allowExternalLinks, setAllowExternalLinks] = useState(appSettings.allowExternalLinks);
  const [announcementBanner, setAnnouncementBanner] = useState(appSettings.announcementBanner);
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');

  if (!isAdmin) {
    return (
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] p-8 sm:p-12 text-center max-w-xl mx-auto">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-slate-950 dark:text-white">
          Protected Administrator Area
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          The N SUPPORT Admin Dashboard is restricted to verified administrator accounts. Standard
          users cannot access moderation controls or elevate their account role.
        </p>
        <button
          type="button"
          onClick={onOpenAdminLogin}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px]"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Sign in as Administrator</span>
        </button>
      </section>
    );
  }

  const activeUsersCount = profiles.filter((p) => p.status === 'active').length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusFeedback('');
    try {
      await onSaveSettings({
        maintenanceMode,
        allowNewRegistrations,
        allowExternalLinks,
        announcementBanner,
      });
      setStatusFeedback('App settings saved and synced.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    setSendingBroadcast(true);
    setStatusFeedback('');
    try {
      await onBroadcastAnnouncement(broadcastMessage.trim());
      setBroadcastMessage('');
      setStatusFeedback('Announcement sent to user notifications.');
    } finally {
      setSendingBroadcast(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-4 w-4" />
            <span>N SUPPORT Admin Control Center</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white">
            Administration &amp; Moderation
          </h1>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Users</div>
          <div className="mt-2 font-mono-num text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            {formatCompactCount(profiles.length)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Users</div>
          <div className="mt-2 font-mono-num text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatCompactCount(activeUsersCount)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Posts</div>
          <div className="mt-2 font-mono-num text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            {formatCompactCount(posts.length)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Reports</div>
          <div className="mt-2 font-mono-num text-2xl sm:text-3xl font-bold text-amber-600 dark:text-amber-400">
            {formatCompactCount(openReportsCount)}
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="Admin sections"
      >
        {(
          [
            { id: 'users', label: `Users (${profiles.length})`, icon: Users },
            { id: 'posts', label: `All Posts (${posts.length})`, icon: FileText },
            { id: 'reports', label: `Reported Posts (${openReportsCount})`, icon: Flag },
            { id: 'settings', label: 'App Settings', icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[42px] ${
                active
                  ? 'bg-slate-950 dark:bg-blue-600 text-white'
                  : 'bg-white dark:bg-[#131926] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* USERS TAB */}
      {tab === 'users' && (
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {profiles.map((user) => (
              <div
                key={user.uid}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={user.avatarUrl} name={user.displayName} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-slate-950 dark:text-white truncate">
                        {user.displayName}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          user.status === 'active'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        · {user.status === 'active' ? 'Active' : 'Suspended'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      @{user.username} ·{' '}
                      <span className="font-mono-num">{user.postsCount}</span> posts ·{' '}
                      <span className="font-mono-num">{user.followersCount}</span> followers
                    </div>
                  </div>
                </div>

                {!user.isAdmin && (
                  <button
                    type="button"
                    onClick={() => onToggleUserStatus(user)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
                      user.status === 'active'
                        ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70'
                    }`}
                  >
                    {user.status === 'active' ? (
                      <>
                        <UserX className="h-3.5 w-3.5" />
                        <span>Suspend User</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Reactivate User</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* POSTS TAB */}
      {tab === 'posts' && (
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                    <PlatformIcon platform={post.platform} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-slate-950 dark:text-white truncate">
                      {post.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      @{post.authorUsername} · {post.category} ·{' '}
                      <span className="font-mono-num">{post.likesCount}</span> likes ·{' '}
                      {formatRelativeTime(post.createdAt)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeletePost(post)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors min-h-[40px] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Post</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* REPORTS TAB */}
      {tab === 'reports' && (
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] overflow-hidden">
          {reports.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No reported posts in the moderation queue.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {reports.map((report) => (
                <div key={report.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          {report.reason}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Reported by @{report.reporterUsername}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(report.createdAt)}</span>
                      </div>
                      <h3 className="mt-1 font-display text-sm font-bold text-slate-950 dark:text-white">
                        {report.postTitle}
                      </h3>
                      {report.details && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {report.details}
                        </p>
                      )}
                    </div>

                    <span
                      className={`text-xs font-semibold capitalize ${
                        report.status === 'open'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      Status: {report.status}
                    </span>
                  </div>

                  {report.status === 'open' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onResolveReport(report, 'delete_post')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors min-h-[40px]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove Post &amp; Resolve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveReport(report, 'dismiss')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Dismiss Report</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SETTINGS & ANNOUNCEMENTS TAB */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveSettingsSubmit}
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-5 sm:p-6 space-y-5"
          >
            <div>
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                Platform Controls
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Manage global app permissions and banner alerts.
              </p>
            </div>

            {statusFeedback && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                {statusFeedback}
              </div>
            )}

            <div className="space-y-3.5">
              <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    Allow External Social Link Sharing
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Enable Instagram, YouTube, Facebook, and WhatsApp links
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowExternalLinks}
                  onChange={(e) => setAllowExternalLinks(e.target.checked)}
                  className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    Allow New User Registrations
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Let new Google accounts join N SUPPORT
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowNewRegistrations}
                  onChange={(e) => setAllowNewRegistrations(e.target.checked)}
                  className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    Maintenance Mode
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Display a maintenance notice across the home feed
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>
            </div>

            <div>
              <label
                htmlFor="admin-banner-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Global Feed Announcement Banner (optional)
              </label>
              <input
                id="admin-banner-input"
                type="text"
                maxLength={240}
                value={announcementBanner}
                onChange={(e) => setAnnouncementBanner(e.target.value)}
                placeholder="e.g., Scheduled maintenance Sunday 2 AM UTC"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-950 dark:text-white focus:border-blue-500 focus:outline-none min-h-[44px]"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px]"
            >
              {savingSettings ? 'Saving Settings...' : 'Save App Settings'}
            </button>
          </form>

          {/* Broadcast Announcement Notification */}
          <form
            onSubmit={handleBroadcastSubmit}
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-5 sm:p-6 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                  <Megaphone className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    Send Admin Announcement
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Push an official notification to active users.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-broadcast-msg"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Announcement Message
                </label>
                <textarea
                  id="admin-broadcast-msg"
                  rows={5}
                  maxLength={300}
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Write a community update, new feature highlight, or policy notice..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-950 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none resize-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sendingBroadcast || !broadcastMessage.trim()}
              className="w-full rounded-xl bg-slate-950 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 disabled:opacity-50 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px]"
            >
              {sendingBroadcast ? 'Broadcasting...' : 'Broadcast Announcement'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
