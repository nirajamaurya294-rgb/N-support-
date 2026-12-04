import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAndroidIntentUrl,
  detectSocialPlatform,
  getSmartLaunchHref,
} from './platformDetector';

test('detects Instagram post and Reel links accurately', () => {
  const reel = detectSocialPlatform('https://www.instagram.com/reel/C8xYz12345/');
  assert.equal(reel.isValidUrl, true);
  assert.equal(reel.platform, 'instagram');
  assert.equal(reel.contentType, 'instagram_reel');
  assert.equal(reel.platformName, 'Instagram');
  assert.equal(reel.contentLabel, 'Instagram Reel');
  assert.equal(reel.androidPackage, 'com.instagram.android');

  const post = detectSocialPlatform('instagram.com/p/C9abcDEF/');
  assert.equal(post.isValidUrl, true);
  assert.equal(post.platform, 'instagram');
  assert.equal(post.contentType, 'instagram_post');
});

test('detects Facebook post and video links accurately', () => {
  const video = detectSocialPlatform('https://www.facebook.com/watch/?v=102938475610');
  assert.equal(video.platform, 'facebook');
  assert.equal(video.contentType, 'facebook_video');
  assert.equal(video.androidPackage, 'com.facebook.katana');

  const post = detectSocialPlatform('https://fb.com/username/posts/12345');
  assert.equal(post.platform, 'facebook');
  assert.equal(post.contentType, 'facebook_post');
});

test('detects YouTube video, short, and youtu.be links with video ID extraction', () => {
  const yt = detectSocialPlatform('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.platform, 'youtube');
  assert.equal(yt.contentType, 'youtube_video');
  assert.equal(yt.youtubeVideoId, 'dQw4w9WgXcQ');
  assert.equal(yt.androidPackage, 'com.google.android.youtube');

  const short = detectSocialPlatform('https://youtube.com/shorts/9bZkp7q19f0');
  assert.equal(short.platform, 'youtube');
  assert.equal(short.contentType, 'youtube_short');
  assert.equal(short.youtubeVideoId, '9bZkp7q19f0');

  const shortDomain = detectSocialPlatform('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(shortDomain.youtubeVideoId, 'dQw4w9WgXcQ');
});

test('detects WhatsApp and generic website links', () => {
  const wa = detectSocialPlatform('https://chat.whatsapp.com/NSupportCreatorsHub2026');
  assert.equal(wa.platform, 'whatsapp');
  assert.equal(wa.contentType, 'whatsapp_link');
  assert.equal(wa.androidPackage, 'com.whatsapp');

  const web = detectSocialPlatform('https://developer.android.com/training/app-links');
  assert.equal(web.platform, 'website');
  assert.equal(web.contentType, 'website_link');
  assert.equal(web.androidPackage, null);
});

test('builds Android intent URI with browser fallback and switches by userAgent', () => {
  const url = 'https://www.instagram.com/reel/C8xYz12345/';
  const intent = buildAndroidIntentUrl(url, 'instagram');
  assert.ok(intent);
  assert.match(intent, /^intent:\/\/www\.instagram\.com\/reel\/C8xYz12345\/#Intent;/);
  assert.match(intent, /package=com\.instagram\.android;/);
  assert.match(intent, /S\.browser_fallback_url=/);

  const androidLaunch = getSmartLaunchHref(
    url,
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36'
  );
  assert.equal(androidLaunch.usesAndroidIntent, true);
  assert.equal(androidLaunch.href, intent);

  const desktopLaunch = getSmartLaunchHref(
    url,
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36'
  );
  assert.equal(desktopLaunch.usesAndroidIntent, false);
  assert.equal(desktopLaunch.href, url);
});

test('rejects invalid or javascript: URLs safely', () => {
  const bad = detectSocialPlatform('javascript:alert(1)');
  assert.equal(bad.isValidUrl, false);
});
