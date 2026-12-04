/**
 * Pure authentication validation and CAPTCHA utilities for N SUPPORT.
 * Decoupled from Firebase SDK and DOM so they can be unit-tested with node:test.
 */

export const USER_ID_DOMAIN = 'nsupport.id';
const CAPTCHA_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface NormalizedIdentifier {
  ok: boolean;
  email: string;
  usernameHint: string;
  isRawHandle: boolean;
  error?: string;
}

/**
 * Accepts either a standard email address (e.g., "rahul@example.com")
 * or a clean User ID handle (e.g., "rahul.dev") and normalizes it for
 * Firebase Email/Password authentication.
 */
export function normalizeLoginIdentifier(raw: string): NormalizedIdentifier {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) {
    return {
      ok: false,
      email: '',
      usernameHint: '',
      isRawHandle: false,
      error: 'Please enter your User ID or email address.',
    };
  }

  const isPrefixedHandle = trimmed.startsWith('@');
  if (!isPrefixedHandle && trimmed.includes('@')) {
    const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
    if (!emailRegex.test(trimmed) || trimmed.length > 254) {
      return {
        ok: false,
        email: '',
        usernameHint: '',
        isRawHandle: false,
        error: 'Enter a valid email address or a simple User ID (letters, numbers, . or _).',
      };
    }
    const localPart = trimmed.split('@')[0] || 'user';
    return {
      ok: true,
      email: trimmed,
      usernameHint: localPart.replace(/[^a-z0-9_.]/g, '').slice(0, 28) || 'user',
      isRawHandle: false,
    };
  }

  // Treat as a User ID handle (e.g., "rahul_99" or "rahul.dev")
  const handle = trimmed.replace(/^@+/, '');
  const handleRegex = /^[a-z0-9._-]{3,32}$/;
  if (!handleRegex.test(handle)) {
    return {
      ok: false,
      email: '',
      usernameHint: '',
      isRawHandle: true,
      error: 'User ID must be 3–32 characters using letters, numbers, dots, underscores, or hyphens.',
    };
  }

  const normalizedEmail = `${handle}@${USER_ID_DOMAIN}`;
  return {
    ok: true,
    email: normalizedEmail,
    usernameHint: handle.replace(/[^a-z0-9_.]/g, '').slice(0, 28) || 'user',
    isRawHandle: true,
  };
}

export function formatDisplayIdentifier(email: string | null | undefined): string {
  if (!email) return '';
  const lower = email.toLowerCase();
  const suffix = `@${USER_ID_DOMAIN}`;
  if (lower.endsWith(suffix)) {
    return `@${lower.slice(0, -suffix.length)}`;
  }
  return email;
}

export function validatePassword(password: string, isRegistration: boolean): string | null {
  if (!password) {
    return 'Please enter your password.';
  }
  if (password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  if (isRegistration && !/[a-zA-Z]/.test(password)) {
    return 'Password should include at least one letter.';
  }
  return null;
}

export interface CaptchaChallenge {
  code: string;
  id: string;
  createdAt: number;
}

export function generateCaptchaChallenge(length = 6, rng: () => number = Math.random): CaptchaChallenge {
  const safeLen = Math.max(4, Math.min(8, Math.floor(length)));
  let code = '';
  for (let i = 0; i < safeLen; i += 1) {
    const idx = Math.floor(rng() * CAPTCHA_ALPHABET.length) % CAPTCHA_ALPHABET.length;
    code += CAPTCHA_ALPHABET[idx];
  }
  return {
    code,
    id: `cap_${Date.now()}_${Math.floor(rng() * 100000)}`,
    createdAt: Date.now(),
  };
}

export function verifyCaptchaAnswer(expectedCode: string, userInput: string): boolean {
  const cleanExpected = expectedCode.trim().toUpperCase().replace(/\s+/g, '');
  const cleanInput = userInput.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleanExpected || cleanInput.length !== cleanExpected.length) {
    return false;
  }
  return cleanExpected === cleanInput;
}

export function mapFirebaseAuthError(codeOrMessage: string): string {
  const lower = codeOrMessage.toLowerCase();
  if (lower.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled yet in Firebase Console. Enable Authentication → Sign-in method → Email/Password to activate User ID & Password login.';
  }
  if (
    lower.includes('auth/invalid-credential') ||
    lower.includes('auth/wrong-password') ||
    lower.includes('auth/user-not-found')
  ) {
    return 'Incorrect User ID or password. Please check your credentials or create a new account.';
  }
  if (lower.includes('auth/email-already-in-use')) {
    return 'This User ID is already registered. Switch to Sign In to access your account.';
  }
  if (lower.includes('auth/weak-password')) {
    return 'Password is too weak. Use at least 6 characters with letters and numbers.';
  }
  if (lower.includes('auth/too-many-requests')) {
    return 'Too many login attempts. Please wait a moment and try again.';
  }
  if (lower.includes('auth/popup-closed-by-user') || lower.includes('auth/cancelled-popup-request')) {
    return 'Google sign-in window was closed before completing authentication.';
  }
  if (lower.includes('auth/network-request-failed')) {
    return 'Network error while contacting Firebase Authentication. Check your connection and retry.';
  }
  return codeOrMessage || 'Authentication failed. Please try again.';
}
