import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Edit3,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { Post, PublicProfile } from '../types';
import { formatCompactCount, validateProfileEditInput } from '../utils/feedLogic';
import { compressImageFileToDataUrl } from '../services/firestoreService';
import { Avatar } from './Avatar';
import { PostCard } from './PostCard';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileScreenProps {
  profile: PublicProfile;
  isOwnProfile: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isViewingOther: boolean;
  isFollowing: boolean;
  userPosts: Post[];
  likedPostIds: Set<string>;
  followingIds: Set<string>;
  onBack?: () => void;
  onSaveProfile: (updates: {
    username: string;
    displayName: string;
    bio: string;
    avatarUrl: string;
  }) => Promise<void>;
  onToggleFollow: (userId: string) => void;
  onOpenAuth: (mode: 'user' | 'admin') => void;
  onSignOut: () => void;
  onOpenAdmin: () => void;
  onLike: (post: Post) => void;
  onOpenComments: (post: Post) => void;
  onShare: (post: Post) => void;
  onReport: (post: Post) => void;
  onDeletePost: (post: Post) => void;
  onSelectUser: (userId: string) => void;
  onSelectHashtag: (tag: string) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  isOwnProfile,
  isAuthenticated,
  isAdmin,
  isViewingOther,
  isFollowing,
  userPosts,
  likedPostIds,
  followingIds,
  onBack,
  onSaveProfile,
  onToggleFollow,
  onOpenAuth,
  onSignOut,
  onOpenAdmin,
  onLike,
  onOpenComments,
  onShare,
  onReport,
  onDeletePost,
  onSelectUser,
  onSelectHashtag,
}) => {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const startEdit = () => {
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setBio(profile.bio);
    setAvatarUrl(profile.avatarUrl);
    setErrors({});
    setEditing(true);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 400, 150000);
      setAvatarUrl(compressed);
      setErrors((prev) => ({ ...prev, avatar: '' }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        avatar: err instanceof Error ? err.message : 'Unable to upload photo.',
      }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateProfileEditInput({ username, displayName, bio });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({
        username: username.trim(),
        displayName: displayName.trim(),
        bio: bio.trim(),
        avatarUrl,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {isViewingOther && onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#131926] transition-colors min-h-[44px]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Feed</span>
        </button>
      )}

      {/* Profile Header Card */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          <div className="relative self-start">
            <Avatar
              src={editing ? avatarUrl : profile.avatarUrl}
              name={editing ? displayName || profile.displayName : profile.displayName}
              size="xl"
            />
            {editing && (
              <>
                <input
                  ref={avatarInputRef}
                  id="profile-avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
                <label
                  htmlFor="profile-avatar-upload"
                  className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-blue-600 text-white shadow-md hover:bg-blue-700 transition-colors"
                  aria-label="Upload profile photo"
                >
                  <Camera className="h-4 w-4" />
                </label>
              </>
            )}
          </div>

          <div className="min-w-0 flex-1">
            {!editing ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white truncate">
                      {profile.displayName}
                    </h1>
                    <div className="mt-0.5 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                      <span>@{profile.username}</span>
                      {profile.isAdmin && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            Administrator
                          </span>
                        </>
                      )}
                      {profile.status === 'suspended' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-red-600 dark:text-red-400">
                            Suspended
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isOwnProfile ? (
                      <>
                        <button
                          type="button"
                          onClick={startEdit}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit Profile</span>
                        </button>
                        {isAuthenticated ? (
                          <button
                            type="button"
                            onClick={onSignOut}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            <span>Sign Out</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenAuth('user')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors min-h-[40px]"
                          >
                            <LogIn className="h-3.5 w-3.5" />
                            <span>Sign In / Register</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleFollow(profile.uid)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors min-h-[40px] ${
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
                </div>

                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  {profile.bio || 'No bio added yet.'}
                </p>

                {/* Metrics Row */}
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-4 max-w-md">
                  <div>
                    <div className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                      {formatCompactCount(userPosts.length)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Posts</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                      {formatCompactCount(profile.followersCount)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Followers</div>
                  </div>
                  <div>
                    <div className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                      {formatCompactCount(profile.followingCount)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Following</div>
                  </div>
                </div>

                {/* Own Profile Utility Row */}
                {isOwnProfile && (
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="inline-flex items-center gap-2 rounded-xl bg-slate-950 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white transition-colors min-h-[40px]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Open Admin Dashboard</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenAuth('admin')}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[40px]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Admin Portal Login</span>
                      </button>
                    )}
                    <div className="sm:hidden">
                      <PWAInstallButton compact />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                {errors.avatar && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.avatar}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="edit-display-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Display Name
                    </label>
                    <input
                      id="edit-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={60}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-950 dark:text-white focus:border-blue-500 focus:outline-none min-h-[44px]"
                    />
                    {errors.displayName && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.displayName}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="edit-username"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Username
                    </label>
                    <input
                      id="edit-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      maxLength={32}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-950 dark:text-white focus:border-blue-500 focus:outline-none min-h-[44px]"
                    />
                    {errors.username && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                        {errors.username}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="edit-bio"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Bio ({bio.length}/240)
                  </label>
                  <textarea
                    id="edit-bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={240}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-950 dark:text-white focus:border-blue-500 focus:outline-none resize-none"
                  />
                  {errors.bio && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.bio}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white min-h-[42px]"
                  >
                    <Check className="h-4 w-4" />
                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                  >
                    <X className="h-4 w-4" />
                    <span>Cancel</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Shared Posts by User */}
      <section aria-labelledby="profile-posts-heading" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2
            id="profile-posts-heading"
            className="font-display text-base font-bold text-slate-900 dark:text-white"
          >
            {isOwnProfile ? 'Your Shared Posts' : `Posts by ${profile.displayName}`}
          </h2>
          <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
            {userPosts.length} shared
          </span>
        </div>

        {userPosts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-10 text-center">
            <p className="font-display text-base font-bold text-slate-900 dark:text-white">
              No shared posts yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isOwnProfile
                ? 'Tap Create to share an Instagram, YouTube, Facebook, WhatsApp, or photo post.'
                : 'This user has not shared any posts yet.'}
            </p>
          </div>
        ) : (
          userPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isLiked={likedPostIds.has(post.id)}
              isFollowingAuthor={followingIds.has(post.authorId)}
              isOwnPost={isOwnProfile}
              canDelete={isOwnProfile || isAdmin}
              onLike={onLike}
              onOpenComments={onOpenComments}
              onShare={onShare}
              onReport={onReport}
              onDelete={onDeletePost}
              onToggleFollow={onToggleFollow}
              onSelectUser={onSelectUser}
              onSelectHashtag={onSelectHashtag}
            />
          ))
        )}
      </section>
    </div>
  );
};
