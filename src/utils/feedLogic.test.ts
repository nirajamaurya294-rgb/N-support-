import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractHashtags,
  filterAndSortFeed,
  searchAppContent,
  validateCreatePostInput,
  validateProfileEditInput,
} from './feedLogic';
import { SEED_POSTS, SEED_PROFILES } from '../data/seedData';

test('extractHashtags deduplicates, lowercases, and enforces maxCount 8', () => {
  const tags = extractHashtags(
    '#Tokyo #reels #TOKYO #1 #a #b1 #c2 #d3 #e4 #f5 #g6 #h7 #i8 #j9'
  );
  assert.equal(tags.length, 8);
  assert.equal(tags[0], 'tokyo');
  assert.equal(tags[1], 'reels');
  assert.ok(!tags.includes('a'));
});

test('filterAndSortFeed correctly sorts latest, popular, and filters following', () => {
  const latest = filterAndSortFeed(SEED_POSTS, 'latest', new Set());
  assert.ok(latest[0].createdAt >= latest[1].createdAt);

  const popular = filterAndSortFeed(SEED_POSTS, 'popular', new Set());
  assert.equal(popular[0].id, 'seed_post_photo_alps');

  const following = filterAndSortFeed(SEED_POSTS, 'following', new Set(['user_maya']));
  assert.equal(following.length, 1);
  assert.equal(following[0].authorId, 'user_maya');
});

test('searchAppContent finds matching posts, users, and categories', () => {
  const res = searchAppContent('coffee', SEED_POSTS, SEED_PROFILES);
  assert.equal(res.posts.length, 1);
  assert.equal(res.posts[0].id, 'seed_post_fb_coffee');
  assert.equal(res.users.length, 1);
  assert.equal(res.users[0].uid, 'user_rohan');
});

test('validateCreatePostInput enforces blueprint length and URL rules', () => {
  const empty = validateCreatePostInput({
    title: '',
    description: '',
    externalUrl: '',
    category: 'Tech',
    hasMedia: false,
  });
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.title);
  assert.ok(empty.errors.description);

  const valid = validateCreatePostInput({
    title: 'New Instagram Reel',
    description: 'Check this out!',
    externalUrl: 'https://instagram.com/reel/abc123/',
    category: 'Creator',
    hasMedia: false,
  });
  assert.equal(valid.valid, true);
});

test('validateProfileEditInput enforces username regex and bounds', () => {
  const bad = validateProfileEditInput({
    username: 'bad name!',
    displayName: '',
    bio: 'ok',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.username);
  assert.ok(bad.errors.displayName);

  const good = validateProfileEditInput({
    username: 'priya.dev_99',
    displayName: 'Priya Sharma',
    bio: 'Building mobile apps.',
  });
  assert.equal(good.valid, true);
});
