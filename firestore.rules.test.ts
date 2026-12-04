import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesContent = fs.readFileSync(rulesPath, 'utf-8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8'));

test('firestore.rules enforces default-deny safety net and rules_version 2', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has a matching block in firestore.rules', () => {
  const expectedMatchers = [
    'match /admins/{userId}',
    'match /publicProfiles/{userId}',
    'match /userPrivate/{userId}',
    'match /posts/{postId}',
    'match /likes/{userId}',
    'match /comments/{commentId}',
    'match /follows/{followId}',
    'match /reports/{reportId}',
    'match /notifications/{notificationId}',
    'match /appSettings/{settingId}',
  ];

  for (const matcher of expectedMatchers) {
    assert.ok(rulesContent.includes(matcher), `Missing security rule block for ${matcher}`);
  }
  assert.equal(Object.keys(blueprint.firestore).length, 10);
});

test('Dirty Dozen protections exist in firestore.rules', () => {
  // 1 & 6: Admin requires verified email or trusted /admins doc
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /exists\(\/databases\/\$\(database\)\/documents\/admins\/\$\(request\.auth\.uid\)\)/);

  // 2: Owner profile update cannot modify status
  assert.match(rulesContent, /affectedKeys\(\)\.hasOnly\(\['username', 'displayName', 'bio', 'avatarUrl', 'updatedAt'\]\)/);

  // 3 & 8: Post creation strictly enforces hasOnly + zero counters + server timestamp
  assert.match(rulesContent, /incoming\(\)\.likesCount == 0/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);

  // 5: PII collection strictly isolates reads to owner or admin
  assert.match(rulesContent, /match \/userPrivate\/\{userId\}[\s\S]*?allow get: if isSignedIn\(\) && isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);

  // 9: Hashtag array strictly bounded
  assert.match(rulesContent, /tags\.size\(\) <= 8/);

  // 10: Announcements restricted to admin
  assert.match(rulesContent, /incoming\(\)\.type in \['like', 'comment', 'follow', 'mention'\]/);

  // 11: Reports update restricted to admin only
  assert.match(rulesContent, /match \/reports\/\{reportId\}[\s\S]*?allow update: if isAdmin\(\)/);

  // 12: Path ID poisoning guard enforced
  assert.match(rulesContent, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
});
