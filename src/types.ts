export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'whatsapp'
  | 'x'
  | 'tiktok'
  | 'linkedin'
  | 'website'
  | 'native';

export type PostContentType =
  | 'instagram_post'
  | 'instagram_reel'
  | 'facebook_post'
  | 'facebook_video'
  | 'youtube_video'
  | 'youtube_short'
  | 'whatsapp_link'
  | 'social_link'
  | 'website_link'
  | 'photo'
  | 'video'
  | 'text';

export type PostCategory =
  | 'Creator'
  | 'Tech'
  | 'Design'
  | 'Travel'
  | 'Lifestyle'
  | 'Music'
  | 'Sports'
  | 'News'
  | 'Community';

export const POST_CATEGORIES: PostCategory[] = [
  'Creator',
  'Tech',
  'Design',
  'Travel',
  'Lifestyle',
  'Music',
  'Sports',
  'News',
  'Community',
];

export type FeedTab = 'latest' | 'trending' | 'popular' | 'following' | 'recommended';

export type ActiveScreen = 'home' | 'search' | 'create' | 'notifications' | 'profile' | 'admin';

export type ReportReason =
  | 'Spam'
  | 'Harassment'
  | 'Misleading Link'
  | 'Inappropriate Content'
  | 'Copyright';

export const REPORT_REASONS: ReportReason[] = [
  'Spam',
  'Harassment',
  'Misleading Link',
  'Inappropriate Content',
  'Copyright',
];

export type NotificationType = 'like' | 'comment' | 'follow' | 'mention' | 'announcement';

export interface PublicProfile {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  status: 'active' | 'suspended';
  postsCount: number;
  followersCount: number;
  followingCount: number;
  createdAt: number;
  updatedAt: number;
  isAdmin?: boolean;
}

export interface Post {
  id: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  title: string;
  description: string;
  externalUrl: string;
  platform: SocialPlatform;
  contentType: PostContentType;
  mediaUrl: string;
  mediaType: 'none' | 'image' | 'video';
  category: PostCategory;
  hashtags: string[];
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  status: 'published' | 'removed';
  createdAt: number;
  updatedAt: number;
  isSeed?: boolean;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  text: string;
  createdAt: number;
}

export interface Report {
  id: string;
  postId: string;
  postTitle: string;
  reporterId: string;
  reporterUsername: string;
  reason: ReportReason;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: number;
  updatedAt: number;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  actorUsername: string;
  actorAvatarUrl: string;
  type: NotificationType;
  message: string;
  postId: string;
  read: boolean;
  createdAt: number;
}

export interface AppSettings {
  id: string;
  maintenanceMode: boolean;
  allowNewRegistrations: boolean;
  allowExternalLinks: boolean;
  announcementBanner: string;
  updatedAt: number;
  updatedBy: string;
}
