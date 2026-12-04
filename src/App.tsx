import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Bell,
  Compass,
  Flame,
  Hash,
  Home,
  LogIn,
  Megaphone,
  Moon,
  PlusSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  User,
  UserCheck,
  UserPlus,
  Users,
  WifiOff,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import type {
  ActiveScreen,
  AppSettings,
  FeedTab,
  NotificationItem,
  Post,
  PostCategory,
  PostComment,
  PublicProfile,
  Report,
  ReportReason,
} from './types';
import {
  DEFAULT_APP_SETTINGS,
  SEED_COMMENTS,
  SEED_NOTIFICATIONS,
  SEED_POSTS,
  SEED_PROFILES,
  SEED_REPORTS,
} from './data/seedData';
import {
  addFirestoreComment,
  adminBroadcastAnnouncement,
  adminDeletePost,
  adminSaveAppSettings,
  adminSetUserStatus,
  adminUpdateReportStatus,
  checkIsAdminUser,
  createFirestorePost,
  createFirestoreReport,
  ensureUserProfile,
  fetchPostComments,
  incrementFirestoreShare,
  markNotificationRead,
  subscribeAdminReports,
  subscribeAppSettings,
  subscribeNotifications,
  subscribePublicProfiles,
  subscribePublishedPosts,
  subscribeUserFollows,
  toggleFirestoreFollow,
  toggleFirestoreLike,
  updateOwnProfile,
} from './services/firestoreService';
import { extractHashtags, filterAndSortFeed, formatCompactCount } from './utils/feedLogic';
import { detectSocialPlatform } from './utils/platformDetector';
import { mapFirebaseAuthError, normalizeLoginIdentifier } from './utils/authUtils';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { BrandLogo } from './components/BrandLogo';
import { Avatar } from './components/Avatar';
import { SplashScreen } from './components/SplashScreen';
import { PostCard } from './components/PostCard';
import { CommentsModal } from './components/CommentsModal';
import { ReportModal } from './components/ReportModal';
import { AuthModal, type UserPasswordAuthPayload } from './components/AuthModal';
import { RoleSwitchControl } from './components/RoleSwitchControl';
import { CreatePostScreen } from './components/CreatePostScreen';
import { SearchDiscoverScreen } from './components/SearchDiscoverScreen';
import { NotificationsScreen } from './components/NotificationsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { AdminDashboardScreen } from './components/AdminDashboardScreen';
import { PWAInstallButton } from './components/PWAInstallButton';

const GUEST_PROFILE: PublicProfile = {
  uid: 'guest_local',
  username: 'guest.creator',
  displayName: 'Guest Creator',
  bio: 'Explore N SUPPORT or sign in with your User ID and password to sync your profile, posts, and follows to Cloud Firestore.',
  avatarUrl: '',
  status: 'active',
  postsCount: 0,
  followersCount: 12,
  followingCount: 2,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  isAdmin: false,
};

const FEED_TABS: { id: FeedTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'latest', label: 'Latest', icon: Compass },
  { id: 'trending', label: 'Trending', icon: Flame },
  { id: 'popular', label: 'Popular', icon: TrendingUp },
  { id: 'following', label: 'Following', icon: Users },
  { id: 'recommended', label: 'Recommended', icon: Sparkles },
];

export default function App() {
  const isOnline = useOnlineStatus();

  // Splash Screen (bypass automatically if ?autostart=1)
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });

  // Theme State (synced cleanly to html.dark)
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('nsupport_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem('nsupport_theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('nsupport_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => setShowSplash(false), 1100);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  // Navigation & Filter State (supports Android PWA Web Share Target ?url=&title=&text=)
  const [sharedDraft, setSharedDraft] = useState<{
    url: string;
    title: string;
    text: string;
  }>(() => {
    if (typeof window === 'undefined') return { url: '', title: '', text: '' };
    const params = new URLSearchParams(window.location.search);
    return {
      url: params.get('url') ?? '',
      title: params.get('title') ?? '',
      text: params.get('text') ?? '',
    };
  });
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>(() => {
    if (typeof window === 'undefined') return 'home';
    const params = new URLSearchParams(window.location.search);
    return params.get('url') || params.get('text') ? 'create' : 'home';
  });
  const [feedTab, setFeedTab] = useState<FeedTab>('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState<PostCategory | 'All'>('All');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  // Firebase Auth State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeRoleMode, setActiveRoleMode] = useState<'user' | 'admin'>('user');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'user' | 'admin'>('user');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const effectiveAdminMode = isAdmin && activeRoleMode === 'admin';

  // Domain State (Firestore live merged with seed data)
  const [livePosts, setLivePosts] = useState<Post[]>([]);
  const [localPosts, setLocalPosts] = useState<Post[]>(SEED_POSTS);
  const [liveProfiles, setLiveProfiles] = useState<PublicProfile[]>([]);
  const [localProfiles, setLocalProfiles] = useState<PublicProfile[]>(SEED_PROFILES);
  const [guestProfile, setGuestProfile] = useState<PublicProfile>(GUEST_PROFILE);
  const [currentUserProfile, setCurrentUserProfile] = useState<PublicProfile | null>(null);

  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(() => new Set(['seed_post_ig_reel']));
  const [followingIds, setFollowingIds] = useState<Set<string>>(
    () => new Set(['user_arjun', 'user_maya'])
  );
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostComment[]>>(SEED_COMMENTS);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [localNotifications, setLocalNotifications] = useState<NotificationItem[]>(SEED_NOTIFICATIONS);
  const [liveReports, setLiveReports] = useState<Report[]>([]);
  const [localReports, setLocalReports] = useState<Report[]>(SEED_REPORTS);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);

  // Modals & Toast Feedback
  const [commentsModalPost, setCommentsModalPost] = useState<Post | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [reportModalPost, setReportModalPost] = useState<Post | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const profile = await ensureUserProfile(user);
          setCurrentUserProfile(profile);
          setIsAdmin(Boolean(profile.isAdmin));
          if (!profile.isAdmin) {
            setActiveRoleMode('user');
          }
        } catch (err) {
          console.error('Failed loading user profile:', err);
        }
      } else {
        setCurrentUserProfile(null);
        setIsAdmin(false);
        setActiveRoleMode('user');
        setLivePosts([]);
        setLiveProfiles([]);
        setLiveNotifications([]);
        setLiveReports([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Live Firestore Subscriptions (strictly gated on authReady && firebaseUser)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const unsubs: (() => void)[] = [];

    unsubs.push(subscribePublishedPosts(setLivePosts, isAdmin));
    unsubs.push(subscribePublicProfiles(setLiveProfiles, isAdmin));
    unsubs.push(subscribeUserFollows(firebaseUser.uid, setFollowingIds));
    unsubs.push(subscribeNotifications(firebaseUser.uid, setLiveNotifications));
    unsubs.push(
      subscribeAppSettings((settings) => {
        if (settings) setAppSettings(settings);
      })
    );

    if (isAdmin) {
      unsubs.push(subscribeAdminReports(setLiveReports));
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, isAdmin]);

  // Derived Unified Collections
  const activeProfile = currentUserProfile ?? guestProfile;

  const allPosts = useMemo(() => {
    const map = new Map<string, Post>();
    for (const p of livePosts) map.set(p.id, p);
    for (const p of localPosts) {
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values()).filter((p) => p.status === 'published');
  }, [livePosts, localPosts]);

  const allProfiles = useMemo(() => {
    const map = new Map<string, PublicProfile>();
    if (currentUserProfile) map.set(currentUserProfile.uid, currentUserProfile);
    for (const u of liveProfiles) {
      map.set(u.uid, { ...u, isAdmin: u.uid === currentUserProfile?.uid ? isAdmin : u.isAdmin });
    }
    for (const u of localProfiles) {
      if (!map.has(u.uid)) map.set(u.uid, u);
    }
    return Array.from(map.values());
  }, [liveProfiles, localProfiles, currentUserProfile, isAdmin]);

  const allNotifications = useMemo(() => {
    if (firebaseUser) {
      return [...liveNotifications, ...localNotifications.filter((n) => n.type === 'announcement')].sort(
        (a, b) => b.createdAt - a.createdAt
      );
    }
    return localNotifications;
  }, [firebaseUser, liveNotifications, localNotifications]);

  const unreadNotificationsCount = useMemo(
    () => allNotifications.filter((n) => !n.read).length,
    [allNotifications]
  );

  const allReports = useMemo(() => {
    const map = new Map<string, Report>();
    for (const r of liveReports) map.set(r.id, r);
    for (const r of localReports) {
      if (!map.has(r.id)) map.set(r.id, r);
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
  }, [liveReports, localReports]);

  const feedPosts = useMemo(
    () => filterAndSortFeed(allPosts, feedTab, followingIds),
    [allPosts, feedTab, followingIds]
  );

  const trendingTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of allPosts) {
      for (const tag of post.hashtags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [allPosts]);

  // Auth Actions
  const openAuthModal = (mode: 'user' | 'admin') => {
    setAuthModalTab(mode);
    setAuthError(null);
    setAuthModalOpen(true);
  };

  const handleUserPasswordAuth = async (payload: UserPasswordAuthPayload) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const normalized = normalizeLoginIdentifier(payload.identifier);
      if (!normalized.ok) {
        setAuthError(normalized.error ?? 'Invalid User ID or email.');
        return;
      }

      const cred =
        payload.mode === 'register'
          ? await createUserWithEmailAndPassword(auth, normalized.email, payload.password)
          : await signInWithEmailAndPassword(auth, normalized.email, payload.password);

      if (payload.mode === 'register' && payload.displayName?.trim()) {
        await updateProfile(cred.user, {
          displayName: payload.displayName.trim().slice(0, 60),
        });
      }

      const profile = await ensureUserProfile(cred.user);
      setCurrentUserProfile({ ...profile, isAdmin: false });
      setIsAdmin(false);
      setActiveRoleMode('user');
      setAuthModalOpen(false);
      if (activeScreen === 'admin') {
        setActiveScreen('home');
      }
      showToast(
        payload.mode === 'register'
          ? `Account created! Welcome, ${profile.displayName}`
          : `Welcome back, ${profile.displayName}`
      );
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      setAuthError(mapFirebaseAuthError(raw));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfile(cred.user);
      const verifiedAdmin = await checkIsAdminUser(cred.user);

      if (!verifiedAdmin) {
        await signOut(auth);
        setCurrentUserProfile(null);
        setIsAdmin(false);
        setActiveRoleMode('user');
        setAuthError(
          'Access denied: This Gmail account is not an authorized Administrator. Standard users must sign in with User ID & Password.'
        );
        return;
      }

      setCurrentUserProfile({ ...profile, isAdmin: true });
      setIsAdmin(true);
      setActiveRoleMode('admin');
      setAuthModalOpen(false);
      setActiveScreen('admin');
      showToast('Signed in to N SUPPORT Admin Dashboard');
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      setAuthError(mapFirebaseAuthError(raw));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchToUserRole = () => {
    if (effectiveAdminMode) {
      setActiveRoleMode('user');
      if (activeScreen === 'admin') {
        setActiveScreen('home');
      }
      showToast('Switched to User ID mode');
      return;
    }
    openAuthModal('user');
  };

  const handleSwitchToAdminRole = () => {
    if (isAdmin) {
      setActiveRoleMode('admin');
      setActiveScreen('admin');
      showToast('Switched to Admin ID mode');
      return;
    }
    openAuthModal('admin');
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveRoleMode('user');
      setActiveScreen('home');
      showToast('Signed out cleanly');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Post Actions
  const handlePublishPost = async (payload: {
    title: string;
    description: string;
    externalUrl: string;
    mediaUrl: string;
    mediaType: 'none' | 'image' | 'video';
    category: PostCategory;
  }) => {
    if (firebaseUser && currentUserProfile) {
      const created = await createFirestorePost(currentUserProfile, payload);
      setCurrentUserProfile((prev) =>
        prev ? { ...prev, postsCount: prev.postsCount + 1 } : prev
      );
      setLivePosts((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    } else {
      const detection = detectSocialPlatform(payload.externalUrl);
      const newPost: Post = {
        id: `local_${Date.now()}`,
        authorId: activeProfile.uid,
        authorUsername: activeProfile.username,
        authorDisplayName: activeProfile.displayName,
        authorAvatarUrl: activeProfile.avatarUrl,
        title: payload.title,
        description: payload.description,
        externalUrl: detection.isValidUrl ? detection.normalizedUrl : '',
        platform: detection.isValidUrl ? detection.platform : 'native',
        contentType: detection.isValidUrl
          ? detection.contentType
          : payload.mediaType === 'image'
            ? 'photo'
            : payload.mediaType === 'video'
              ? 'video'
              : 'text',
        mediaUrl: payload.mediaUrl,
        mediaType: payload.mediaType,
        category: payload.category,
        hashtags: extractHashtags(`${payload.title} ${payload.description}`, 8),
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        status: 'published',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setLocalPosts((prev) => [newPost, ...prev]);
      setGuestProfile((prev) => ({ ...prev, postsCount: prev.postsCount + 1 }));
    }

    setFeedTab('latest');
    setActiveScreen('home');
    showToast('Post shared to N SUPPORT');
  };

  const handleLikePost = async (post: Post) => {
    const currentlyLiked = likedPostIds.has(post.id);
    const delta = currentlyLiked ? -1 : 1;

    setLikedPostIds((prev) => {
      const next = new Set(prev);
      if (currentlyLiked) next.delete(post.id);
      else next.add(post.id);
      return next;
    });

    const patchPost = (list: Post[]) =>
      list.map((p) =>
        p.id === post.id ? { ...p, likesCount: Math.max(0, p.likesCount + delta) } : p
      );

    if (firebaseUser && currentUserProfile && !post.isSeed) {
      setLivePosts(patchPost);
      await toggleFirestoreLike(post, currentUserProfile, currentlyLiked);
    } else {
      setLocalPosts(patchPost);
    }
  };

  const handleOpenComments = async (post: Post) => {
    setCommentsModalPost(post);
    if (firebaseUser && !post.isSeed) {
      setCommentsLoading(true);
      try {
        const fetched = await fetchPostComments(post.id);
        setCommentsByPost((prev) => ({ ...prev, [post.id]: fetched }));
      } finally {
        setCommentsLoading(false);
      }
    }
  };

  const handleAddComment = async (post: Post, text: string) => {
    if (firebaseUser && currentUserProfile && !post.isSeed) {
      const added = await addFirestoreComment(post, currentUserProfile, text);
      setCommentsByPost((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] ?? []), added],
      }));
      setLivePosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, commentsCount: p.commentsCount + 1 } : p))
      );
    } else {
      const localComment: PostComment = {
        id: `cmt_${Date.now()}`,
        postId: post.id,
        authorId: activeProfile.uid,
        authorUsername: activeProfile.username,
        authorDisplayName: activeProfile.displayName,
        authorAvatarUrl: activeProfile.avatarUrl,
        text,
        createdAt: Date.now(),
      };
      setCommentsByPost((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] ?? []), localComment],
      }));
      setLocalPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, commentsCount: p.commentsCount + 1 } : p))
      );
    }
    showToast('Comment posted');
  };

  const handleSharePost = async (post: Post) => {
    const shareUrl = post.externalUrl || window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title,
          text: `${post.title} — shared on N SUPPORT`,
          url: shareUrl,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // User cancelled share sheet or clipboard restricted
    }

    if (firebaseUser && !post.isSeed) {
      await incrementFirestoreShare(post.id);
    } else {
      setLocalPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, sharesCount: p.sharesCount + 1 } : p))
      );
    }
  };

  const handleToggleFollow = async (targetUserId: string) => {
    if (targetUserId === activeProfile.uid) return;
    const currentlyFollowing = followingIds.has(targetUserId);
    const delta = currentlyFollowing ? -1 : 1;

    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (currentlyFollowing) next.delete(targetUserId);
      else next.add(targetUserId);
      return next;
    });

    const isFirestoreProfile = liveProfiles.some((u) => u.uid === targetUserId);
    if (firebaseUser && currentUserProfile && isFirestoreProfile) {
      await toggleFirestoreFollow(currentUserProfile, targetUserId, currentlyFollowing);
    } else {
      setLocalProfiles((prev) =>
        prev.map((u) =>
          u.uid === targetUserId
            ? { ...u, followersCount: Math.max(0, u.followersCount + delta) }
            : u
        )
      );
      setGuestProfile((prev) => ({
        ...prev,
        followingCount: Math.max(0, prev.followingCount + delta),
      }));
    }
  };

  const handleSubmitReport = async (post: Post, reason: ReportReason, details: string) => {
    if (firebaseUser && currentUserProfile && !post.isSeed) {
      await createFirestoreReport(post, currentUserProfile, reason, details);
    } else {
      const report: Report = {
        id: `rep_${Date.now()}`,
        postId: post.id,
        postTitle: post.title,
        reporterId: activeProfile.uid,
        reporterUsername: activeProfile.username,
        reason,
        details,
        status: 'open',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setLocalReports((prev) => [report, ...prev]);
    }
    showToast('Report submitted for administrator review');
  };

  const handleDeletePost = async (post: Post) => {
    if (firebaseUser && !post.isSeed) {
      await adminDeletePost(post.id);
      setLivePosts((prev) => prev.filter((p) => p.id !== post.id));
    } else {
      setLocalPosts((prev) => prev.filter((p) => p.id !== post.id));
    }
    showToast('Post removed');
  };

  const handleSaveProfile = async (updates: {
    username: string;
    displayName: string;
    bio: string;
    avatarUrl: string;
  }) => {
    if (firebaseUser && currentUserProfile) {
      await updateOwnProfile(firebaseUser.uid, updates);
      setCurrentUserProfile((prev) =>
        prev ? { ...prev, ...updates, updatedAt: Date.now() } : prev
      );
    } else {
      setGuestProfile((prev) => ({ ...prev, ...updates, updatedAt: Date.now() }));
    }
    showToast('Profile updated');
  };

  const handleMarkNotificationRead = async (id: string) => {
    const isLive = liveNotifications.some((n) => n.id === id);
    if (firebaseUser && isLive) {
      await markNotificationRead(id);
    } else {
      setLocalNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const unreadLive = liveNotifications.filter((n) => !n.read);
    if (firebaseUser && unreadLive.length > 0) {
      await Promise.all(unreadLive.map((n) => markNotificationRead(n.id)));
    }
    setLocalNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Admin Handlers
  const handleAdminToggleUserStatus = async (user: PublicProfile) => {
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    const isLive = liveProfiles.some((p) => p.uid === user.uid);
    if (firebaseUser && isAdmin && isLive) {
      await adminSetUserStatus(user.uid, nextStatus);
    } else {
      setLocalProfiles((prev) =>
        prev.map((p) => (p.uid === user.uid ? { ...p, status: nextStatus } : p))
      );
    }
    showToast(`${user.displayName} is now ${nextStatus}`);
  };

  const handleAdminResolveReport = async (
    report: Report,
    action: 'delete_post' | 'dismiss'
  ) => {
    const targetPost = allPosts.find((p) => p.id === report.postId);
    if (action === 'delete_post' && targetPost) {
      await handleDeletePost(targetPost);
    }
    const nextStatus = action === 'delete_post' ? 'resolved' : 'dismissed';
    const isLive = liveReports.some((r) => r.id === report.id);
    if (firebaseUser && isAdmin && isLive) {
      await adminUpdateReportStatus(report.id, nextStatus);
    } else {
      setLocalReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status: nextStatus } : r))
      );
    }
    showToast(action === 'delete_post' ? 'Post deleted and report resolved' : 'Report dismissed');
  };

  const handleAdminSaveSettings = async (
    next: Omit<AppSettings, 'id' | 'updatedAt' | 'updatedBy'>
  ) => {
    if (firebaseUser && isAdmin) {
      await adminSaveAppSettings(firebaseUser.uid, next);
    }
    setAppSettings({
      id: 'global',
      ...next,
      updatedAt: Date.now(),
      updatedBy: activeProfile.displayName,
    });
    showToast('App settings updated');
  };

  const handleAdminBroadcast = async (message: string) => {
    if (firebaseUser && isAdmin && currentUserProfile) {
      await adminBroadcastAnnouncement(currentUserProfile, liveProfiles, message);
    }
    const localAnn: NotificationItem = {
      id: `ann_${Date.now()}`,
      recipientId: activeProfile.uid,
      actorId: activeProfile.uid,
      actorUsername: 'n.support',
      actorAvatarUrl: '',
      type: 'announcement',
      message,
      postId: '',
      read: false,
      createdAt: Date.now(),
    };
    setLocalNotifications((prev) => [localAnn, ...prev]);
    showToast('Admin announcement broadcasted');
  };

  // Profile Selection Helper
  const handleSelectUser = (userId: string) => {
    setSelectedProfileId(userId === activeProfile.uid ? null : userId);
    setActiveScreen('profile');
  };

  const handleSelectHashtag = (tag: string) => {
    setSearchQuery(tag);
    setActiveScreen('search');
  };

  const viewedProfile = useMemo(() => {
    if (!selectedProfileId) return activeProfile;
    return allProfiles.find((u) => u.uid === selectedProfileId) ?? activeProfile;
  }, [selectedProfileId, activeProfile, allProfiles]);

  const viewedProfilePosts = useMemo(
    () => allPosts.filter((p) => p.authorId === viewedProfile.uid),
    [allPosts, viewedProfile.uid]
  );

  const navItems: {
    id: ActiveScreen;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: 'Home Feed', mobileLabel: 'Home', icon: Home },
    { id: 'search', label: 'Search & Discover', mobileLabel: 'Search', icon: Search },
    { id: 'create', label: 'Create Post', mobileLabel: 'Create', icon: PlusSquare },
    {
      id: 'notifications',
      label: 'Notifications',
      mobileLabel: 'Alerts',
      icon: Bell,
      badge: unreadNotificationsCount,
    },
    { id: 'profile', label: 'Profile', mobileLabel: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FB] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors">
      <AnimatePresence>
        {showSplash && <SplashScreen onSkip={() => setShowSplash(false)} />}
      </AnimatePresence>

      {/* Mobile Compact Top Header (52px height — combined with 60px bottom nav <= 13.3% of 844px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#131926]/90 backdrop-blur-md px-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedProfileId(null);
            setActiveScreen('home');
          }}
          aria-label="N SUPPORT Home"
          className="flex items-center min-h-[44px] shrink-0"
        >
          <BrandLogo variant="inline" size="sm" />
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <RoleSwitchControl
            compact
            activeRole={effectiveAdminMode ? 'admin' : 'user'}
            isVerifiedAdmin={isAdmin}
            onSelectUser={handleSwitchToUserRole}
            onSelectAdmin={handleSwitchToAdminRole}
          />

          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {firebaseUser ? (
            <button
              type="button"
              onClick={() => {
                setSelectedProfileId(null);
                setActiveScreen('profile');
              }}
              aria-label="Open your profile"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            >
              <Avatar src={activeProfile.avatarUrl} name={activeProfile.displayName} size="xs" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('user')}
              aria-label="Sign in with User ID"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
            >
              <LogIn className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main 3-Column Desktop / Single-Column Mobile Workspace */}
      <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[248px_minmax(0,1fr)_310px] lg:gap-7 px-3.5 sm:px-6 pt-4 lg:pt-6 pb-24 lg:pb-12">
        {/* Desktop Left Navigation Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] justify-between">
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => {
                setSelectedProfileId(null);
                setActiveScreen('home');
              }}
              className="px-2 py-1 text-left"
              aria-label="N SUPPORT Home"
            >
              <BrandLogo variant="inline" size="md" />
            </button>

            <nav aria-label="Primary navigation" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  activeScreen === item.id &&
                  !(item.id === 'profile' && selectedProfileId !== null);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'profile') setSelectedProfileId(null);
                      setActiveScreen(item.id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors min-h-[44px] ${
                      active
                        ? 'bg-slate-950 dark:bg-blue-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#131926]'
                    }`}
                  >
                    <span className="flex items-center gap-3 whitespace-nowrap">
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          active ? 'text-white/90' : 'text-blue-600 dark:text-blue-400'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              {effectiveAdminMode && (
                <button
                  type="button"
                  onClick={() => setActiveScreen('admin')}
                  aria-current={activeScreen === 'admin' ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors min-h-[44px] ${
                    activeScreen === 'admin'
                      ? 'bg-slate-950 dark:bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#131926]'
                  }`}
                >
                  <ShieldCheck className="h-[18px] w-[18px] shrink-0" />
                  <span>Admin Dashboard</span>
                </button>
              )}
            </nav>

            <button
              type="button"
              onClick={() => setActiveScreen('create')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition-colors min-h-[46px]"
            >
              <PlusSquare className="h-4 w-4" />
              <span>Share Link or Post</span>
            </button>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-slate-800/80">
            <RoleSwitchControl
              activeRole={effectiveAdminMode ? 'admin' : 'user'}
              isVerifiedAdmin={isAdmin}
              onSelectUser={handleSwitchToUserRole}
              onSelectAdmin={handleSwitchToAdminRole}
              onSwitchAccount={() => openAuthModal(effectiveAdminMode ? 'admin' : 'user')}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131926] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[42px]"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>

            <PWAInstallButton />

            {firebaseUser ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedProfileId(null);
                  setActiveScreen('profile');
                }}
                className="w-full flex items-center gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131926] p-2.5 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <Avatar src={activeProfile.avatarUrl} name={activeProfile.displayName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
                    {activeProfile.displayName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    @{activeProfile.username}
                  </div>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('user')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 py-2.5 text-xs font-semibold hover:opacity-90 transition-opacity min-h-[42px]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In / Register</span>
              </button>
            )}
          </div>
        </aside>

        {/* Center Main Content Column */}
        <main
          className={`min-w-0 ${
            activeScreen === 'admin' ? 'lg:col-span-2' : ''
          }`}
        >
          {/* Global Maintenance / Announcement Banner */}
          {(appSettings.maintenanceMode || appSettings.announcementBanner) && (
            <div className="mb-4 rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 flex items-start gap-3">
              <Megaphone className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                {appSettings.maintenanceMode && (
                  <strong className="mr-1.5">Maintenance Notice:</strong>
                )}
                {appSettings.announcementBanner ||
                  'N SUPPORT is performing scheduled platform maintenance.'}
              </div>
            </div>
          )}

          {/* HOME FEED SCREEN */}
          {activeScreen === 'home' && (
            <div className="space-y-4">
              {/* Feed Header + Quick Share Prompt */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
                      Home Feed
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      Universal social sharing — open every post natively in its original app.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveScreen('create')}
                    className="sm:inline-flex hidden items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors min-h-[40px] whitespace-nowrap shrink-0"
                  >
                    <PlusSquare className="h-4 w-4" />
                    <span>New Post</span>
                  </button>
                </div>

                {/* Feed Sort Tabs */}
                <div
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                  role="tablist"
                  aria-label="Feed sorting tabs"
                >
                  {FEED_TABS.map((tabItem) => {
                    const Icon = tabItem.icon;
                    const active = feedTab === tabItem.id;
                    return (
                      <button
                        key={tabItem.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFeedTab(tabItem.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                          active
                            ? 'bg-slate-950 dark:bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{tabItem.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feed Posts */}
              {feedPosts.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-10 text-center">
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {feedTab === 'following'
                      ? 'No posts from people you follow yet'
                      : 'No posts available yet'}
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {feedTab === 'following'
                      ? 'Follow creators in Discover to see their shared posts here.'
                      : 'Be the first to share a social media link or photo.'}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveScreen(feedTab === 'following' ? 'search' : 'create')
                    }
                    className="mt-4 inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white min-h-[42px]"
                  >
                    {feedTab === 'following' ? 'Explore Creators' : 'Create First Post'}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {feedPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      isLiked={likedPostIds.has(post.id)}
                      isFollowingAuthor={followingIds.has(post.authorId)}
                      isOwnPost={activeProfile.uid === post.authorId}
                      canDelete={effectiveAdminMode || activeProfile.uid === post.authorId}
                      onLike={handleLikePost}
                      onOpenComments={handleOpenComments}
                      onShare={handleSharePost}
                      onReport={(p) => setReportModalPost(p)}
                      onDelete={handleDeletePost}
                      onToggleFollow={handleToggleFollow}
                      onSelectUser={handleSelectUser}
                      onSelectHashtag={handleSelectHashtag}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SEARCH & DISCOVER SCREEN */}
          {activeScreen === 'search' && (
            <SearchDiscoverScreen
              query={searchQuery}
              selectedCategory={searchCategory}
              posts={allPosts}
              profiles={allProfiles}
              currentUserId={activeProfile.uid}
              isAdmin={effectiveAdminMode}
              likedPostIds={likedPostIds}
              followingIds={followingIds}
              onQueryChange={setSearchQuery}
              onCategoryChange={setSearchCategory}
              onLike={handleLikePost}
              onOpenComments={handleOpenComments}
              onShare={handleSharePost}
              onReport={(p) => setReportModalPost(p)}
              onDelete={handleDeletePost}
              onToggleFollow={handleToggleFollow}
              onSelectUser={handleSelectUser}
            />
          )}

          {/* CREATE POST SCREEN */}
          {activeScreen === 'create' && (
            <CreatePostScreen
              allowExternalLinks={appSettings.allowExternalLinks}
              isSuspended={activeProfile.status === 'suspended'}
              initialUrl={sharedDraft.url}
              initialTitle={sharedDraft.title}
              initialDescription={sharedDraft.text}
              onPublish={async (payload) => {
                await handlePublishPost(payload);
                setSharedDraft({ url: '', title: '', text: '' });
              }}
              onCancel={() => {
                setSharedDraft({ url: '', title: '', text: '' });
                setActiveScreen('home');
              }}
            />
          )}

          {/* NOTIFICATIONS SCREEN */}
          {activeScreen === 'notifications' && (
            <NotificationsScreen
              notifications={allNotifications}
              onMarkRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onOpenUser={handleSelectUser}
            />
          )}

          {/* PROFILE SCREEN */}
          {activeScreen === 'profile' && (
            <ProfileScreen
              profile={viewedProfile}
              isOwnProfile={viewedProfile.uid === activeProfile.uid}
              isAuthenticated={Boolean(firebaseUser)}
              isAdmin={effectiveAdminMode}
              isViewingOther={Boolean(selectedProfileId)}
              isFollowing={followingIds.has(viewedProfile.uid)}
              userPosts={viewedProfilePosts}
              likedPostIds={likedPostIds}
              followingIds={followingIds}
              onBack={() => {
                setSelectedProfileId(null);
                setActiveScreen('home');
              }}
              onSaveProfile={handleSaveProfile}
              onToggleFollow={handleToggleFollow}
              onOpenAuth={openAuthModal}
              onSignOut={handleSignOut}
              onOpenAdmin={() => {
                setActiveRoleMode('admin');
                setActiveScreen('admin');
              }}
              onLike={handleLikePost}
              onOpenComments={handleOpenComments}
              onShare={handleSharePost}
              onReport={(p) => setReportModalPost(p)}
              onDeletePost={handleDeletePost}
              onSelectUser={handleSelectUser}
              onSelectHashtag={handleSelectHashtag}
            />
          )}

          {/* ADMIN DASHBOARD SCREEN */}
          {activeScreen === 'admin' && (
            <AdminDashboardScreen
              isAdmin={effectiveAdminMode}
              profiles={allProfiles}
              posts={allPosts}
              reports={allReports}
              appSettings={appSettings}
              onToggleUserStatus={handleAdminToggleUserStatus}
              onDeletePost={handleDeletePost}
              onResolveReport={handleAdminResolveReport}
              onSaveSettings={handleAdminSaveSettings}
              onBroadcastAnnouncement={handleAdminBroadcast}
              onOpenAdminLogin={() => openAuthModal('admin')}
            />
          )}
        </main>

        {/* Desktop Right Utility Sidebar (hidden on Admin Dashboard for wider table workspace) */}
        {activeScreen !== 'admin' && (
          <aside className="hidden lg:block space-y-5">
            <div className="sticky top-6 space-y-5">
              {/* Smart Native Opening Explainer */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-5">
                <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  Smart Native Opening
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Shared links from Instagram, YouTube, Facebook, and WhatsApp use official Android
                  App Links and Universal Links to launch directly in their installed apps, falling
                  back to your mobile browser automatically.
                </p>
              </div>

              {/* Trending Topics */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                    Trending Topics
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveScreen('search')}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    See all
                  </button>
                </div>
                <div className="space-y-2">
                  {trendingTopics.map((topic) => (
                    <button
                      key={topic.tag}
                      type="button"
                      onClick={() => handleSelectHashtag(topic.tag)}
                      className="w-full flex items-center justify-between py-1.5 text-left group"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        <Hash className="h-3.5 w-3.5 text-slate-400" />
                        <span>{topic.tag}</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {topic.count === 1 ? '1 post' : `${topic.count} posts`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Suggested Creators */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131926] p-5">
                <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white mb-3.5">
                  Creators on N SUPPORT
                </h2>
                <div className="space-y-3.5">
                  {allProfiles
                    .filter((u) => u.uid !== activeProfile.uid && u.status === 'active')
                    .slice(0, 4)
                    .map((creator) => {
                      const isFollowing = followingIds.has(creator.uid);
                      return (
                        <div key={creator.uid} className="flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleSelectUser(creator.uid)}
                            className="flex items-center gap-2.5 min-w-0 text-left group"
                          >
                            <Avatar src={creator.avatarUrl} name={creator.displayName} size="sm" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                {creator.displayName}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                @{creator.username} ·{' '}
                                <span className="font-mono-num">
                                  {formatCompactCount(creator.followersCount)}
                                </span>
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleFollow(creator.uid)}
                            aria-label={
                              isFollowing
                                ? `Unfollow ${creator.displayName}`
                                : `Follow ${creator.displayName}`
                            }
                            className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors min-h-[34px] whitespace-nowrap shrink-0 ${
                              isFollowing
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                          >
                            {isFollowing ? (
                              <UserCheck className="h-3.5 w-3.5" />
                            ) : (
                              <UserPlus className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (60px height) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#131926]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px] max-w-lg mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              activeScreen === item.id &&
              !(item.id === 'profile' && selectedProfileId !== null);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'profile') setSelectedProfileId(null);
                  setActiveScreen(item.id);
                }}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-[10px] font-bold text-white flex items-center justify-center font-mono-num">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  ) : null}
                </span>
                <span className="text-[10px] font-semibold tracking-tight">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <CommentsModal
        post={commentsModalPost}
        comments={commentsModalPost ? commentsByPost[commentsModalPost.id] ?? [] : []}
        loading={commentsLoading}
        onClose={() => setCommentsModalPost(null)}
        onAddComment={handleAddComment}
      />

      <ReportModal
        post={reportModalPost}
        onClose={() => setReportModalPost(null)}
        onSubmitReport={handleSubmitReport}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialTab={authModalTab}
        loading={authLoading}
        error={authError}
        currentUserEmail={firebaseUser?.email ?? null}
        allowNewRegistrations={appSettings.allowNewRegistrations}
        onClose={() => setAuthModalOpen(false)}
        onUserPasswordAuth={handleUserPasswordAuth}
        onAdminGoogleLogin={handleAdminGoogleLogin}
      />

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
        >
          <WifiOff className="h-4 w-4" />
          <span>Offline mode — showing cached content</span>
        </div>
      )}

      {/* Action Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 z-40 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 px-4 py-2.5 text-xs font-semibold shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
