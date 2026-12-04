import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDisplayIdentifier,
  generateCaptchaChallenge,
  mapFirebaseAuthError,
  normalizeLoginIdentifier,
  USER_ID_DOMAIN,
  validatePassword,
  verifyCaptchaAnswer,
} from './authUtils.ts';

describe('normalizeLoginIdentifier', () => {
  it('accepts standard email addresses unchanged (lowercased)', () => {
    const res = normalizeLoginIdentifier('  Alex.Rivera@Example.COM ');
    assert.equal(res.ok, true);
    assert.equal(res.email, 'alex.rivera@example.com');
    assert.equal(res.isRawHandle, false);
    assert.equal(res.usernameHint, 'alex.rivera');
  });

  it('normalizes simple User ID handles into @nsupport.id emails', () => {
    const res = normalizeLoginIdentifier('@rahul.dev');
    assert.equal(res.ok, true);
    assert.equal(res.email, `rahul.dev@${USER_ID_DOMAIN}`);
    assert.equal(res.isRawHandle, true);
    assert.equal(res.usernameHint, 'rahul.dev');
  });

  it('rejects too-short handles and invalid email formats', () => {
    assert.equal(normalizeLoginIdentifier('ab').ok, false);
    assert.equal(normalizeLoginIdentifier('bad@email').ok, false);
    assert.equal(normalizeLoginIdentifier('   ').ok, false);
  });

  it('formats internal @nsupport.id emails cleanly back to @handle', () => {
    assert.equal(formatDisplayIdentifier(`rahul.dev@${USER_ID_DOMAIN}`), '@rahul.dev');
    assert.equal(formatDisplayIdentifier('admin@gmail.com'), 'admin@gmail.com');
  });
});

describe('validatePassword', () => {
  it('enforces minimum length and registration letter rule', () => {
    assert.ok(validatePassword('', false));
    assert.ok(validatePassword('12345', false));
    assert.equal(validatePassword('123456', false), null);
    assert.ok(validatePassword('123456', true));
    assert.equal(validatePassword('pass123', true), null);
  });
});

describe('CAPTCHA challenge generation and verification', () => {
  it('generates unambiguous uppercase alphanumeric codes of requested length', () => {
    const cap = generateCaptchaChallenge(6, () => 0.25);
    assert.equal(cap.code.length, 6);
    assert.match(cap.code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
  });

  it('verifies answers case-insensitively and ignores extra spaces', () => {
    assert.equal(verifyCaptchaAnswer('K7M4XP', 'k7m4xp'), true);
    assert.equal(verifyCaptchaAnswer('K7M4XP', ' K7 M4 XP '), true);
    assert.equal(verifyCaptchaAnswer('K7M4XP', 'K7M4X9'), false);
    assert.equal(verifyCaptchaAnswer('K7M4XP', ''), false);
  });
});

describe('mapFirebaseAuthError', () => {
  it('explains how to enable Email/Password when operation-not-allowed occurs', () => {
    const msg = mapFirebaseAuthError('Firebase: Error (auth/operation-not-allowed).');
    assert.match(msg, /Email\/Password/i);
    assert.match(msg, /Firebase Console/i);
  });

  it('returns friendly invalid credential errors without leaking user existence', () => {
    const msg = mapFirebaseAuthError('auth/invalid-credential');
    assert.match(msg, /Incorrect User ID or password/i);
  });
});
