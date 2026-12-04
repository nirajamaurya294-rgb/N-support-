import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  AppSettings,
  NotificationItem,
  NotificationType,
  Post,
  PostCategory,
  PostComment,
  PublicProfile,
  Report,
  ReportReason,
} from '../types';
import { detectSocialPlatform } from '../utils/platformDetector';
import { extractHashtags } from '../utils/feedLogic';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeUsername(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 28);
  return cleaned.length >= 2 ? cleaned : `user_${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function checkIsAdminUser(user: User): Promise<boolean> {
  if (
    user.emailVerified &&
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  ) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    // Non-admins reading their own missing admin doc are allowed, so only surface unexpected errors
    console.warn('Admin check fallback:', error);
    return false;
  }
}

export async function ensureUserProfile(user: User): Promise<PublicProfile> {
  const profileRef = doc(db, 'publicProfiles', user.uid);
  const privateRef = doc(db, 'userPrivate', user.uid);
  const isAdmin = await checkIsAdminUser(user);

  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      const d = snap.data();
      return {
        uid: d.uid,
        username: d.username,
        displayName: d.displayName,
        bio: d.bio ?? '',
        avatarUrl: d.avatarUrl ?? '',
        status: d.status ?? 'active',
        postsCount: d.postsCount ?? 0,
        followersCount: d.followersCount ?? 0,
        followingCount: d.followingCount ?? 0,
        createdAt: toMillis(d.createdAt),
        updatedAt: toMillis(d.updatedAt),
        isAdmin,
      };
    }

    const baseName = user.displayName?.trim() || user.email?.split('@')[0] || 'Creator';
    const username = sanitizeUsername(user.email?.split('@')[0] || baseName);

    const batch = writeBatch(db);
    batch.set(profileRef, {
      uid: user.uid,
      username,
      displayName: baseName.slice(0, 60),
      bio: 'Sharing favorite links and moments on N SUPPORT.',
      avatarUrl: (user.photoURL ?? '').slice(0, 200000),
      status: 'active',
      postsCount: 0,
      followersCount: 0,
      followingCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(privateRef, {
      uid: user.uid,
      email: (user.email ?? '').slice(0, 254),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      uid: user.uid,
      username,
      displayName: baseName.slice(0, 60),
      bio: 'Sharing favorite links and moments on N SUPPORT.',
      avatarUrl: (user.photoURL ?? '').slice(0, 200000),
      status: 'active',
      postsCount: 0,
      followersCount: 0,
      followingCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isAdmin,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publicProfiles/${user.uid}`);
  }
}

export async function updateOwnProfile(
  uid: string,
  updates: { username: string; displayName: string; bio: string; avatarUrl: string }
): Promise<void> {
  const path = `publicProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'publicProfiles', uid), {
      username: sanitizeUsername(updates.username),
      displayName: updates.displayName.trim().slice(0, 60),
      bio: updates.bio.trim().slice(0, 240),
      avatarUrl: updates.avatarUrl.slice(0, 200000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribePublishedPosts(
  onData: (posts: Post[]) => void,
  isAdmin = false
): Unsubscribe {
  const path = 'posts';
  const q = isAdmin
    ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(80))
    : query(
        collection(db, path),
        where('status', '==', 'published'),
        orderBy('createdAt', 'desc'),
        limit(80)
      );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Post[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id ?? d.id,
          authorId: data.authorId,
          authorUsername: data.authorUsername,
          authorDisplayName: data.authorDisplayName,
          authorAvatarUrl: data.authorAvatarUrl ?? '',
          title: data.title,
          description: data.description ?? '',
          externalUrl: data.externalUrl ?? '',
          platform: data.platform ?? 'native',
          contentType: data.contentType ?? 'text',
          mediaUrl: data.mediaUrl ?? '',
          mediaType: data.mediaType ?? 'none',
          category: data.category ?? 'Community',
          hashtags: Array.isArray(data.hashtags) ? data.hashtags : [],
          likesCount: data.likesCount ?? 0,
          commentsCount: data.commentsCount ?? 0,
          sharesCount: data.sharesCount ?? 0,
          status: data.status ?? 'published',
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicProfiles(
  onData: (profiles: PublicProfile[]) => void,
  isAdmin = false
): Unsubscribe {
  const path = 'publicProfiles';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('status', '==', 'active'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: PublicProfile[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: data.uid ?? d.id,
          username: data.username,
          displayName: data.displayName,
          bio: data.bio ?? '',
          avatarUrl: data.avatarUrl ?? '',
          status: data.status ?? 'active',
          postsCount: data.postsCount ?? 0,
          followersCount: data.followersCount ?? 0,
          followingCount: data.followingCount ?? 0,
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserFollows(
  uid: string,
  onData: (followingIds: Set<string>) => void
): Unsubscribe {
  const path = 'follows';
  const q = query(collection(db, path), where('followerId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const set = new Set<string>();
      snapshot.docs.forEach((d) => {
        const followingId = d.data().followingId;
        if (typeof followingId === 'string') set.add(followingId);
      });
      onData(set);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeNotifications(
  uid: string,
  onData: (items: NotificationItem[]) => void
): Unsubscribe {
  const path = 'notifications';
  const q = query(
    collection(db, path),
    where('recipientId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: NotificationItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id ?? d.id,
          recipientId: data.recipientId,
          actorId: data.actorId,
          actorUsername: data.actorUsername,
          actorAvatarUrl: data.actorAvatarUrl ?? '',
          type: data.type as NotificationType,
          message: data.message,
          postId: data.postId ?? '',
          read: Boolean(data.read),
          createdAt: toMillis(data.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminReports(onData: (reports: Report[]) => void): Unsubscribe {
  const path = 'reports';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Report[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id ?? d.id,
          postId: data.postId,
          postTitle: data.postTitle,
          reporterId: data.reporterId,
          reporterUsername: data.reporterUsername,
          reason: data.reason as ReportReason,
          details: data.details ?? '',
          status: data.status ?? 'open',
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAppSettings(
  onData: (settings: AppSettings | null) => void
): Unsubscribe {
  const path = 'appSettings/global';
  return onSnapshot(
    doc(db, 'appSettings', 'global'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        id: data.id ?? 'global',
        maintenanceMode: Boolean(data.maintenanceMode),
        allowNewRegistrations: data.allowNewRegistrations !== false,
        allowExternalLinks: data.allowExternalLinks !== false,
        announcementBanner: data.announcementBanner ?? '',
        updatedAt: toMillis(data.updatedAt),
        updatedBy: data.updatedBy ?? 'Admin',
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function createFirestorePost(
  author: PublicProfile,
  payload: {
    title: string;
    description: string;
    externalUrl: string;
    mediaUrl: string;
    mediaType: 'none' | 'image' | 'video';
    category: PostCategory;
  }
): Promise<Post> {
  const postId = makeDocId('post');
  const detection = detectSocialPlatform(payload.externalUrl);
  const externalUrl = detection.isValidUrl ? detection.normalizedUrl.slice(0, 2048) : '';
  const platform = detection.isValidUrl ? detection.platform : 'native';
  const contentType = detection.isValidUrl
    ? detection.contentType
    : payload.mediaType === 'image'
      ? 'photo'
      : payload.mediaType === 'video'
        ? 'video'
        : 'text';
  const hashtags = extractHashtags(`${payload.title} ${payload.description}`, 8);

  const path = `posts/${postId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'posts', postId), {
      id: postId,
      authorId: author.uid,
      authorUsername: author.username.slice(0, 32),
      authorDisplayName: author.displayName.slice(0, 60),
      authorAvatarUrl: author.avatarUrl.slice(0, 200000),
      title: payload.title.trim().slice(0, 140),
      description: payload.description.trim().slice(0, 1200),
      externalUrl,
      platform,
      contentType,
      mediaUrl: payload.mediaUrl.slice(0, 500000),
      mediaType: payload.mediaType,
      category: payload.category,
      hashtags,
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      status: 'published',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'publicProfiles', author.uid), {
      postsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id: postId,
      authorId: author.uid,
      authorUsername: author.username,
      authorDisplayName: author.displayName,
      authorAvatarUrl: author.avatarUrl,
      title: payload.title.trim().slice(0, 140),
      description: payload.description.trim().slice(0, 1200),
      externalUrl,
      platform,
      contentType,
      mediaUrl: payload.mediaUrl.slice(0, 500000),
      mediaType: payload.mediaType,
      category: payload.category,
      hashtags,
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      status: 'published',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleFirestoreLike(
  post: Post,
  actor: PublicProfile,
  currentlyLiked: boolean
): Promise<void> {
  const likeRef = doc(db, 'posts', post.id, 'likes', actor.uid);
  const postRef = doc(db, 'posts', post.id);
  const path = `posts/${post.id}/likes/${actor.uid}`;

  try {
    const batch = writeBatch(db);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(postRef, {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(likeRef, {
        userId: actor.uid,
        postId: post.id,
        createdAt: serverTimestamp(),
      });
      batch.update(postRef, {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    if (!currentlyLiked && post.authorId !== actor.uid) {
      const notifId = makeDocId('notif');
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: post.authorId,
        actorId: actor.uid,
        actorUsername: actor.username.slice(0, 32),
        actorAvatarUrl: actor.avatarUrl.slice(0, 200000),
        type: 'like',
        message: `${actor.username} liked "${post.title.slice(0, 80)}".`.slice(0, 300),
        postId: post.id,
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPostComments(postId: string): Promise<PostComment[]> {
  const path = `posts/${postId}/comments`;
  try {
    const q = query(
      collection(db, 'posts', postId, 'comments'),
      where('postId', '==', postId),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id ?? d.id,
        postId: data.postId,
        authorId: data.authorId,
        authorUsername: data.authorUsername,
        authorDisplayName: data.authorDisplayName,
        authorAvatarUrl: data.authorAvatarUrl ?? '',
        text: data.text,
        createdAt: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addFirestoreComment(
  post: Post,
  actor: PublicProfile,
  text: string
): Promise<PostComment> {
  const commentId = makeDocId('cmt');
  const trimmed = text.trim().slice(0, 500);
  const path = `posts/${post.id}/comments/${commentId}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'posts', post.id, 'comments', commentId), {
      id: commentId,
      postId: post.id,
      authorId: actor.uid,
      authorUsername: actor.username.slice(0, 32),
      authorDisplayName: actor.displayName.slice(0, 60),
      authorAvatarUrl: actor.avatarUrl.slice(0, 200000),
      text: trimmed,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'posts', post.id), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    if (post.authorId !== actor.uid) {
      const notifId = makeDocId('notif');
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: post.authorId,
        actorId: actor.uid,
        actorUsername: actor.username.slice(0, 32),
        actorAvatarUrl: actor.avatarUrl.slice(0, 200000),
        type: 'comment',
        message: `${actor.username} commented: "${trimmed.slice(0, 120)}"`.slice(0, 300),
        postId: post.id,
        read: false,
        createdAt: serverTimestamp(),
      });
    }

    return {
      id: commentId,
      postId: post.id,
      authorId: actor.uid,
      authorUsername: actor.username,
      authorDisplayName: actor.displayName,
      authorAvatarUrl: actor.avatarUrl,
      text: trimmed,
      createdAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function incrementFirestoreShare(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    await updateDoc(doc(db, 'posts', postId), {
      sharesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleFirestoreFollow(
  actor: PublicProfile,
  targetUserId: string,
  currentlyFollowing: boolean
): Promise<void> {
  const followId = `${actor.uid}_${targetUserId}`;
  const path = `follows/${followId}`;

  try {
    const batch = writeBatch(db);
    if (currentlyFollowing) {
      batch.delete(doc(db, 'follows', followId));
      batch.update(doc(db, 'publicProfiles', actor.uid), {
        followingCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'publicProfiles', targetUserId), {
        followersCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'follows', followId), {
        id: followId,
        followerId: actor.uid,
        followingId: targetUserId,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'publicProfiles', actor.uid), {
        followingCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'publicProfiles', targetUserId), {
        followersCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    if (!currentlyFollowing) {
      const notifId = makeDocId('notif');
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: targetUserId,
        actorId: actor.uid,
        actorUsername: actor.username.slice(0, 32),
        actorAvatarUrl: actor.avatarUrl.slice(0, 200000),
        type: 'follow',
        message: `${actor.username} started following you.`,
        postId: '',
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createFirestoreReport(
  post: Post,
  reporter: PublicProfile,
  reason: ReportReason,
  details: string
): Promise<void> {
  const reportId = makeDocId('rep');
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      postId: post.id,
      postTitle: post.title.slice(0, 140),
      reporterId: reporter.uid,
      reporterUsername: reporter.username.slice(0, 32),
      reason,
      details: details.trim().slice(0, 500),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Admin operations
export async function adminSetUserStatus(
  userId: string,
  status: 'active' | 'suspended'
): Promise<void> {
  const path = `publicProfiles/${userId}`;
  try {
    await updateDoc(doc(db, 'publicProfiles', userId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeletePost(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminUpdateReportStatus(
  reportId: string,
  status: 'resolved' | 'dismissed'
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSaveAppSettings(
  adminUid: string,
  settings: Omit<AppSettings, 'id' | 'updatedAt' | 'updatedBy'>
): Promise<void> {
  const path = 'appSettings/global';
  try {
    await setDoc(doc(db, 'appSettings', 'global'), {
      id: 'global',
      maintenanceMode: settings.maintenanceMode,
      allowNewRegistrations: settings.allowNewRegistrations,
      allowExternalLinks: settings.allowExternalLinks,
      announcementBanner: settings.announcementBanner.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
      updatedBy: adminUid.slice(0, 128),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminBroadcastAnnouncement(
  admin: PublicProfile,
  recipients: PublicProfile[],
  message: string
): Promise<void> {
  const trimmed = message.trim().slice(0, 300);
  if (!trimmed) return;
  const path = 'notifications';
  try {
    const batch = writeBatch(db);
    recipients.slice(0, 50).forEach((recipient) => {
      const notifId = makeDocId('ann');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientId: recipient.uid,
        actorId: admin.uid,
        actorUsername: admin.username.slice(0, 32),
        actorAvatarUrl: admin.avatarUrl.slice(0, 200000),
        type: 'announcement',
        message: trimmed,
        postId: '',
        read: false,
        createdAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function compressImageFileToDataUrl(
  file: File,
  maxDimension: number,
  maxBytes: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxBytes && quality > 0.3) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > maxBytes) {
          reject(new Error('Image is too large after compression. Choose a smaller photo.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
