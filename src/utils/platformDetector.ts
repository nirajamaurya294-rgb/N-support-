import type { PostContentType, SocialPlatform } from '../types';

export interface PlatformDetectionResult {
  isValidUrl: boolean;
  normalizedUrl: string;
  hostname: string;
  platform: SocialPlatform;
  contentType: PostContentType;
  platformName: string;
  contentLabel: string;
  androidPackage: string | null;
  androidIntentUrl: string | null;
  universalUrl: string;
  youtubeVideoId: string | null;
  accentHex: string;
}

const ANDROID_PACKAGES: Partial<Record<SocialPlatform, string>> = {
  instagram: 'com.instagram.android',
  facebook: 'com.facebook.katana',
  youtube: 'com.google.android.youtube',
  whatsapp: 'com.whatsapp',
  x: 'com.twitter.android',
  tiktok: 'com.zhiliaoapp.musically',
  linkedin: 'com.linkedin.android',
};

const PLATFORM_META: Record<
  SocialPlatform,
  { name: string; accentHex: string }
> = {
  instagram: { name: 'Instagram', accentHex: '#E1306C' },
  facebook: { name: 'Facebook', accentHex: '#1877F2' },
  youtube: { name: 'YouTube', accentHex: '#FF0000' },
  whatsapp: { name: 'WhatsApp', accentHex: '#25D366' },
  x: { name: 'X', accentHex: '#111827' },
  tiktok: { name: 'TikTok', accentHex: '#0F172A' },
  linkedin: { name: 'LinkedIn', accentHex: '#0A66C2' },
  website: { name: 'Website', accentHex: '#2563EB' },
  native: { name: 'N SUPPORT', accentHex: '#0F172A' },
};

export function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([/?#].*)?$/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function extractYouTubeVideoId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
  }
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    if (url.pathname === '/watch') {
      const v = url.searchParams.get('v');
      return v && /^[a-zA-Z0-9_-]{6,20}$/.test(v) ? v : null;
    }
    const shortsMatch = url.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{6,20})/);
    if (shortsMatch) return shortsMatch[1];
    const embedMatch = url.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,20})/);
    if (embedMatch) return embedMatch[1];
  }
  return null;
}

export function buildAndroidIntentUrl(
  normalizedUrl: string,
  platform: SocialPlatform
): string | null {
  const pkg = ANDROID_PACKAGES[platform];
  if (!pkg) return null;
  try {
    const parsed = new URL(normalizedUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const scheme = parsed.protocol.replace(':', '');
    const hostAndPath = `${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    const fallback = encodeURIComponent(normalizedUrl);
    return `intent://${hostAndPath}#Intent;scheme=${scheme};package=${pkg};S.browser_fallback_url=${fallback};end`;
  } catch {
    return null;
  }
}

export function detectSocialPlatform(rawUrl: string): PlatformDetectionResult {
  const normalizedUrl = normalizeExternalUrl(rawUrl);
  if (!normalizedUrl) {
    return {
      isValidUrl: false,
      normalizedUrl: '',
      hostname: '',
      platform: 'native',
      contentType: 'text',
      platformName: PLATFORM_META.native.name,
      contentLabel: 'N SUPPORT Post',
      androidPackage: null,
      androidIntentUrl: null,
      universalUrl: '',
      youtubeVideoId: null,
      accentHex: PLATFORM_META.native.accentHex,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(normalizedUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Unsupported protocol');
    }
  } catch {
    return {
      isValidUrl: false,
      normalizedUrl,
      hostname: '',
      platform: 'native',
      contentType: 'text',
      platformName: PLATFORM_META.native.name,
      contentLabel: 'Invalid URL',
      androidPackage: null,
      androidIntentUrl: null,
      universalUrl: '',
      youtubeVideoId: null,
      accentHex: PLATFORM_META.native.accentHex,
    };
  }

  const host = parsed.hostname.replace(/^(www\.|m\.|mobile\.|l\.)/, '').toLowerCase();
  const path = parsed.pathname.toLowerCase();

  let platform: SocialPlatform = 'website';
  let contentType: PostContentType = 'website_link';
  let contentLabel = 'Website Link';
  let youtubeVideoId: string | null = null;

  if (host === 'instagram.com' || host === 'instagr.am') {
    platform = 'instagram';
    if (path.includes('/reel/') || path.includes('/reels/')) {
      contentType = 'instagram_reel';
      contentLabel = 'Instagram Reel';
    } else {
      contentType = 'instagram_post';
      contentLabel = 'Instagram Post';
    }
  } else if (host === 'facebook.com' || host === 'fb.com' || host === 'fb.watch') {
    platform = 'facebook';
    if (
      host === 'fb.watch' ||
      path.includes('/watch') ||
      path.includes('/videos/') ||
      path.includes('/reel/')
    ) {
      contentType = 'facebook_video';
      contentLabel = 'Facebook Video';
    } else {
      contentType = 'facebook_post';
      contentLabel = 'Facebook Post';
    }
  } else if (host === 'youtube.com' || host === 'youtu.be') {
    platform = 'youtube';
    youtubeVideoId = extractYouTubeVideoId(parsed);
    if (path.startsWith('/shorts/')) {
      contentType = 'youtube_short';
      contentLabel = 'YouTube Short';
    } else {
      contentType = 'youtube_video';
      contentLabel = 'YouTube Video';
    }
  } else if (
    host === 'wa.me' ||
    host === 'whatsapp.com' ||
    host === 'chat.whatsapp.com' ||
    host === 'api.whatsapp.com'
  ) {
    platform = 'whatsapp';
    contentType = 'whatsapp_link';
    contentLabel = 'WhatsApp Link';
  } else if (host === 'x.com' || host === 'twitter.com') {
    platform = 'x';
    contentType = 'social_link';
    contentLabel = 'X Post';
  } else if (host === 'tiktok.com' || host === 'vm.tiktok.com') {
    platform = 'tiktok';
    contentType = 'social_link';
    contentLabel = 'TikTok Video';
  } else if (host === 'linkedin.com' || host === 'lnkd.in') {
    platform = 'linkedin';
    contentType = 'social_link';
    contentLabel = 'LinkedIn Post';
  }

  const meta = PLATFORM_META[platform];
  const androidPackage = ANDROID_PACKAGES[platform] ?? null;
  const androidIntentUrl = buildAndroidIntentUrl(parsed.toString(), platform);

  return {
    isValidUrl: true,
    normalizedUrl: parsed.toString(),
    hostname: host,
    platform,
    contentType,
    platformName: meta.name,
    contentLabel,
    androidPackage,
    androidIntentUrl,
    universalUrl: parsed.toString(),
    youtubeVideoId,
    accentHex: meta.accentHex,
  };
}

export function getPlatformDisplayInfo(platform: SocialPlatform): {
  name: string;
  accentHex: string;
  actionLabel: string;
} {
  const meta = PLATFORM_META[platform] ?? PLATFORM_META.website;
  const actionLabel =
    platform === 'native'
      ? 'View Post'
      : platform === 'website'
        ? 'Open Original Link'
        : `Open in ${meta.name}`;
  return {
    name: meta.name,
    accentHex: meta.accentHex,
    actionLabel,
  };
}

export function getSmartLaunchHref(externalUrl: string, userAgent?: string): {
  href: string;
  usesAndroidIntent: boolean;
  detection: PlatformDetectionResult;
} {
  const detection = detectSocialPlatform(externalUrl);
  if (!detection.isValidUrl) {
    return { href: '#', usesAndroidIntent: false, detection };
  }
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const isAndroid = /android/i.test(ua);

  if (isAndroid && detection.androidIntentUrl) {
    return {
      href: detection.androidIntentUrl,
      usesAndroidIntent: true,
      detection,
    };
  }

  return {
    href: detection.universalUrl,
    usesAndroidIntent: false,
    detection,
  };
}
